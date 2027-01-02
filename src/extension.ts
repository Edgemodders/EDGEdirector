// EDGEdirector's entry point. D1: the scene editor for `.edgedir` files (src/editor.ts) and the Desk
// (src/desk.ts, src/deskView.ts). D2: the game's files (src/game.ts), the actor picker and the
// Animations view. The Library view shows its welcome text until its phase fills it
// (docs/design.md, "Phases").
import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { defaultCacheDir } from "./core/config";
import { deskDir, deskSceneOf, deskSequence, fileName, listDesk, newScene, newSequence, renameScene, type DeskScene } from "./desk";
import { DeskView, type DeskItem } from "./deskView";
import { marked } from "./viewFilter";
import { pickActor } from "./actorPicker";
import { AnimationsView, type AnimItem } from "./animationsView";
import { filterWhy } from "./core/animFilter";
import { addEventClip, addSoundClip, setSound, SoundEndings, soundOf } from "./sound";
import { keepSound, soundPath } from "./soundFiles";
import { addLineClip, setVoice, speakerOf, voiceOf, type Voice } from "./line";
import { pickLine, pickVoice } from "./linePicker";
import { linesCurrent, linesFor, linesState, writeLines } from "./lineFiles";
import { clipsDir, clipsFor, clipsState, madeAtHand, madeIds, writeClips } from "./clipFiles";
import { callOf } from "./core/lipsyncLines";
import { addAnimClip, addSeqClip, EditError, findClip, findTrack, newDoc, parseDoc, refreshSeqs, linkState, replaceWithSeq, runOf, seqOf, setActor, unfit, type Actor, type SceneDoc, type SeqRef } from "./doc";
import { rigName } from "./core/entity";
import { isSeqFile, newSeq } from "./seq";
import { makeApi, type EDGEdirectorApi } from "./api";
import { applyEdit, sceneIn, SceneEditorProvider, ViewType, type LineHost, type PinsHost, type PlayHost, type SoundHost, type WeatherHost, type PlayNews, type SequenceHost, type SetHost } from "./editor";
import { findPinFiles, pinFileOf, pinPathFor, readPinFile } from "../director/floor";
import { linkPins, PinsEnding, pinsOf } from "./pins";
import { cuesOf, playable } from "./cues";
import { ChannelError, RednodeNeeded } from "./channel";
import { appsDir, askState, DirectorDownload, DirectorVersion, install, installState, lineOf, PlayerId, playerVersion, playId, ready, sendPlay, sendStop, soundsFor, stageFor, writeRoots, writeUnsaved, type PlayState } from "./play";
import { Game } from "./game";
import { formatPack, parsePack, type PackScene } from "./pack";
import { listPacks, newPackFile, type DeskPack } from "./packDesk";
import { PackEditorProvider, PackViewType, shownName, type PackHost } from "./packEditor";
import { packedDir, writePack } from "./packFiles";
import { castLabel } from "./core/cast";
import { findMade, libraryRoot } from "./core/made";
import { addSetPeople, chooseSet, freshPeople, linkTo, parseSet, removeSet, setOf, stageOf, syncSet, type SetPerson } from "./set";
import { fileOf, hashOf, readSet, type SetFile } from "./setFiles";
import { SetsView, type SetItem } from "./setsView";
import { ShelfView, type ShelfRow } from "./shelfView";

/** An empty tree, so a view shows its welcome text until its phase fills it. */
const openScene = (uri: vscode.Uri) => vscode.commands.executeCommand("vscode.openWith", uri, ViewType);

/** The editor tabs showing a file, in any group. */
function tabsOf(file: string): vscode.Tab[] {
  const target = file.toLowerCase();
  return vscode.window.tabGroups.all
    .flatMap((g) => g.tabs)
    .filter((t) => {
      const input = t.input as { uri?: vscode.Uri } | undefined;
      return input?.uri?.scheme === "file" && input.uri.fsPath.toLowerCase().startsWith(target);
    });
}

const sceneOf = (item: unknown): DeskScene | undefined => (item && (item as DeskItem).kind === "scene" ? (item as { scene: DeskScene }).scene : undefined);

