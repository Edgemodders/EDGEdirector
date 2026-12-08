// The Animations view: the game's animation files (sets) by folder, the animations inside each
// (D2.5, read with REDbridge's anims.info), a search by name, and two filters for the actor of the
// track selected in the scene editor. The Library's and the open project's made animations (D2.7)
// are listed in their own views (src/shelfView.ts, docs/views.md); a search or the fits filter
// here still finds them. docs/d2-cast-and-clips.md, "The animations".
import * as vscode from "vscode";
import type { ClipFacts, FoundClip } from "./core/animIndex";
import { filterAnims, type AnimFilter } from "./core/animFilter";
import { folderOf, setName } from "./core/animSets";
import { rigName, sameRig } from "./core/entity";
import type { MadeAnim } from "./core/made";
import type { Actor } from "./doc";
import type { Game } from "./game";
import { madeRow } from "./shelfView";

export type AnimItem =
  | { kind: "note"; text: string; detail?: string; icon?: string }
  | { kind: "group"; name: string }
  | { kind: "folder"; path: string; name: string; sets: number }
  | { kind: "set"; path: string }
  | { kind: "clip"; set: string; rig: string; clip: ClipFacts; flat?: boolean }
  /** A made animation from the open project or the Library (D2.7), found by a search or a filter. */
  | { kind: "made"; anim: MadeAnim };

const Limit = 500;
/** A filter that keeps this few files opens its folders; this few animations, its files too. */
const OpenFolders = 40;
const OpenClips = 200;

export class AnimationsView implements vscode.TreeDataProvider<AnimItem> {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  /** The words searched for. */
  search = "";
  /** Only animations made for the selected actor's rig. */
  fits = false;
  /** Only animations in the sets the selected actor's entity lists. */
  carried = false;
  /** The filter's pattern, as REDcode's Game Assets filter takes one: the tree keeps what matches. Empty for none. */
  pattern = "";
  private kept: { key: string; filter: AnimFilter | undefined } | undefined;
  /** Who acts on the track selected in the scene editor in front, if anyone. */
  private actor: Actor | undefined;

  constructor(private readonly game: Game) {
    game.onDidChange(() => this.changed.fire());
  }

  /** Sets the filter's pattern; an empty one shows every animation again. Answers what it keeps. */
  setPattern(pattern: string): AnimFilter | undefined {
    this.pattern = pattern.trim();
    void vscode.commands.executeCommand("setContext", "edgedirector.animFiltered", !!this.pattern);
    this.changed.fire();
    return this.filter();
  }

  /** What the pattern keeps now. Worked out again when more of the game's animations have been read. */
  filter(): AnimFilter | undefined {
    if (!this.pattern || this.game.state !== "ready") return undefined;
    const key = `${this.pattern}|${this.game.sets.sets.length}|${this.game.index.clips}`;
    if (this.kept?.key !== key) this.kept = { key, filter: filterAnims(this.pattern, this.game.sets.sets, (set) => this.game.index.set(set)?.clips) };
    return this.kept.filter;
  }

  setSearch(text: string): void {
    this.search = text.trim();
    void vscode.commands.executeCommand("setContext", "edgedirector.animSearch", !!this.search);
    this.changed.fire();
  }

  setFilter(which: "fits" | "carried", on: boolean): void {
    this[which] = on;
    void vscode.commands.executeCommand("setContext", `edgedirector.anim${which === "fits" ? "Fits" : "Carried"}`, on);
    this.changed.fire();
  }

  /** Called when the selected track's actor changes. */
  setActor(actor: Actor | undefined): void {
    const same = JSON.stringify(actor ?? null) === JSON.stringify(this.actor ?? null);
    this.actor = actor;
    if (!same && (this.fits || this.carried)) this.changed.fire();
  }

  /** The made animations a search and the fits filter leave: the project's, then the Library's without the ones the project has. */
  private madeFound(rig?: string): AnimItem[] {
    const { project, library } = this.game.made();
    const words = this.search.toLowerCase().split(/\s+/).filter(Boolean);
    const all = [...project, ...library.filter((l) => !project.some((p) => p.id === l.id))];
    return all
      .filter((a) => words.every((w) => `${a.title} ${a.name}`.toLowerCase().includes(w)) && (!rig || sameRig(a.rig, rig)))
      .map((anim): AnimItem => ({ kind: "made", anim }));
  }

  /** The flat list a search or a filter gives. */
  private async found(): Promise<AnimItem[]> {
    const index = this.game.index;
    const notes: AnimItem[] = [];
    if (this.game.state !== "ready") return this.madeFound();
    if (!index.setsRead) {
      // No animations read (yet): the files' names can still be searched.
      if (!this.search) return [{ kind: "note", text: "The filters need the animations inside each file, which are not read yet", icon: "info" }];
      const sets = this.game.sets.search(this.search, Limit);
      return [...this.madeFound(), { kind: "note", text: `${sets.total.toLocaleString()} animation ${sets.total === 1 ? "file" : "files"} for "${this.search}"`, icon: "search" }, ...sets.sets.map((path): AnimItem => ({ kind: "set", path }))];
    }
    let rig: string | undefined;
    let only: string[] | undefined;
    if (this.fits || this.carried) {
      if (!this.actor) return [{ kind: "note", text: "Select an actor track that has an actor, in the scene editor", detail: "The filters follow it", icon: "info" }];
      if (this.fits) {
        if (!this.actor.rig) return [{ kind: "note", text: `${this.actor.name ?? "The actor"}'s rig is not known yet`, detail: "Choose the actor again with the game's files there", icon: "warning" }];
        rig = this.actor.rig;
      }
      if (this.carried && this.actor.entity) {
        try {
          only = (await this.game.entity(this.actor.entity)).sets.map((s) => s.path);
        } catch (e) {
          notes.push({ kind: "note", text: "The actor's own animation files could not be read", detail: (e as Error).message, icon: "warning" });
        }
      }
    }
    const result = index.search({ text: this.search, rig, sets: only, limit: Limit });
    const what = [this.search ? `for "${this.search}"` : "", this.fits ? `that fit ${this.actor?.name ?? "the actor"} (${rigName(rig)})` : "", this.carried ? `in ${this.actor?.name ?? "the actor"}'s own files` : ""].filter(Boolean).join(", ");
    notes.unshift({
      kind: "note",
      text: `${result.total.toLocaleString()} ${result.total === 1 ? "animation" : "animations"} ${what}`,
      detail: [result.total > Limit ? `The first ${Limit} are shown; add a word to narrow it` : "", index.complete ? "" : "Still reading the game: more will come"].filter(Boolean).join(". ") || undefined,
      icon: "search",
    });
    // The actor's own files are the game's, so made animations are left out of that filter.
    return [...(this.carried ? [] : this.madeFound(rig)), ...notes, ...result.items.map((f: FoundClip): AnimItem => ({ kind: "clip", ...f, flat: true }))];
  }

  getChildren(item?: AnimItem): AnimItem[] | Promise<AnimItem[]> {
    if (!item) {
      // Until the game is read, the view's welcome text says why (package.json, viewsWelcome).
      // Made animations are listed in the Library and Project views (docs/views.md); here a search
      // or the fits filter still finds them, so one search covers every animation.
      if (this.game.state !== "ready") return [];
      if (this.search || this.fits || this.carried) return this.found();
      return [{ kind: "group", name: "Game" }];
    }
    if (this.game.state !== "ready") return [];
    // With a filter the tree keeps its shape and loses what does not match.
    const filter = this.filter();
    if (item.kind === "group" || item.kind === "folder") {
      const at = item.kind === "folder" ? item.path : "";
      const level = filter ? folderOf(filter.sets, at) : this.game.sets.folder(at);
      return [...level.folders.map((f): AnimItem => ({ kind: "folder", ...f })), ...level.sets.map((path): AnimItem => ({ kind: "set", path }))];
    }
    if (item.kind === "set") {
      const set = this.game.index.set(item.path);
      const only = filter?.clips.get(item.path);
      return set ? set.clips.filter((c) => !only || only.has(c.name)).map((clip): AnimItem => ({ kind: "clip", set: set.path, rig: set.rig, clip })) : [];
    }
    return [];
  }