export function activate(context: vscode.ExtensionContext): EDGEdirectorApi {
  const desk = new DeskView(context);
  const fail = (what: string, e: unknown) => void vscode.window.showErrorMessage(`EDGEdirector, ${what}: ${(e as Error).message}`);
  const game = new Game();
  const animations = new AnimationsView(game);
  context.subscriptions.push(game);
  // The Animations view's welcome text follows this until the game is read.
  void vscode.commands.executeCommand("setContext", "edgedirector.state", "starting");
  // Once the game has been read on this PC, later sessions read it without asking: the lists are on
  // disk, so this only starts REDbridge. The first read is the modder's click (it takes a while).
  if (fs.existsSync(path.join(defaultCacheDir(), "cast"))) void game.refresh();

  /** The picker for one actor track; the choice is written into the scene as one undo step. */
  const chooseActor = async (document: vscode.TextDocument, trackId: string): Promise<void> => {
    try {
      const doc = sceneIn(document);
      const track = findTrack(doc, trackId);
      if (!track || track.kind !== "actor") return;
      const actor = await pickActor(game, doc, track);
      if (actor === undefined) return;
      await applyEdit(document, (d) => setActor(d, trackId, actor ?? undefined));
    } catch (e) {
      if (e instanceof EditError) void vscode.window.showWarningMessage(`EDGEdirector: ${e.message}`);
      else fail("Choose Actor", e);
    }
  };

  /** Closes a scene's tabs before its folder changes; false when the modder keeps unsaved changes open. */
  const closeTabs = async (scene: DeskScene, why: string): Promise<boolean> => {
    const tabs = tabsOf(scene.folder);
    if (tabs.some((t) => t.isDirty)) {
      void vscode.window.showWarningMessage(`"${scene.name}" has unsaved changes. Save or close it, then ${why} it.`);
      return false;
    }
    if (tabs.length) await vscode.window.tabGroups.close(tabs);
    return true;
  };

  /** A sequence on the Desk as a block keeps it. */
  const refOf = (id: string): SeqRef | undefined => {
    const found = deskSequence(id);
    return found && { id, name: found.item.name, ...(found.seq.rig ? { rig: found.seq.rig } : {}), clips: found.seq.clips };
  };
  const nameBox = (title: string, prompt: string, value = "") =>
    vscode.window.showInputBox({
      title,
      prompt,
      value,
      validateInput: (v) => {
        try {
          const name = fileName(v).toLowerCase();
          // Said at the box, not after the questions that follow it.
          if (listDesk().some((s) => s.kind === "sequence" && s.name.toLowerCase() === name)) return `The Desk already has a sequence named "${fileName(v)}"`;
          return undefined;
        } catch (e) {
          return (e as Error).message;
        }
      },
    });

  // The Desk's sequences, for the scene editor (D4b).
  const sequences: SequenceHost = {
    states(doc) {
      const out: Record<string, string> = {};
      for (const t of doc.tracks)
        for (const c of t.clips) {
          // By the block, not the sequence: one block can be held back for room while another follows.
          const seq = seqOf(c);
          if (seq) out[c.id] = linkState(t, c, refOf(seq.id));
        }
      return out;
    },
    async sync(document) {
      if (isSeqFile(document.uri.path)) return;
      try {
        const ids = new Set(sceneIn(document).tracks.flatMap((t) => t.clips.map((c) => seqOf(c)?.id).filter((id): id is string => !!id)));
        let updated = 0;
        for (const id of ids) {
          const now = refOf(id);
          if (!now) continue;
          await applyEdit(document, (d) => {
            const r = refreshSeqs(d, now);
            // A block held back for room that took a new name was changed too.
            updated += r.updated + r.renamed;
            return r.doc;
          });
        }
        if (updated) vscode.window.setStatusBarMessage(`EDGEdirector: ${updated} sequence block${updated === 1 ? "" : "s"} updated from the Desk`, 6000);
      } catch {
        // The text is not a scene just now: nothing to bring up to date.
      }
    },
    async saveAs(document, clipIds) {
      try {
        const doc = sceneIn(document);
        const run = runOf(doc, clipIds);
        const name = await nameBox("Save as Sequence", "A name for the sequence. It is kept on the Desk and can go onto any actor with the same rig.");
        if (name === undefined) return;
        const keep = "Keep the clips on the lane";
        const swap = "Replace them with the sequence's block";
        const what = await vscode.window.showQuickPick([keep, swap], { title: `Save as Sequence: "${name.trim()}"`, placeHolder: "What should happen to the clips on the lane?" });
        if (!what) return;
        const item = newSequence(name, newSeq(name.trim(), run.rig, run.clips, doc.fps));
        desk.refresh();
        if (what === swap) {
          let made = "";
          await applyEdit(document, (d) => {
            const r = replaceWithSeq(d, run.ids, run.trackId, run.start, { id: item.id, name: item.name, ...(run.rig ? { rig: run.rig } : {}), clips: run.clips });
            made = r.id;
            return r.doc;
          });
          scenes.select(document, made);
        }
        void vscode.window.showInformationMessage(`EDGEdirector: the sequence "${item.name}" is on the Desk.`);
      } catch (e) {
        if (e instanceof EditError) void vscode.window.showWarningMessage(`EDGEdirector: ${e.message}`);
        else fail("Save as Sequence", e);
      }
    },
    async open(id) {
      const found = deskSequence(id);
      if (!found) return void vscode.window.showWarningMessage("EDGEdirector: that sequence is not on this PC's Desk. The block plays the copy the scene keeps; Unpack turns it into clips.");
      await openScene(vscode.Uri.file(found.item.file));
    },
  };

  // Sets (D5a): EDGEbuilder's scenes, read only, from the Library and the open project.
  const roots = () => ({ library: libraryRoot(), project: game.project() });
  const setsView = new SetsView(roots);
  // The Library and Project views (docs/views.md): what each has for EDGEdirector.
  const libraryView = new ShelfView("library", game);
  const projectView = new ShelfView("project", game);
  // The Animations view is made as a tree view, so its filter can say what it keeps in the view's own line.
  const animTree = vscode.window.createTreeView("edgedirector.animations", { treeDataProvider: animations });
  // Search and Filter (the Edgemodders rule of 2026-12-20): the view's line says both states at once,
  // the search and the filter, each with what it gives. A search's hits land in the view, and the
  // filter narrows whatever the view is showing: the tree, or the hits.
  const drawFilterLine = () => {
    animTree.message = animations.headline();
    // In the view's name, which a folded view still shows.
    marked(animTree, "Animations", animations.search && animations.pattern ? "search and filter on" : animations.search ? "search on" : animations.pattern ? "filter on" : "");
  };
  animations.onLine = drawFilterLine;
  /** Applies the Animations view's filter, or clears it with an empty pattern. */
  const applyAnimFilter = (pattern: string) => {
    const text = pattern.trim();
    const why = text ? filterWhy(text) : undefined;
    if (why) return void (animTree.message = why);
    if (text && game.state !== "ready") return void (animTree.message = "The game's animations are not read yet: use Read the Game first.");
    animations.setPattern(text);
  };
  // The other browsing views each have a Filter of their own (src/viewFilter.ts), said in the view's line.
  const deskTree = vscode.window.createTreeView("edgedirector.desk", { treeDataProvider: desk });
  const projectTree = vscode.window.createTreeView("edgedirector.project", { treeDataProvider: projectView });
  const libraryTree = vscode.window.createTreeView("edgedirector.library", { treeDataProvider: libraryView });
  const setsTree = vscode.window.createTreeView("edgedirector.sets", { treeDataProvider: setsView });
  // Each view keeps which of its headings and folders are open, so a filter or a search does not fold them.
  context.subscriptions.push(desk.rows.watch(deskTree), projectView.rows.watch(projectTree), libraryView.rows.watch(libraryTree), setsView.rows.watch(setsTree), animations.rows.watch(animTree));
  desk.filter.attach(deskTree, "Desk");
  projectView.filter.attach(projectTree, "Project");
  libraryView.filter.attach(libraryTree, "Library");
  setsView.filter.attach(setsTree, "Sets");
  // The Project view, the Sets view and the made animations follow the open REDcode project.
  // Open scenes hear it too: which made animations have a game file at hand changes with the project.
  context.subscriptions.push(game.followProject(), game.onDidChangeMade(() => (setsView.refresh(), scenes.resend())));
  const readLinked = (doc: SceneDoc) => {
    const link = setOf(doc);
    const { library, project } = roots();
    return link ? readSet(link, library, project?.dir) : undefined;
  };
  /** What the game says of each of a set's people, by the person's id: the actor as a track keeps it. Without the game, the record alone. */
  const actorsOf = async (people: SetPerson[]): Promise<Record<string, Actor | undefined>> => {
    const out: Record<string, Actor | undefined> = {};
    if (people.some((p) => p.record) && game.state !== "ready") await game.refresh();
    for (const p of people) {
      const entry = game.cast.find(p.record);
      const entity = entry?.entity ?? p.entity;
      if (!entity) continue;
      const actor: Actor = { ...(p.record ? { record: p.record } : {}), name: entry ? castLabel(entry) : p.id, entity };
      try {
        const facts = await game.entity(entity);
        if (facts.rig) actor.rig = facts.rig;
        // The set's appearance when the entity has it; else the game picks.
        if (p.appearance && facts.appearances.includes(p.appearance)) actor.appearance = p.appearance;
      } catch {
        // Without the game's files the person is still named; the rig is read when the actor is chosen again.
      }
      out[p.id] = actor;
    }
    return out;
  };
  const pickSet = async (title: string): Promise<SetFile | undefined> => {
    const all = setsView.sets().filter((s) => !s.error);
    if (!all.length) {
      void vscode.window.showInformationMessage("EDGEdirector: no EDGEbuilder scene was found to use as a set (a .scene.json file in the EDGE Library or in the open REDcode project's source/scenes).");
      return undefined;
    }
    const row = await vscode.window.showQuickPick(
      all.map((set) => ({ label: set.name, description: `${set.where === "library" ? "Library" : "Project"}  ·  ${set.people} ${set.people === 1 ? "person" : "people"}`, detail: set.path, set })),
      { title, placeHolder: "An EDGEbuilder scene: the stage the scene plays on", matchOnDescription: true, matchOnDetail: true },
    );
    return row?.set;
  };
  const sets: SetHost = {
    stage(doc) {
      const read = readLinked(doc);
      return read ? stageOf(doc, "info" in read ? read.info : undefined, "why" in read ? read.why : undefined) : undefined;
    },
    async sync(document) {
      if (isSeqFile(document.uri.path)) return;
      try {
        const read = readLinked(sceneIn(document));
        if (!read || !("info" in read)) return;
        let moved = 0;
        await applyEdit(document, (d) => {
          const r = syncSet(d, read.info, read.hash);
          moved = r.moved;
          return r.doc;
        });
        if (moved) vscode.window.setStatusBarMessage(`EDGEdirector: ${moved} actor${moved === 1 ? "" : "s"} moved with the set`, 6000);
      } catch {
        // The text is not a scene just now.
      }
    },
    async choose(document) {
      try {
        const set = await pickSet("Choose Set");
        if (!set) return;
        const info = parseSet(fs.readFileSync(set.file, "utf8"));
        const link = linkTo(set.where, set.path, info, hashOf(fs.readFileSync(set.file, "utf8")));
        await applyEdit(document, (d) => chooseSet(d, link, info));
        // A set chosen again keeps its people's tracks: they stand where it has them now.
        await sets.sync(document);
        setsView.refresh();
        const fresh = freshPeople(sceneIn(document), info).length;
        if (fresh) void vscode.window.showInformationMessage(`EDGEdirector: the scene plays on "${set.name}" now. Add ${fresh === 1 ? "its person" : `its ${fresh} people`} as tracks with the button under Set.`);
      } catch (e) {
        if (e instanceof EditError) void vscode.window.showWarningMessage(`EDGEdirector: ${e.message}`);
        else fail("Choose Set", e);
      }
    },
    async remove(document) {
      try {
        await applyEdit(document, removeSet);
        setsView.refresh();
      } catch (e) {
        fail("Remove Set", e);
      }
    },
    async addPeople(document) {
      try {
        const read = readLinked(sceneIn(document));
        if (!read || !("info" in read)) return void vscode.window.showWarningMessage(`EDGEdirector: ${read && "why" in read ? read.why : "this scene has no set"}.`);
        const actors = await vscode.window.withProgress({ location: vscode.ProgressLocation.Window, title: "EDGEdirector: reading the set's people" }, () => actorsOf(freshPeople(sceneIn(document), read.info)));
        await applyEdit(document, (d) => addSetPeople(d, read.info, actors).doc);
      } catch (e) {
        if (e instanceof EditError) void vscode.window.showWarningMessage(`EDGEdirector: ${e.message}`);
        else fail("Add People from the Set", e);
      }
    },
  };

  // ---- Play in game (D5d): the game app is the REDnode package under director/, called through REDnode's editor channel (src/play.ts, src/channel.ts) ----
  const warn = (text: string) => void vscode.window.showWarningMessage(`EDGEdirector: ${text}`);
  const SwitchOn = "Start the game with a save loaded. In REDnode's Mod Manager (F10), switch EDGEdirector on and allow its two permissions, bridge and archives.";
  /** The notes each scene's play was agreed with: not asked again until they change. */
  const agreed = new Map<string, string>();
  let watching: ReturnType<typeof setInterval> | undefined;
  let telling: ((news: PlayNews) => void) | undefined;
  /** Counts the plays followed: an answer that comes after its play is over is dropped. */
  let followed = 0;
  /** The play is over, or its player is gone: nobody is told more. */
  const over = () => {
    clearInterval(watching);
    followed++;
    telling = undefined;
    // A tab told "Another scene plays in the game now" is told when that is no longer so.
    const told = [...aside.values()];
    aside.clear();
    for (const tell of told) tell({ text: "", bad: false, active: false });
  };
  /** The scenes whose play was taken over by the play followed now, by their document. */
  const aside = new Map<string, (news: PlayNews) => void>();
  /** The document of the scene `telling` belongs to. */
  let tellingFor = "";
  /** A play's state as the tab is told it. */
  const newsOf = (s: PlayState): PlayNews => {
    const active = !["failed", "stopped", "idle"].includes(s.state);
    return { ...lineOf(s), active, startedAt: s.state === "playing" || s.state === "ended" ? s.startedAt : undefined, length: s.length };
  };
  const Denied = "You denied EDGEdirector in the game. It holds until REDnode is started again: restart the game to be asked once more.";
  const NoAnswer = "Nobody answered REDnode's request window in the game (\"A tool asks to call a mod\"). Choose Allow there, then click Play in Game again: the request stays up in the game for some minutes, and an Allow given meanwhile is kept.";
  /** What to say for a call the player refused or did not answer; undefined for any other refusal. */
  const refused = (e: unknown): string | undefined => (e instanceof ChannelError ? (e.reason === "denied" ? Denied : e.reason === "noAnswer" ? NoAnswer : undefined) : undefined);
  /** Asks the game app twice a second what the play `id` is doing, and passes it on, until it is over. */
  const follow = (id: string, tell: (news: PlayNews) => void, first?: PlayState) => {
    clearInterval(watching);
    const mine = ++followed;
    telling = tell;
    let last = "";
    let busy = false;
    let silent = 0;
    /** The play's own notes (what the game app left out or could not do), each written to the output once. */
    const noted = new Set<string>();
    const take = (s: PlayState) => {
      for (const n of s.id === id ? (s.notes ?? []) : []) {
        if (noted.has(n)) continue;
        noted.add(n);
        game.note(`In the game: ${n}`);
      }
      // The game app plays one scene at a time: its own window, or another mod, started another.
      if (s.id !== id) {
        over();
        return tell({ text: "Another scene plays in the game now", bad: false, active: false });
      }
      const text = JSON.stringify(s);
      if (text === last) return;
      last = text;
      const news = newsOf(s);
      tell(news);
      if (!news.active) over();
    };
    if (first) take(first);
    if (mine !== followed) return;
    watching = setInterval(() => {
      if (busy) return;
      busy = true;
      askState()
        .then((s) => {
          if (mine !== followed) return;
          silent = 0;
          take(s);
        })
        .catch((e) => {
          if (mine !== followed) return;
          // One slow answer is no news. REDnode or the app gone is: REDnode ends a package without notice, and removes its people.
          const gone = e instanceof ChannelError && e.reason !== "failed";
          if (!gone && ++silent < 4) return;
          over();
          tell({ text: refused(e) ?? "The player stopped: its people are gone from the game", bad: true, active: false });
        })
        .finally(() => (busy = false));
    }, 500);
  };
  context.subscriptions.push({ dispose: () => clearInterval(watching) });
  /**
   * True when the game app answers in the game. When REDnode, the game or the app is not there, or
   * the app is older, or the player said no, says which; a missing or older app is offered its
   * download: EDGEdirector copies nothing into the game's folder.
   */
  const playerReady = async (answered?: () => void): Promise<boolean> => {
    const state = await ready().finally(() => answered?.());
    if (state.ok) return true;
    const get = async (text: string, detail: string) => {
      const go = await vscode.window.showInformationMessage(text, { modal: true, detail }, "Open the Download");
      if (go === "Open the Download") void vscode.env.openExternal(vscode.Uri.parse(DirectorDownload));
      return false;
    };
    const How = `The game app is its own download, EDGEdirector-app-${DirectorVersion}.zip, beside the extension's on EDGEdirector's release page. Install it with your mod manager (EDGEdeck or Vortex), or extract it into the game's folder.`;
    switch (state.why) {
      case "denied":
        return warn(Denied), false;
      case "noAnswer":
        return warn(NoAnswer), false;
      case "oldRednode":
        return warn(`REDnode ${state.running} runs in the game. Play in Game needs REDnode ${RednodeNeeded} or later.`), false;
      case "noGame":
        return warn("REDnode runs, and the game is not linked to it yet. Load a save, then try again."), false;
      case "olderApp":
        return get(`EDGEdirector's app running in the game is ${state.running ?? `older than ${DirectorVersion}`}. This extension needs ${DirectorVersion} or later.`, How);
      case "failed":
        return warn(`the game did not take the call: ${state.text ?? "no reason was given"}.`), false;
      case "noRednode":
      case "noApp": {
        // Nothing answered: the game's folder says which message helps.
        const gamePath = await game.gameFolder();
        const there = gamePath ? installState(DirectorVersion, gamePath) : undefined;
        if (there === "noRednode") return warn(`REDnode is not in the game's folder (red4ext\\plugins\\REDnode). Play in Game needs REDnode ${RednodeNeeded} or later, with REDbridge beside it.`), false;
        if (there === "none") return get("Play in Game needs EDGEdirector's app in the game.", How);
        if (there === "older") return get(`EDGEdirector's app in the game's folder is older than this extension needs (${DirectorVersion}).`, How);
        if (state.why === "noRednode") return warn(`the game is not running, or REDnode in it is not. ${SwitchOn}`), false;
        return warn(there ? `EDGEdirector's app is in the game's folder and is not running. ${SwitchOn}` : `EDGEdirector's app is not running in the game. ${SwitchOn}`), false;
      }
    }
  };
  // For work on EDGEdirector itself: puts this repo's built Director (dist/director) into the game.
  context.subscriptions.push(
    vscode.commands.registerCommand("edgedirector.copyDevDirector", async () => {
      try {
        const gamePath = await game.gameFolder();
        if (!gamePath) return warn("no Cyberpunk 2077 folder is set (the setting edgedirector.gamePath, or REDcode's).");
        if (installState(DirectorVersion, gamePath) === "noRednode") return warn("REDnode is not in the game's folder (red4ext\\plugins\\REDnode).");
        const source = path.join(context.extensionPath, "dist", "director");
        const to = path.join(appsDir(gamePath), PlayerId);
        const go = await vscode.window.showWarningMessage(
          `Copy the development build of EDGEdirector's game app ${playerVersion(source) ?? "(not built)"} into the game?`,
          { modal: true, detail: `${to}\nFor work on EDGEdirector itself. Your mod manager does not know files copied this way: a player installs the game app's zip instead.` },
          "Copy",
        );
        if (go !== "Copy") return;
        install(source, gamePath);
        void vscode.window.showInformationMessage(`EDGEdirector: the development game app is in ${to}. ${SwitchOn}`);
      } catch (e) {
        fail("Copy the Development Game App", e);
      }
    }),
  );
  /** The Director is told where sets are, for scenes it opens by itself. */
  const tellRoots = () => {
    const { library, project } = roots();
    writeRoots({ library, project: project?.dir });
  };
  tellRoots();
  // The Director may play a scene with unsaved changes here, and may not change it (DR2).
  let unsavedWas = "";
  const tellUnsaved = () => {
    const files = vscode.workspace.textDocuments.filter((d) => d.isDirty && d.uri.scheme === "file" && /\.(edgedir|edgeseq)$/i.test(d.uri.fsPath)).map((d) => d.uri.fsPath);
    const now = JSON.stringify(files);
    // An empty list is written once; a list with scenes again and again, so it never looks old.
    if (!files.length && now === unsavedWas) return;
    unsavedWas = now;
    writeUnsaved(files);
  };
  // isDirty is not yet true when the change event comes: look a moment later.
  const soonUnsaved = () => setTimeout(tellUnsaved, 50);
  const unsavedTimer = setInterval(tellUnsaved, 3000);
  context.subscriptions.push(
    vscode.workspace.onDidChangeTextDocument(soonUnsaved),
    vscode.workspace.onDidSaveTextDocument(soonUnsaved),
    vscode.workspace.onDidCloseTextDocument(soonUnsaved),
    { dispose: () => (clearInterval(unsavedTimer), writeUnsaved([])) },
  );
  tellUnsaved();
  /** Set further down, where the made clips' writer is: a play brings a scene's clips up to date first. */
  let writeClipsNow: ((document: vscode.TextDocument, asked: boolean) => Promise<void>) | undefined;
  const plays: PlayHost = {
    made(doc, file) {
      const { project, library } = game.made();
      // The scene's own copy counts too: a clip whose project is closed still plays from it.
      const copied = file ? clipsState(file)?.clips : undefined;
      const used = new Set(madeIds(doc));
      return { ...Object.fromEntries(Object.entries(copied ?? {}).filter(([id]) => used.has(id))), ...madeAtHand(doc, (id) => findMade(id, project, library)) };
    },
    cameras(doc) {
      const { project, library } = game.made();
      const out: Record<string, NonNullable<ReturnType<typeof findMade>>["camera"] & object> = {};
      for (const id of madeIds(doc)) {
        const camera = findMade(id, project, library)?.camera;
        if (camera) out[id] = camera;
      }
      return out;
    },
    async play(document, tell) {
      try {
        if (isSeqFile(document.uri.path)) return warn("a sequence plays in the game on an actor, in a scene.");
        const doc = sceneIn(document);
        // Made animations: their game files are brought up to this moment first, so a clip changed in
        // REDcode since the scene's last save plays as changed; the sheet then names each by its path.
        const onDisk = document.uri.scheme === "file";
        if (onDisk && madeIds(doc).length) await writeClipsNow?.(document, false);
        const clips = onDisk ? clipsFor(document.uri.fsPath, doc) : undefined;
        const { sheet, notes: every } = cuesOf(doc, clips?.made);
        // D6b: a clip whose file is not in the scene's folder is left out of the play, and said by itself
        // below: what the game does with it is not in the question.
        const heard = soundsFor(document.uri.fsPath, sheet);
        const notes = every.filter((n) => {
          const file = n.kind === "sound" && n.clip ? soundOf(findClip(doc, n.clip)?.clip ?? ({} as never))?.file : undefined;
          return !file || !heard.missing.includes(file);
        });
        if (!playable(sheet)) return warn(`nothing to play in the game. ${notes.find((n) => !n.clip)?.text ?? "No actor track has a clip the game can play."}`);
        const list = notes.map((n) => n.text).join("\n");
        if (notes.length && agreed.get(document.uri.toString()) !== list) {
          const go = await vscode.window.showWarningMessage(
            `The game will not match the preview in ${notes.length} place${notes.length === 1 ? "" : "s"}.`,
            { modal: true, detail: notes.map((n) => `- ${n.text}`).join("\n") },
            "Play Anyway",
          );
          if (go !== "Play Anyway") return;
          agreed.set(document.uri.toString(), list);
        }
        const link = setOf(doc);
        let stage: ReturnType<typeof stageFor>;
        if (link) {
          const { library, project } = roots();
          const file = fileOf(link, library, project?.dir);
          if (!file || !fs.existsSync(file)) return warn(`the scene's set "${link.name}" was not found, so the scene cannot play on it. Choose the set again, or remove it.`);
          stage = stageFor(doc, fs.readFileSync(file, "utf8"));
        }
        // The first call from EDGEdirector to the game app waits for the player's Allow in the game
        // (REDnode's Editor request window): a wait is said, so the tab does not look stuck.
        const waiting = setTimeout(() => tell({ text: "Waiting for the game: if REDnode asks there, answer its question", bad: false, active: false }), 1500);
        let there = false;
        try {
          // The wait ends with the game's answer, not with the message that says what is missing.
          there = await playerReady(() => (clearTimeout(waiting), tell({ text: "", bad: false, active: false })));
        } finally {
          clearTimeout(waiting);
        }
        if (!there) return tell({ text: "", bad: false, active: false });
        tellRoots();
        // The player plays one scene at a time: the tab whose scene was playing hears that it was taken over.
        const mineDoc = document.uri.toString();
        const taken = telling && tellingFor !== mineDoc ? { tell: telling, doc: tellingFor } : undefined;
        taken?.tell({ text: "Another scene plays in the game now", bad: false, active: false });
        aside.delete(mineDoc);
        over();
        if (taken) aside.set(taken.doc, taken.tell);
        tellingFor = mineDoc;
        tell({ text: "Sent to the game", bad: false, active: true });
        // D6b: the scene's sound files are named to the Director by where they are on this PC.
        // One that is not in the scene's folder is said, and the rest of the scene plays.
        if (heard.missing.length) warn(`${heard.missing.length === 1 ? `the sound file "${heard.missing[0]}" is` : `${heard.missing.length} sound files (${heard.missing.join(", ")}) are`} not in the scene's folder, and left out of the play.`);
        const id = playId();
        // Followed from now, so a Stop pressed while the call is on its way finds this tab.
        const mine = ++followed;
        clearInterval(watching);
        telling = tell;
        try {
          // Lines (LN4): the scene's packed lines, by where they are on this PC, or why the game app leaves them out.
          const spoken = sheet.lines?.length && document.uri.scheme === "file" ? linesFor(document.uri.fsPath, doc) : undefined;
          const first = await sendPlay({ id, file: document.uri.fsPath, sheet, stage, ...(Object.keys(heard.sounds).length ? { sounds: heard.sounds } : {}), ...(spoken ? { lines: spoken } : {}), ...(clips ? { clips: { archive: clips.archive, key: clips.key } } : {}) });
          if (mine !== followed) return;
          follow(id, tell, first);
        } catch (e) {
          if (!(e instanceof ChannelError)) throw e;
          if (mine !== followed) return;
          over();
          tell({ text: refused(e) ?? (e.reason === "failed" ? `Not played: ${e.message}` : "The game app did not answer: it stopped, or the game did"), bad: true, active: false });
        }
      } catch (e) {
        fail("Play in Game", e);
      }
    },
    async stop() {
      const tell = telling;
      try {
        // The game app answers when it has stopped: the cast and the set are gone by then.
        const s = await sendStop();
        over();
        tell?.(newsOf(s));
      } catch (e) {
        over();
        if (!(e instanceof ChannelError)) return fail("Stop in Game", e);
        // One that is gone says nothing: its people went with it.
        tell?.({ text: refused(e) ?? (e.reason === "failed" ? `The game did not stop it: ${e.message}` : "The player is not running: nothing is left to stop"), bad: !!refused(e) || e.reason === "failed", active: false });
      }
    },
  };

  // ---- Weather (D6a): the game's weather presets, for a weather clip's list ----
  let weatherList: string[] = [];
  let weatherAsked = false;
  const weathers: WeatherHost = {
    list: () => weatherList,
    async load() {
      if (weatherAsked) return false;
      weatherAsked = true;
      try {
        const bridge = await game.bridge();
        const page = await bridge.tweakRecords({ type: "WeatherPreset", flats: ["name"], offset: 0, limit: 500 });
        weatherList = page.items
          .map((item) => item.path)
          .filter((p): p is string => typeof p === "string" && p.startsWith("WeatherPresets."))
          .sort((a, b) => a.localeCompare(b));
        // An empty answer (the game's records not loaded yet) is asked for again too.
        if (!weatherList.length) weatherAsked = false;
        return weatherList.length > 0;
      } catch {
        // Asked again with the next scene: the bridge may be there then.
        weatherAsked = false;
        return false;
      }
    },
  };

  // ---- Audio (D6b): sound files kept with the scene, and the game's own sounds by name ----
  /** EDGEwave's API, when EDGEwave is installed: the game's sound events, and one played in VS Code. */
  interface WaveApi {
    apiVersion: number;
    soundEvents(o: { query?: string; limit?: number }): Promise<{ name: string; loops?: boolean; min?: number; max?: number; music?: boolean }[]>;
    playEvent(o: { name: string; show?: boolean }): Promise<{ ok: boolean; reason?: string; where?: string }>;
    /** Stops what `playEvent` plays with `show: false` (EDGEwave's docs/api.md, "Playing with no tab"). */
    stopSound?(): Promise<unknown>;
    /** EDGEwave 0.6.0 on (its #19): makes its player and its events list ready, playing nothing. */
    warmUp?(): Promise<unknown>;
    /** EDGEwave 0.6.0 on (its #19): fetches and decodes what a quiet playEvent of that name would play, playing nothing. */
    prepareEvent?(o: { name: string }): Promise<{ ok: boolean; reason?: string; where?: string }>;
  }
  /** Whether EDGEwave was made ready for the preview's game sounds in this window. */
  let warmed = false;
  /** The game sounds asked of EDGEwave's prepareEvent in this window, and the queue they go through. */
  const prepared = new Set<string>();
  let readying: Promise<void> = Promise.resolve();
  /** Whether the preview asked EDGEwave for a game sound that has not been stopped since: what the "is stopped" line goes by. */
  let sounding = false;
  /** Game sounds the preview's play does not try again in this window: EDGEwave could not play them in VS Code. */
  const noPreview = new Set<string>();
  const wave = async (): Promise<WaveApi | undefined> => {
    const ext = vscode.extensions.getExtension<WaveApi>("edgemodders.edgewave");
    if (!ext) return undefined;
    try {
      const api = ext.isActive ? ext.exports : await ext.activate();
      return api?.apiVersion === 1 ? api : undefined;
    } catch {
      return undefined;
    }
  };
  /** Asks for a game sound: EDGEwave's list as the modder types, or a typed name without EDGEwave. */
  const askEvent = async (now = ""): Promise<{ name: string; seconds?: number } | undefined> => {
    const api = await wave();
    if (!api)
      return vscode.window
        .showInputBox({ title: "Game sound", prompt: "The name of one of the game's sound events. With EDGEwave installed, this is a list to search.", value: now, validateInput: (v) => (/\s/.test(v.trim()) ? "A game sound's name has no spaces" : undefined) })
        .then((v) => (v?.trim() ? { name: v.trim() } : undefined));
    type Row = vscode.QuickPickItem & { event?: { name: string; seconds?: number } };
    return new Promise((done) => {
      const pick = vscode.window.createQuickPick<Row>();
      pick.title = "Game sound";
      pick.placeholder = "Words of a sound event's name, such as door open or ui menu";
      pick.value = now;
      pick.matchOnDescription = true;
      let asked = 0;
      const search = async () => {
        const mine = ++asked;
        const query = pick.value.trim();
        pick.busy = true;
        let rows: Row[] = [];
        try {
          const found = await api.soundEvents({ query, limit: 80 });
          rows = found.map((e) => {
            const seconds = !e.loops && typeof e.max === "number" && e.max > 0 ? e.max : undefined;
            return { label: e.name, description: [e.music ? "music" : "", e.loops ? "loops" : seconds ? `${Number(seconds.toFixed(2))} s` : ""].filter(Boolean).join(" · "), event: { name: e.name, seconds }, alwaysShow: true };
          });
        } catch (e) {
          rows = [{ label: "EDGEwave could not list the game's sounds", description: (e as Error).message, alwaysShow: true }];
        }
        if (mine !== asked) return;
        // A name the list does not have can still be used as typed: the game may know it.
        if (query && !/\s/.test(query) && !rows.some((r) => r.event?.name === query)) rows.push({ label: query, description: "as typed", event: { name: query }, alwaysShow: true });
        pick.items = rows;
        pick.busy = false;
      };
      let timer: ReturnType<typeof setTimeout> | undefined;
      pick.onDidChangeValue(() => {
        clearTimeout(timer);
        timer = setTimeout(() => void search(), 200);
      });
      let chosen: Row["event"];
      pick.onDidAccept(() => {
        chosen = pick.selectedItems[0]?.event;
        if (chosen) pick.hide();
      });
      pick.onDidHide(() => {
        clearTimeout(timer);
        pick.dispose();
        done(chosen);
      });
      pick.show();
      void search();
    });
  };
  // Lines (LN1): a line lane's voice and its lines are picked from the game's own, read through REDbridge.
  const lineCall = async () => callOf(await game.bridge());
  const chooseVoice = async (document: vscode.TextDocument, laneId: string): Promise<Voice | undefined> => {
    const doc = sceneIn(document);
    const lane = findTrack(doc, laneId);
    if (!lane || lane.kind !== "line") return undefined;
    const speaker = speakerOf(doc, lane);
    const voice = await vscode.window.withProgress({ location: vscode.ProgressLocation.Window, title: "EDGEdirector: reading the game's voices" }, async () => pickVoice(await lineCall(), speaker?.actor?.name ?? speaker?.name, voiceOf(lane)));
    if (voice) await applyEdit(document, (d) => setVoice(d, laneId, voice));
    return voice;
  };
  const lines: LineHost = {
    async add(document, track, at) {
      try {
        const lane = findTrack(sceneIn(document), track);
        if (!lane || lane.kind !== "line") return;
        const voice = voiceOf(lane) ?? (await chooseVoice(document, track));
        if (!voice) return;
        const line = await pickLine(await lineCall(), voice, (text) => game.note(text));
        if (!line) return;
        let id = "";
        await applyEdit(document, (d) => {
          const made = addLineClip(d, track, line, at);
          id = made.id;
          return made.doc;
        });
        if (id) scenes.select(document, id);
      } catch (e) {
        if (e instanceof EditError) return warn(`${e.message}.`);
        fail("Add Line", e);
      }
    },
    async voice(document, track) {
      try {
        await chooseVoice(document, track);
      } catch (e) {
        if (e instanceof EditError) return warn(`${e.message}.`);
        fail("Choose Voice", e);
      }
    },
  };
  // Lines (LN3): a scene's lines are written as small game scenes by EDGEquest's writer and packed,
  // into `lines` beside the scene's file, when the scene is saved with lines that changed.
  type QuestApi = { apiVersion: number; writeSpeakingFiles(request: { outDir: string; scenes: unknown[]; phase?: unknown }): Promise<{ files?: string[]; errors?: string[]; warnings?: string[] }> };
  const quest = async (): Promise<QuestApi | undefined> => {
    const ext = vscode.extensions.getExtension<QuestApi>("edgemodders.edgequest");
    if (!ext) return undefined;
    try {
      const api = ext.isActive ? ext.exports : await ext.activate();
      return api?.apiVersion === 1 && typeof api.writeSpeakingFiles === "function" ? api : undefined;
    } catch {
      return undefined;
    }
  };
  /** Brings a saved scene's `lines` folder up to it. `asked`: the modder's own command, which says the outcome in a message too. */
  const linesBusy = new Set<string>();
  const writeSceneLines = async (document: vscode.TextDocument, asked: boolean): Promise<void> => {
    const tell = (text: string, bad = false) => {
      game.note(`Lines: ${text}`);
      if (asked) void (bad ? vscode.window.showWarningMessage : vscode.window.showInformationMessage)(`EDGEdirector: ${text}`);
    };
    if (document.uri.scheme !== "file" || isSeqFile(document.uri.path)) return;
    const file = document.uri.fsPath;
    let doc: SceneDoc;
    try {
      doc = sceneIn(document);
    } catch {
      return;
    }
    if (!doc.tracks.some((t) => t.kind === "line") && !linesState(file)) return asked ? tell("this scene has no line lane") : undefined;
    if (linesCurrent(file, doc)) return asked ? tell("the lines' scenes are up to date") : undefined;
    if (linesBusy.has(file)) return;
    linesBusy.add(file);
    try {
      const api = await quest();
      if (!api) return tell("the lines' scenes were not written: that needs EDGEquest with its speaking scene writer (EDGEquest 0.2.0 or later). The lines stay in the scene", true);
      const bridge = await game.bridge();
      const done = await writeLines(
        file,
        doc,
        async (request) => {
          const r = await api.writeSpeakingFiles(request);
          return { files: r.files ?? [], errors: r.errors ?? [], warnings: r.warnings ?? [] };
        },
        (dir, outDir, name) => bridge.pack(dir, outDir, name),
      );
      if (done.state === "refused") return tell(`the lines' scenes were not written: ${done.errors.join("; ")}`, true);
      if (done.state === "none") return tell("the scene has no line the game can speak: no scenes are kept for it");
      if (done.state === "written") tell(`${done.lines} ${done.lines === 1 ? "line's scene is" : "lines' scenes are"} written and packed${done.warnings.length ? `. EDGEquest says: ${done.warnings.join("; ")}` : ""}`, done.warnings.length > 0);
    } catch (e) {
      tell(`the lines' scenes were not written: ${(e as Error).message}`, true);
    } finally {
      linesBusy.delete(file);
    }
  };
  // Made animations in the game (MA2): the game files of the made clips a scene uses are copied and
  // packed into `clips` beside the scene's file, when the scene is saved and before a play from here.
  const clipsBusy = new Map<string, Promise<void>>();
  /** Brings a scene's `clips` folder up to a document. `asked`: the modder's own command, which says the outcome in a message too. */
  const writeSceneClips = (document: vscode.TextDocument, asked: boolean): Promise<void> => {
    const tell = (text: string, bad = false) => {
      game.note(`Made clips: ${text}`);
      if (asked) void (bad ? vscode.window.showWarningMessage : vscode.window.showInformationMessage)(`EDGEdirector: ${text}`);
    };
    if (document.uri.scheme !== "file" || isSeqFile(document.uri.path)) return Promise.resolve();
    const file = document.uri.fsPath;
    // One write at a time for a clips folder: a play waits for the save's.
    const busy = clipsDir(file).toLowerCase();
    const run = (clipsBusy.get(busy) ?? Promise.resolve()).then(async () => {
      let doc: SceneDoc;
      try {
        doc = sceneIn(document);
      } catch {
        return;
      }
      if (!madeIds(doc).length && !clipsState(file)) return asked ? tell("this scene uses no made animation") : undefined;
      try {
        const { project, library } = game.made(true);
        const done = await writeClips(
          file,
          doc,
          (id) => findMade(id, project, library),
          async (dir, outDir, name) => (await game.bridge()).pack(dir, outDir, name),
        );
        for (const l of done.left) tell(`a made animation is left out of the game: ${l.why}`, true);
        // The open tabs' In the game notes go by the scene's copy: they are told when it changed.
        if (done.state === "written" || done.state === "none") scenes.resend();
        if (done.state === "refused") return tell(`the made clips were not written: ${done.errors.join("; ")}`, true);
        if (done.state === "none") return tell("the scene has no made animation with a game file: no clips are kept for it");
        const fromCopy = done.kept ? ` (${done.kept} from the scene's own copy: ${done.kept === 1 ? "it is" : "they are"} not in the open project or the Library now)` : "";
        if (done.state === "written") tell(`${done.clips} made ${done.clips === 1 ? "clip's game file is" : "clips' game files are"} copied and packed for the game${fromCopy}`);
        else if (asked) tell(`the made clips are up to date${fromCopy}`);
      } catch (e) {
        tell(`the made clips were not written, and the scene's copy is as it was: ${(e as Error).message}`, true);
      }
    });
    clipsBusy.set(busy, run);
    void run.finally(() => clipsBusy.get(busy) === run && clipsBusy.delete(busy));
    return run;
  };
  writeClipsNow = writeSceneClips;
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((saved) => void writeSceneClips(saved, false)),
    vscode.commands.registerCommand("edgedirector.writeClips", () => {
      const front = scenes.current();
      if (!front) return warn("open a scene first.");
      if (front.document.isDirty) return warn("save the scene first: the made clips are written from the saved scene.");
      return writeSceneClips(front.document, true);
    }),
  );
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument((saved) => void writeSceneLines(saved, false)),
    vscode.commands.registerCommand("edgedirector.writeLines", () => {
      const front = scenes.current();
      if (!front) return warn("open a scene first.");
      if (front.document.isDirty) return warn("save the scene first: the lines' scenes are written from the saved scene.");
      return writeSceneLines(front.document, true);
    }),
  );
  const sounds: SoundHost = {
    async addFile(document, track, at, measure) {
      try {
        if (document.uri.scheme !== "file") return warn("save the scene first: a sound file is kept in a folder beside the scene's file.");
        const picked = await vscode.window.showOpenDialog({ title: "Add a sound file to the scene", canSelectMany: false, openLabel: "Add Sound", filters: { "Sound files": [...SoundEndings] } });
        if (!picked?.[0]) return;
        const file = keepSound(picked[0].fsPath, document.uri.fsPath);
        let seconds: number;
        try {
          seconds = await measure(soundPath(document.uri.fsPath, file) ?? picked[0].fsPath);
        } catch (e) {
          return warn(`${path.basename(picked[0].fsPath)} was not added: ${(e as Error).message}.`);
        }
        let id = "";
        await applyEdit(document, (d) => {
          const made = addSoundClip(d, track, { file, seconds }, at);
          id = made.id;
          return made.doc;
        });
        if (id) scenes.select(document, id);
      } catch (e) {
        if (e instanceof EditError) return warn(`${e.message}.`);
        fail("Add Sound File", e);
      }
    },
    async addEvent(document, track, at) {
      try {
        const event = await askEvent();
        if (!event) return;
        let id = "";
        await applyEdit(document, (d) => {
          const made = addEventClip(d, track, event.name, at, event.seconds);
          id = made.id;
          return made.doc;
        });
        if (id) scenes.select(document, id);
      } catch (e) {
        if (e instanceof EditError) return warn(`${e.message}.`);
        fail("Add Game Sound", e);
      }
    },
    async pickEvent(document, clip) {
      try {
        const found = findClip(sceneIn(document), clip);
        const event = await askEvent(found ? (soundOf(found.clip)?.event ?? "") : "");
        if (event) await applyEdit(document, (d) => setSound(d, clip, { event: event.name }));
      } catch (e) {
        if (e instanceof EditError) return warn(`${e.message}.`);
        fail("Game Sound", e);
      }
    },
    async hear(event) {
      try {
        const api = await wave();
        if (!api) return warn("Hear needs EDGEwave: it plays the game's sounds in VS Code. Install EDGEwave, or listen in the game with Play in Game.");
        const r = await api.playEvent({ name: event, show: false });
        if (!r.ok) warn(`"${event}" was not played: ${r.reason ?? "EDGEwave gave no reason"}`);
      } catch (e) {
        fail("Hear", e);
      }
    },
    async preview(event) {
      // Quiet: without EDGEwave, or for a sound it cannot play here, the preview's play stays as silent as it was.
      try {
        const api = await wave();
        if (!api) return game.note(`Preview: the game sound "${event}" is not played: EDGEwave is not installed`);
        if (noPreview.has(event)) return;
        // Set before the answer: a short clip's stop can come while the play is still asked for.
        sounding = true;
        const r = await api.playEvent({ name: event, show: false });
        if (r.ok && r.where !== "game") return game.note(`Preview: the game sound "${event}" is played through EDGEwave`);
        sounding = false;
        noPreview.add(event);
        game.note(`Preview: the game sound "${event}" is not played here: ${r.ok ? "EDGEwave has no recording of it to play in VS Code" : (r.reason ?? "EDGEwave gave no reason")}`);
        // A music cue, or an event with no recordings, EDGEwave plays in the running game: not from a preview.
        if (r.ok) await api.stopSound?.();
      } catch (e) {
        sounding = false;
        noPreview.add(event);
        game.note(`Preview: the game sound "${event}" is not played here: ${(e as Error).message}`);
      }
    },
    warm(doc) {
      const events = [...new Set(doc.tracks.flatMap((t) => t.clips.map((c) => soundOf(c)?.event).filter((e): e is string => !!e)))];
      const fresh = events.filter((e) => !prepared.has(e));
      if (!events.length || (warmed && !fresh.length)) return;
      const first = !warmed;
      warmed = true;
      for (const e of fresh) prepared.add(e);
      // One at a time, in the order asked: EDGEwave's own queue is one at a time too.
      readying = readying.then(async () => {
        try {
          const api = await wave();
          if (!api) return;
          if (first) {
            // Without EDGEwave's own call, a search builds its events list, which is the long wait of a first sound.
            if (typeof api.warmUp === "function") await api.warmUp();
            else await api.soundEvents({ query: "ui_menu", limit: 1 });
            game.note("Preview: EDGEwave is made ready for the scene's game sounds");
          }
          if (typeof api.prepareEvent !== "function") return;
          // Each sound fetched and decoded ahead (EDGEwave 0.6.0 on), so its first play does not start late and a short clip is heard.
          for (const event of fresh) {
            const r = await api.prepareEvent({ name: event });
            if (r.ok) continue;
            noPreview.add(event);
            game.note(`Preview: the game sound "${event}" is not played here: ${r.where === "game" ? "EDGEwave has no recording of it to play in VS Code" : (r.reason ?? "EDGEwave gave no reason")}`);
          }
        } catch {
          // The first sound is then as late as it was.
        }
      });
    },
    async hush() {
      try {
        const api = await wave();
        if (!api?.stopSound) return;
        // The stop is always asked (a sound from Hear may be playing); the line is only for a sound the preview started.
        const was = sounding;
        sounding = false;
        await api.stopSound();
        if (was) game.note("Preview: the game sound is stopped");
      } catch {
        // Nothing was playing, or EDGEwave is gone.
      }
    },
  };

  // ---- Pins (DR3): a scene's pin file, named places in the world ----
  const pinFile = (document: vscode.TextDocument): string | undefined => {
    try {
      const link = document.uri.scheme === "file" && !isSeqFile(document.uri.path) ? pinsOf(sceneIn(document)) : undefined;
      return link ? pinFileOf(document.uri.fsPath, link) : undefined;
    } catch {
      return undefined;
    }
  };
  const pins: PinsHost = {
    file: pinFile,
    async sync(document) {
      try {
        const file = pinFile(document);
        const link = file ? pinsOf(sceneIn(document)) : undefined;
        const info = file ? readPinFile(file) : undefined;
        if (!link || !info) return;
        const next = { name: info.name || link.name, pins: info.pins };
        // Nothing is written when the scene already has these pins: the tab stays saved.
        if (linkPins(sceneIn(document), link.path, next) === sceneIn(document)) return;
        await applyEdit(document, (d) => linkPins(d, link.path, next));
        vscode.window.setStatusBarMessage("EDGEdirector: the scene follows its pins as they are now", 6000);
      } catch {
        // The text is not a scene just now, or the file is not a pin file.
      }
    },
    async choose(document) {
      try {
        if (document.uri.scheme !== "file") return warn("save the scene first: its pins are found from where its file is.");
        const rows = findPinFiles(document.uri.fsPath, roots().project?.dir);
        const From = { scene: "Beside this scene", game: "Your pins in the game (REDnode)", project: "The open project" };
        const Browse = "Browse for a pin file...";
        const row = await vscode.window.showQuickPick(
          [...rows.map((r) => ({ label: r.name, description: `${From[r.from]}  ·  ${r.pins} pin${r.pins === 1 ? "" : "s"}`, detail: r.file, file: r.file as string | undefined })), { label: Browse, description: "", detail: "A .pins.json file anywhere on this PC", file: undefined }],
          { title: "Choose Pins", placeHolder: "A pin file: named places in the world, dropped in the game", matchOnDescription: true, matchOnDetail: true },
        );
        if (!row) return;
        let file = row.file;
        if (!file) {
          const got = await vscode.window.showOpenDialog({ canSelectMany: false, title: "Choose Pins", filters: { "Pin files": ["json"] } });
          file = got?.[0]?.fsPath;
          if (!file) return;
          if (!file.toLowerCase().endsWith(PinsEnding)) return warn(`a pin file's name ends in ${PinsEnding}.`);
        }
        const info = readPinFile(file);
        if (!info) return warn("that pin file is gone.");
        const link = pinPathFor(document.uri.fsPath, file);
        await applyEdit(document, (d) => linkPins(d, link, { name: info.name || path.basename(file!, PinsEnding), pins: info.pins }));
      } catch (e) {
        fail("Choose Pins", e);
      }
    },
  };

  const scenes: SceneEditorProvider = new SceneEditorProvider(
    context,
    (uri) => void desk.opened(uri),
    chooseActor,
    {
      root: game.preview.root,
      body: (want) => game.previewBody(want),
      clip: (want) => game.previewClip(want),
    },
    sequences,
    sets,
    plays,
    pins,
    weathers,
    sounds,
    lines,
  );
  /** The scene in front as a document, or undefined when its text is not a scene just now. */
  const frontDoc = (): SceneDoc | undefined => {
    try {
      const front = scenes.current();
      return front && sceneIn(front.document);
    } catch {
      return undefined;
    }
  };
  // A sequence was saved: every open scene that links it takes it, and the Desk shows its new time.
  context.subscriptions.push(
    vscode.workspace.onDidSaveTextDocument(async (saved) => {
      // A saved scene may have a new set: the Sets view lists it under that set.
      if (saved.uri.path.toLowerCase().endsWith(".edgedir")) setsView.refresh();
      if (!isSeqFile(saved.uri.path)) return;
      desk.refresh();
      for (const d of scenes.documents()) await sequences.sync(d);
      scenes.resend();
    }),
  );
  // The Animations view's filters follow the actor of the track selected in the scene in front.
  const followActor = () => {
    const track = frontDoc()?.tracks.find((t) => t.id === scenes.current()?.track);
    animations.setActor(track?.kind === "actor" ? track.actor : undefined);
  };
  context.subscriptions.push(
    scenes.onDidChangeCurrent(followActor),
    vscode.workspace.onDidChangeTextDocument((e) => {
      if (e.document === scenes.current()?.document) followActor();
    }),
  );

  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(ViewType, scenes, {
      // The page keeps its place, zoom and selection while its tab is in the background.
      webviewOptions: { retainContextWhenHidden: true },
    }),
    deskTree,
    projectTree,
    libraryTree,
    setsTree,
    vscode.commands.registerCommand("edgedirector.filterDesk", () => desk.filter.ask()),
    vscode.commands.registerCommand("edgedirector.clearDeskFilter", () => desk.filter.set("")),
    vscode.commands.registerCommand("edgedirector.filterProject", () => projectView.filter.ask()),
    vscode.commands.registerCommand("edgedirector.clearProjectFilter", () => projectView.filter.set("")),
    vscode.commands.registerCommand("edgedirector.filterLibrary", () => libraryView.filter.ask()),
    vscode.commands.registerCommand("edgedirector.clearLibraryFilter", () => libraryView.filter.set("")),
    vscode.commands.registerCommand("edgedirector.filterSets", () => setsView.filter.ask()),
    vscode.commands.registerCommand("edgedirector.clearSetsFilter", () => setsView.filter.set("")),
    // Look Again in either view reads the made animations and EDGEbuilder's scenes from disk once more.
    vscode.commands.registerCommand("edgedirector.refreshLibrary", () => (game.refreshMade(), libraryView.refresh(), setsView.refresh())),
    vscode.commands.registerCommand("edgedirector.refreshProject", () => (game.refreshMade(), projectView.refresh(), setsView.refresh())),
    vscode.commands.registerCommand("edgedirector.libraryEverything", () => libraryView.setEverything(true)),
    vscode.commands.registerCommand("edgedirector.libraryMine", () => libraryView.setEverything(false)),
    animTree,
    // The filter, as REDcode's Game Assets view has it: a pattern over each animation's path and
    // name, applied while it is typed; the tree keeps what matches.
    vscode.commands.registerCommand("edgedirector.filterAnimations", () => {
      const input = vscode.window.createInputBox();
      input.title = "Filter Animations";
      input.placeholder = "Part of a path or a name: walk*, *_loop, judy sit, ep1\\*.anims (empty shows everything)";
      input.prompt = "Narrows what the view shows, the tree or a search's hits. Matched against each animation file's path and each animation's name. Words must all match; * and ? are wildcards; case does not matter. Enter or click away keeps the filter.";
      input.value = animations.pattern;
      let timer: ReturnType<typeof setTimeout> | undefined;
      input.onDidChangeValue((value) => {
        clearTimeout(timer);
        timer = setTimeout(() => applyAnimFilter(value), 300);
      });
      input.onDidAccept(() => {
        clearTimeout(timer);
        applyAnimFilter(input.value);
        input.hide();
      });
      input.onDidHide(() => input.dispose());
      input.show();
    }),
    vscode.commands.registerCommand("edgedirector.clearAnimationsFilter", () => applyAnimFilter("")),
    // While a view's filter is on its funnel is the filled one: the same command under a second name, since a
    // button's icon cannot change (the owner's rule for every tool, 2026-12-25).
    ...["Desk", "Project", "Library", "Sets", "Animations"].map((view) => vscode.commands.registerCommand(`edgedirector.filter${view}On`, () => vscode.commands.executeCommand(`edgedirector.filter${view}`))),

    vscode.commands.registerCommand("edgedirector.readGame", () => game.refresh()),
    vscode.commands.registerCommand("edgedirector.readGameAgain", () => game.refresh(true)),
    vscode.commands.registerCommand("edgedirector.showLog", () => game.showLog()),
    // The book in the tool's own side bar header (EDGEkit shows it; VS Code has no such menu yet) and in the Command Palette.
    // The page opens in a tab of the editor (its integrated browser), which has its own Open in External
    // Browser. Where the editor has no integrated browser (an older VS Code, the editor in a browser), the system's opens it.
    vscode.commands.registerCommand("edgedirector.openWiki", async () => {
      const url = "https://edgemodders.ai/wiki/edgedirector/";
      // The integrated browser, then VS Code's Simple Browser (an older VS Code, VSCodium), each a tab; then the system's.
      for (const command of ["workbench.action.browser.open", "simpleBrowser.show"]) {
        try {
          await vscode.commands.executeCommand(command, url);
          return;
        } catch {
          // Not in this editor: the next way.
        }
      }
      await vscode.env.openExternal(vscode.Uri.parse(url));
    }),
    // The filled magnifier, shown in the plain one's place while a search is on (a menu's icon cannot change; the owner's DR28).
    vscode.commands.registerCommand("edgedirector.searchAnimationsOn", () => vscode.commands.executeCommand("edgedirector.searchAnimations")),
    vscode.commands.registerCommand("edgedirector.searchAnimations", async () => {
      const text = await vscode.window.showInputBox({
        title: "Search Animations",
        prompt: "Loose words from an animation's name, its file or its folder, in any order. What is found is listed in the view until Clear the Search; the Filter narrows it.",
        placeHolder: "judy sit",
        value: animations.search,
      });
      if (text !== undefined) animations.setSearch(text);
    }),
    vscode.commands.registerCommand("edgedirector.clearAnimationSearch", () => animations.setSearch("")),
    vscode.commands.registerCommand("edgedirector.copyAnimPath", (item: AnimItem | undefined) => {
      if (item?.kind === "set") return vscode.env.clipboard.writeText(item.path);
      if (item?.kind === "clip") return vscode.env.clipboard.writeText(item.set);
      if (item?.kind === "made") return vscode.env.clipboard.writeText(item.anim.file || item.anim.where);
    }),
    vscode.commands.registerCommand("edgedirector.refreshAnimations", () => game.refreshMade()),
    vscode.commands.registerCommand("edgedirector.copyAnimName", (item: AnimItem | undefined) => {
      if (item?.kind === "clip") return vscode.env.clipboard.writeText(item.clip.name);
      if (item?.kind === "made") return vscode.env.clipboard.writeText(item.anim.name);
    }),
    vscode.commands.registerCommand("edgedirector.animFitsOn", () => animations.setFilter("fits", true)),
    vscode.commands.registerCommand("edgedirector.animFitsOff", () => animations.setFilter("fits", false)),
    vscode.commands.registerCommand("edgedirector.animCarriedOn", () => animations.setFilter("carried", true)),
    vscode.commands.registerCommand("edgedirector.animCarriedOff", () => animations.setFilter("carried", false)),

    // An animation from the view becomes a clip on the selected actor track, at the playhead.
    vscode.commands.registerCommand("edgedirector.addToTrack", async (item: AnimItem | undefined) => {
      if (item?.kind !== "clip" && item?.kind !== "made") return;
      // A game animation is named by its set; a made one by its item's id, which never changes.
      const anim =
        item.kind === "clip"
          ? { set: item.set, name: item.clip.name, rig: item.rig || undefined, seconds: item.clip.seconds }
          : { id: item.anim.id, name: item.anim.name, rig: item.anim.rig || undefined, seconds: item.anim.seconds, title: item.anim.title };
      const front = scenes.current();
      const doc = frontDoc();
      if (!front || !doc) return void vscode.window.showWarningMessage("EDGEdirector: open a scene first. The animation goes on its selected actor track, at the playhead.");
      const actors = doc.tracks.filter((t) => t.kind === "actor");
      const picked = actors.find((t) => t.id === front.track) ?? (actors.length === 1 ? actors[0] : undefined);
      if (!picked) return void vscode.window.showWarningMessage(actors.length ? "EDGEdirector: select the actor track the animation should go on." : "EDGEdirector: the scene has no actor track yet. Add one with Add Track.");
      try {
        let made = "";
        await applyEdit(front.document, (d) => {
          const result = addAnimClip(d, picked.id, anim, front.playhead);
          made = result.id;
          return result.doc;
        });
        scenes.select(front.document, made);
        const now = frontDoc();
        const track = now && findTrack(now, picked.id);
        const clip = track?.clips.find((c) => c.id === made);
        const why = track && clip ? unfit(track, clip) : undefined;
        if (why) void vscode.window.showWarningMessage(`EDGEdirector: ${why}. The clip is on the track, marked unfit.`);
      } catch (e) {
        if (e instanceof EditError) void vscode.window.showWarningMessage(`EDGEdirector: ${e.message}`);
        else fail("Add to Track", e);
      }
    }),

    vscode.commands.registerCommand("edgedirector.newScene", async () => {
      const name = await vscode.window.showInputBox({
        title: "New Scene",
        prompt: "A name for the scene. It is made on the Desk, and can go into a project or the Library later.",
        placeHolder: "Alley talk",
        validateInput: (v) => {
          try {
            fileName(v);
            return undefined;
          } catch (e) {
            return (e as Error).message;
          }
        },
      });
      if (name === undefined) return;
      try {
        const scene = newScene(name);
        desk.refresh();
        await openScene(vscode.Uri.file(scene.file));
      } catch (e) {
        fail("New Scene", e);
      }
    }),

    vscode.commands.registerCommand("edgedirector.refreshSets", () => setsView.refresh()),
    // A set's file, or in the Library and Project views a made animation's or another item's folder.
    vscode.commands.registerCommand("edgedirector.revealSet", (item: SetItem | ShelfRow | undefined) => {
      const where = item?.kind === "set" ? item.set.file : item?.kind === "made" ? item.anim.file || item.anim.where : item?.kind === "other" ? item.item.folder : undefined;
      if (where) return vscode.commands.executeCommand("revealFileInOS", vscode.Uri.file(where));
    }),
    // A new scene on the Desk that plays on a set, with a track for each of its people.
    vscode.commands.registerCommand("edgedirector.newSceneOnSet", async (item: SetItem | undefined) => {
      const set = item?.kind === "set" ? item.set : await pickSet("New Scene on a Set");
      if (!set || set.error) return;
      const name = await vscode.window.showInputBox({
        title: `New Scene on "${set.name}"`,
        prompt: "A name for the scene. This fixes where it plays: where this EDGEbuilder scene is in the world, not in front of V or at a pin. It gets a track for each of the set's people. Remove Set in the scene's inspector frees it again.",
        value: listDesk().some((s) => s.name.toLowerCase() === set.name.toLowerCase()) ? "" : set.name,
        validateInput: (v) => {
          try {
            fileName(v);
            return undefined;
          } catch (e) {
            return (e as Error).message;
          }
        },
      });
      if (name === undefined) return;
      try {
        const text = fs.readFileSync(set.file, "utf8");
        const info = parseSet(text);
        const actors = await vscode.window.withProgress({ location: vscode.ProgressLocation.Window, title: "EDGEdirector: reading the set's people" }, () => actorsOf(info.people));
        const first = addSetPeople(chooseSet(newDoc(name.trim()), linkTo(set.where, set.path, info, hashOf(text))), info, actors).doc;
        const scene = newScene(name, undefined, first);
        desk.refresh();
        setsView.refresh();
        await openScene(vscode.Uri.file(scene.file));
        if (info.vehicles) void vscode.window.showInformationMessage(`EDGEdirector: "${set.name}" has ${info.vehicles} vehicle${info.vehicles === 1 ? "" : "s"}. Vehicles have no track yet.`);
      } catch (e) {
        fail("New Scene on This Set", e);
      }
    }),

    vscode.commands.registerCommand("edgedirector.newSequence", async () => {
      const name = await nameBox("New Sequence", "A name for the sequence: a run of clips and transitions for one rig, kept on the Desk.");
      if (name === undefined) return;
      const base = (who: string) => `base\\characters\\base_entities\\${who}_base\\${who}_base.rig`;
      const track = frontDoc()?.tracks.find((t) => t.id === scenes.current()?.track);
      const own = track?.actor?.rig && !track.actor.standIn ? track.actor : undefined;
      const rigs = [
        ...(own ? [{ label: `${own.name ?? "The selected actor"}'s rig`, description: rigName(own.rig), rig: own.rig! }] : []),
        { label: "The feminine base rig", description: "woman_base", rig: base("woman") },
        { label: "The masculine base rig", description: "man_base", rig: base("man") },
      ];
      const rig = await vscode.window.showQuickPick(rigs, { title: `New Sequence: "${name.trim()}"`, placeHolder: "Which rig is the sequence for? It goes onto any actor with that rig" });
      if (!rig) return;
      try {
        const item = newSequence(name, newSeq(name.trim(), rig.rig));
        desk.refresh();
        await openScene(vscode.Uri.file(item.file));
      } catch (e) {
        fail("New Sequence", e);
      }
    }),

    // A sequence from the Desk becomes one block on the selected actor track, at the playhead.
    vscode.commands.registerCommand("edgedirector.addSequenceToTrack", async (item: unknown) => {
      const picked = sceneOf(item);
      const seq = picked?.kind === "sequence" ? refOf(picked.id) : undefined;
      if (!picked || !seq) return;
      const front = scenes.current();
      const doc = frontDoc();
      if (!front || !doc) return void vscode.window.showWarningMessage("EDGEdirector: open a scene first. The sequence goes on its selected actor track, at the playhead.");
      const actors = doc.tracks.filter((t) => t.kind === "actor");
      const lane = actors.find((t) => t.id === front.track) ?? (actors.length === 1 ? actors[0] : undefined);
      if (!lane) return void vscode.window.showWarningMessage(actors.length ? "EDGEdirector: select the actor track the sequence should go on." : "EDGEdirector: the scene has no actor track yet. Add one with Add Track.");
      try {
        let made = "";
        await applyEdit(front.document, (d) => {
          const result = addSeqClip(d, lane.id, seq, front.playhead);
          made = result.id;
          return result.doc;
        });
        scenes.select(front.document, made);
        const now = frontDoc();
        const track = now && findTrack(now, lane.id);
        const clip = track?.clips.find((c) => c.id === made);
        const why = track && clip ? unfit(track, clip) : undefined;
        if (why) void vscode.window.showWarningMessage(`EDGEdirector: ${why}. The block is on the track, marked unfit.`);
      } catch (e) {
        if (e instanceof EditError) void vscode.window.showWarningMessage(`EDGEdirector: ${e.message}`);
        else fail("Add to Track", e);
      }
    }),

    vscode.commands.registerCommand("edgedirector.openScene", (uri: vscode.Uri) => openScene(uri)),
    vscode.commands.registerCommand("edgedirector.refreshDesk", () => desk.refresh()),

    vscode.commands.registerCommand("edgedirector.renameScene", async (item: unknown) => {
      const scene = sceneOf(item);
      if (!scene) return;
      const name = await vscode.window.showInputBox({
        title: scene.kind === "sequence" ? "Rename Sequence" : "Rename Scene",
        value: scene.name,
        validateInput: (v) => {
          try {
            fileName(v);
            return undefined;
          } catch (e) {
            return (e as Error).message;
          }
        },
      });
      if (name === undefined || name.trim() === scene.name) return;
      const wasOpen = tabsOf(scene.folder).length > 0;
      if (!(await closeTabs(scene, "rename"))) return;
      try {
        const renamed = renameScene(scene, name);
        desk.refresh();
        // A renamed sequence: the open scenes' blocks take its name, and say how they stand now.
        if (scene.kind === "sequence") {
          for (const d of scenes.documents()) await sequences.sync(d);
          scenes.resend();
        }
        if (wasOpen) await openScene(vscode.Uri.file(renamed.file));
      } catch (e) {
        fail("Rename Scene", e);
        desk.refresh();
      }
    }),

    vscode.commands.registerCommand("edgedirector.deleteScene", async (item: unknown) => {
      const scene = sceneOf(item);
      if (!scene) return;
      const go = await vscode.window.showWarningMessage(`Delete the ${scene.kind === "sequence" ? "sequence" : "scene"} "${scene.name}" from the Desk?`, { modal: true, detail: scene.kind === "sequence" ? "Its folder goes to the Recycle Bin, so it can be brought back from there. Scenes that use it keep their own copy of its clips." : "Its folder goes to the Recycle Bin, so it can be brought back from there." }, "Delete");
      if (go !== "Delete") return;
      const wasOpen = tabsOf(scene.folder).length > 0;
      if (!(await closeTabs(scene, "delete"))) return;
      const folder = vscode.Uri.file(scene.folder);
      try {
        await vscode.workspace.fs.delete(folder, { recursive: true, useTrash: true });
      } catch (e) {
        // A drive with no Recycle Bin (a network or subst drive): ask again before deleting for good.
        const gone = await vscode.window.showWarningMessage(
          `"${scene.name}" could not be moved to the Recycle Bin. Delete it for good?`,
          { modal: true, detail: `This cannot be undone. Some drives, such as network drives, have no Recycle Bin.

${(e as Error).message}` },
          "Delete for Good",
        );
        if (gone === "Delete for Good") {
          try {
            await vscode.workspace.fs.delete(folder, { recursive: true, useTrash: false });
          } catch (e2) {
            fail("Delete Scene", e2);
          }
        } else if (wasOpen) await openScene(vscode.Uri.file(scene.file)); // Kept after all: its tab comes back.
      }
      desk.refresh();
      setsView.refresh();
      // Once more after a moment: seen once, the list kept an empty Sequences heading after the last one went.
      setTimeout(() => desk.refresh(), 700);
      // Open scenes that link a deleted sequence say so at once.
      scenes.resend();
    }),

    vscode.commands.registerCommand("edgedirector.revealScene", (item: unknown) => {
      const file = sceneOf(item)?.file ?? ((item as DeskItem | undefined)?.kind === "recent" ? (item as { file: string }).file : undefined);
      return vscode.commands.executeCommand("revealFileInOS", vscode.Uri.file(file ?? deskDir()));
    }),

    vscode.commands.registerCommand("edgedirector.forgetRecent", (item: unknown) => {
      if ((item as DeskItem | undefined)?.kind === "recent") return desk.forget((item as { file: string }).file);
    }),
  );

  // What the other EDGE tools may call (docs/api.md).
  // Packing scenes into a mod (docs/pack.md): the pack's page, and the commands that make and open a pack.
  const sceneFileOf = (scene: PackScene): string | undefined => {
    const onDesk = scene.desk ? listDesk().find((s) => s.kind !== "sequence" && s.id === scene.desk) : undefined;
    return onDesk?.file ?? (fs.existsSync(scene.file) ? scene.file : undefined);
  };
  const packHost: PackHost = {
    facts(scene) {
      const file = sceneFileOf(scene);
      if (!file) return { name: shownName(scene), found: false, placed: false };
      try {
        const doc = parseDoc(fs.readFileSync(file, "utf8"));
        return { name: doc.name, found: true, placed: doc.anchor.mode === "world" || doc.anchor.mode === "set" };
      } catch {
        return { name: shownName(scene), found: false, placed: false };
      }
    },
    async pick(pack) {
      const taken = new Set(pack.scenes.map((s) => (sceneFileOf(s) ?? s.file).toLowerCase()));
      const scenesOnDesk = listDesk().filter((s) => s.kind !== "sequence" && !taken.has(s.file.toLowerCase()));
      type Row = vscode.QuickPickItem & { scene?: DeskScene; browse?: true };
      const rows: Row[] = [...scenesOnDesk.map((scene): Row => ({ label: scene.name, description: "on the Desk", scene })), { label: "Browse for a scene file...", browse: true }];
      const picked = await vscode.window.showQuickPick(rows, { title: `Add a scene to ${pack.name}`, placeHolder: "A scene to pack into the mod" });
      if (!picked) return undefined;
      if (picked.scene) return { file: picked.scene.file, desk: picked.scene.id, start: { kind: "window" } };
      const file = (await vscode.window.showOpenDialog({ title: "A scene to pack into the mod", canSelectMany: false, openLabel: "Add the Scene", filters: { "EDGEdirector scenes": ["edgedir"] } }))?.[0];
      if (!file) return undefined;
      if (taken.has(file.fsPath.toLowerCase())) return void warn("that scene is in the mod already."), undefined;
      return { file: file.fsPath, start: { kind: "window" } };
    },
    async pack(file, pack, overwrite) {
      // A mod deleted from the Desk keeps its tab until it is closed: nothing is packed from it.
      if (!fs.existsSync(file)) throw new Error("This mod is no longer on the Desk: close its tab");
      // A scene open with unsaved changes is packed as it is on disk: said before, not after.
      const unsaved = pack.scenes.map((s) => sceneFileOf(s)).filter((f): f is string => !!f && vscode.workspace.textDocuments.some((d) => d.isDirty && d.uri.scheme === "file" && d.uri.fsPath.toLowerCase() === f.toLowerCase()));
      if (unsaved.length) throw new Error(`Save ${unsaved.length === 1 ? `"${path.basename(unsaved[0], path.extname(unsaved[0]))}"` : `${unsaved.length} scenes`} first: a mod is packed from the saved scenes`);
      const { project, library } = game.made(true);
      const api = await quest();
      const bridge = await game.bridge();
      const report = await vscode.window.withProgress({ location: vscode.ProgressLocation.Notification, title: `EDGEdirector: packing ${pack.name}` }, () =>
        writePack(file, pack, {
          runtimeDir: path.join(context.extensionPath, "dist", "pack-runtime"),
          edgedirector: String(context.extension.packageJSON.version),
          resolve: sceneFileOf,
          read: (f) => parseDoc(fs.readFileSync(f, "utf8")),
          find: (id) => findMade(id, project, library),
          setText: (doc) => {
            const link = setOf(doc);
            const { library: lib, project: proj } = roots();
            const setFile = link ? fileOf(link, lib, proj?.dir) : undefined;
            return setFile && fs.existsSync(setFile) ? fs.readFileSync(setFile, "utf8") : undefined;
          },
          ...(api
            ? {
                writer: async (request) => {
                  const r = await (api as unknown as { writeSpeakingFiles(request: unknown): Promise<{ files?: string[]; errors?: string[]; warnings?: string[] }> }).writeSpeakingFiles(request);
                  return { files: r.files ?? [], errors: r.errors ?? [], warnings: r.warnings ?? [] };
                },
              }
            : {}),
          packer: (dir, outDir, name) => bridge.pack(dir, outDir, name),
          overwrite,
        }),
      );
      game.note(report.state === "packed" ? `Pack: ${pack.name} ${pack.version} is packed: ${report.zip} (${report.files} files)` : `Pack: ${pack.name} was not packed: ${report.errors.join("; ")}`);
      return report;
    },
    reveal: (zip) => void vscode.commands.executeCommand("revealFileInOS", vscode.Uri.file(zip)),
    async deck(zip) {
      // EDGEdeck has no call that takes a file yet: its own Add a Mod is opened, with the zip's path on the clipboard.
      const commands = await vscode.commands.getCommands(true);
      if (!commands.includes("edgedeck.addMod")) return void warn("EDGEdeck is not installed in this editor. The zip installs with any mod manager, or by extracting it into the game's folder.");
      await vscode.env.clipboard.writeText(zip);
      void vscode.window.showInformationMessage("EDGEdirector: the zip's path is on the clipboard. Paste it into EDGEdeck's Add a Mod. Nothing is deployed until you deploy in EDGEdeck.");
      await vscode.commands.executeCommand("edgedeck.addMod");
    },
  };
  const openPack = (uri: vscode.Uri) => vscode.commands.executeCommand("vscode.openWith", uri, PackViewType);
  const askPackName = (first = "") =>
    vscode.window.showInputBox({
      title: "Pack into a Mod",
      prompt: "A name for the mod, as a player will read it. Its scenes are packed into one zip a player installs.",
      value: first,
      validateInput: (v) => {
        try {
          fileName(v);
          return undefined;
        } catch (e) {
          return (e as Error).message;
        }
      },
    });
  context.subscriptions.push(
    vscode.window.registerCustomEditorProvider(PackViewType, new PackEditorProvider(context, packHost), { webviewOptions: { retainContextWhenHidden: true } }),
    vscode.commands.registerCommand("edgedirector.openPack", (uri?: vscode.Uri) => (uri ? openPack(uri) : undefined)),
    // Pack into a Mod: from a scene's row on the Desk, from the open scene, or with no scene at all.
    vscode.commands.registerCommand("edgedirector.packMod", async (item: unknown) => {
      try {
        const row = sceneOf(item);
        const front = row ? undefined : scenes.current();
        const scene: PackScene | undefined =
          row && row.kind !== "sequence"
            ? { file: row.file, desk: row.id, start: { kind: "window" } }
            : front && front.document.uri.scheme === "file" && !isSeqFile(front.document.uri.path)
              ? { file: front.document.uri.fsPath, ...(deskSceneOf(front.document.uri.fsPath) ? { desk: deskSceneOf(front.document.uri.fsPath)!.id } : {}), start: { kind: "window" } }
              : undefined;
        const packs = listPacks();
        type Row = vscode.QuickPickItem & { pack?: DeskPack };
        let target: DeskPack | undefined;
        if (packs.length) {
          const rows: Row[] = [{ label: "A new mod...", description: scene ? "with this scene" : "" }, ...packs.map((pack): Row => ({ label: pack.name, description: scene ? "add this scene to it" : "open it", pack }))];
          const picked = await vscode.window.showQuickPick(rows, { title: "Pack into a Mod", placeHolder: scene ? "Which mod takes this scene?" : "Which mod?" });
          if (!picked) return;
          target = picked.pack;
        }
        if (!target) {
          const name = await askPackName(scene ? path.basename(scene.file, path.extname(scene.file)) : "");
          if (name === undefined) return;
          target = newPackFile(name, scene ? [scene] : []);
        } else if (scene) {
          const pack = parsePack(fs.readFileSync(target.file, "utf8"));
          const same = (s: PackScene) => (s.desk && s.desk === scene.desk) || s.file.toLowerCase() === scene.file.toLowerCase();
          if (!pack.scenes.some(same)) fs.writeFileSync(target.file, formatPack({ ...pack, scenes: [...pack.scenes, scene] }));
        }
        desk.refresh();
        await openPack(vscode.Uri.file(target.file));
      } catch (e) {
        fail("Pack into a Mod", e);
      }
    }),
    vscode.commands.registerCommand("edgedirector.deletePack", async (item: unknown) => {
      const pack = item && (item as DeskItem).kind === "pack" ? (item as { pack: DeskPack }).pack : undefined;
      if (!pack) return;
      const go = await vscode.window.showWarningMessage(`Delete the mod "${pack.name}" from the Desk?`, { modal: true, detail: "Its list of scenes goes to the Recycle Bin. The scenes themselves stay, and so do the zips already packed." }, "Delete");
      if (go !== "Delete") return;
      try {
        await vscode.workspace.fs.delete(vscode.Uri.file(pack.file), { useTrash: true });
      } catch (e) {
        // A drive with no Recycle Bin (a network or subst drive): ask again before deleting for good, as for a scene.
        const gone = await vscode.window.showWarningMessage(
          `"${pack.name}" could not be moved to the Recycle Bin. Delete it for good?`,
          { modal: true, detail: `This cannot be undone. Some drives, such as network drives, have no Recycle Bin. The scenes and the zips already packed stay.\n\n${(e as Error).message}` },
          "Delete for Good",
        );
        if (gone === "Delete for Good") {
          try {
            await vscode.workspace.fs.delete(vscode.Uri.file(pack.file), { useTrash: false });
          } catch (e2) {
            fail("Delete Mod", e2);
          }
        }
      }
      desk.refresh();
    }),
    vscode.commands.registerCommand("edgedirector.revealPack", (item: unknown) => {
      const pack = item && (item as DeskItem).kind === "pack" ? (item as { pack: DeskPack }).pack : undefined;
      if (pack) return vscode.commands.executeCommand("revealFileInOS", vscode.Uri.file(fs.existsSync(packedDir(pack.file)) ? packedDir(pack.file) : pack.file));
    }),
  );

  return makeApi(String(context.extension.packageJSON.version), game);
}

export function deactivate(): void {}