  getTreeItem(item: AnimItem): vscode.TreeItem {
    switch (item.kind) {
      case "note": {
        const t = new vscode.TreeItem(item.text);
        t.description = item.detail;
        t.tooltip = item.detail ? `${item.text}. ${item.detail}` : item.text;
        t.iconPath = new vscode.ThemeIcon(item.icon ?? "info");
        return t;
      }
      case "group": {
        const t = new vscode.TreeItem(item.name, vscode.TreeItemCollapsibleState.Expanded);
        const index = this.game.index;
        const filter = this.filter();
        t.description = filter
          ? `${filter.sets.length.toLocaleString()} of ${this.game.sets.sets.length.toLocaleString()} files, ${filter.anims.toLocaleString()} animations`
          : `${this.game.sets.sets.length.toLocaleString()} files${index.setsRead ? `, ${index.clips.toLocaleString()} animations${index.complete ? "" : " so far"}` : ""}`;
        t.tooltip = `Read from ${this.game.where}.\n${this.game.clipsNote}${filter ? `\nFiltered by "${filter.pattern}"` : ""}`;
        t.iconPath = new vscode.ThemeIcon("game");
        return t;
      }
      case "folder": {
        // A filter that keeps little opens the tree down to what it kept. A row with another id is a new row to VS Code, so it takes the new state.
        const filter = this.filter();
        const open = !!filter && filter.sets.length <= OpenFolders;
        const t = new vscode.TreeItem(item.name, open ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed);
        t.description = item.sets.toLocaleString();
        t.tooltip = item.path;
        t.iconPath = vscode.ThemeIcon.Folder;
        if (filter) t.id = `folder|${item.path}|${filter.pattern}`;
        return t;
      }
      case "set": {
        const set = this.game.index.set(item.path);
        const filter = this.search || this.fits || this.carried ? undefined : this.filter();
        const only = filter?.clips.get(item.path);
        const shown = set ? (only ? only.size : set.clips.length) : 0;
        // A file kept for some of its animations opens to them, when the filter keeps few.
        const open = !!filter && !!only && filter.anims <= OpenClips;
        const t = new vscode.TreeItem(setName(item.path), shown ? (open ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed) : vscode.TreeItemCollapsibleState.None);
        if (filter) t.id = `set|${item.path}|${filter.pattern}`;
        // In a search the folder tells two sets of one name apart.
        t.description = [set ? `${only ? `${only.size} of ${set.clips.length}` : set.clips.length}${set.rig ? ` · ${rigName(set.rig)}` : ""}` : "", this.search ? item.path.slice(0, item.path.lastIndexOf("\\")) : ""].filter(Boolean).join("  ");
        t.tooltip = set ? `${item.path}\nRig: ${set.rig || "none named"}` : `${item.path}\nIts animations are not read yet`;
        t.iconPath = new vscode.ThemeIcon("symbol-event");
        t.contextValue = "animSet";
        return t;
      }
      case "made":
        // Only in a search or a filter's flat list: where it is kept is said on the row.
        return madeRow(item.anim, true);
      case "clip": {
        const c = item.clip;
        const t = new vscode.TreeItem(c.name);
        t.description = [`${c.seconds.toFixed(2)} s`, c.additive ? "additive" : "", c.rootMotion ? "moves" : "", item.flat ? setName(item.set) : ""].filter(Boolean).join(" · ");
        t.tooltip = new vscode.MarkdownString(
          [`**${c.name}**`, `${c.seconds.toFixed(3)} s, ${c.frames} frames at ${Math.round(c.fps)} a second`, `File: \`${item.set}\``, `Rig: ${item.rig ? rigName(item.rig) : "none named"}`, c.additive ? "Additive: laid over another animation, not a whole pose by itself" : "", c.rootMotion ? "Has root motion: it moves its character" : ""]
            .filter(Boolean)
            .join("\n\n"),
        );
        t.iconPath = new vscode.ThemeIcon(c.additive ? "layers" : "run");
        t.contextValue = "animClip";
        return t;
      }
    }
  }
}
