// Lines (LN1): the two pickers for a line lane. Whose voice the lane's lines come from, and one of
// that voice's lines from the game. Both read the game through REDbridge with REDcode's line list
// (src/core/lipsyncLines.ts, copied from REDcode's packages/lipsync-core at 195e5d3, unchanged):
// the game's lip sync map names each voice's scenes, each scene's set holds a clip for each line,
// and the game's text and voice maps give the words and the voice file.
import * as vscode from "vscode";
import { lipsyncCharacters, lipsyncLines, type BridgeCall, type LipsyncCharacter } from "./core/lipsyncLines";
import { guessVoice, plainWords, type Line, type Voice } from "./line";

/** How many of a voice's scenes are read at a time: the list fills as they come. */
const Page = 30;

/** Each voice's lines read so far in this window, by the bridge's call and the voice's id. */
const read = new WeakMap<BridgeCall, Map<string, { rows: LineRow[]; next: number; done: boolean }>>();

interface LineRow extends vscode.QuickPickItem {
  line?: Line;
}

const fileName = (p: string) => p.replace(/\//g, "\\").split("\\").pop() ?? p;

/** Asks whose voice a line lane's lines come from. Undefined when the player closes the list. */
export async function pickVoice(call: BridgeCall, actorName: string | undefined, now?: Voice): Promise<Voice | undefined> {
  const all = await lipsyncCharacters(call);
  const guessed = guessVoice(all.map((c) => ({ tag: c.voiceTag, id: c.id })), actorName);
  const guess = guessed && all.find((c) => c.id === guessed.id);
  type Row = vscode.QuickPickItem & { voice: Voice };
  const row = (c: LipsyncCharacter, why = ""): Row => ({ label: c.voiceTag, description: [`${c.scenes} ${c.scenes === 1 ? "scene" : "scenes"}`, why].filter(Boolean).join(" · "), voice: { tag: c.voiceTag, id: c.id } });
  const first = [...(now ? all.filter((c) => c.id === now.id).map((c) => row(c, "chosen now")) : []), ...(guess && guess.id !== now?.id ? [row(guess, `fits ${actorName}`)] : [])];
  const rest = all.filter((c) => !first.some((r) => r.voice.id === c.id)).map((c) => row(c));
  const picked = await vscode.window.showQuickPick([...first, ...rest], {
    title: `Whose voice${actorName ? ` for ${actorName}` : ""}?`,
    placeHolder: "A voice of the game, by its name: judy, panam, angelica_whelan. The lane's lines are picked from it",
    matchOnDescription: true,
  });
  return picked?.voice;
}

/**
 * Asks for one of a voice's lines. The list fills scene by scene as the game's files are read, and
 * typing narrows it by the words, the scene and the length. Undefined when the player closes it.
 */
export function pickLine(call: BridgeCall, voice: Voice, note: (text: string) => void): Promise<Line | undefined> {
  let known = read.get(call);
  if (!known) read.set(call, (known = new Map()));
  let mine = known.get(voice.id);
  if (!mine) known.set(voice.id, (mine = { rows: [], next: 0, done: false }));
  const store = mine;
  return new Promise((done) => {
    const pick = vscode.window.createQuickPick<LineRow>();
    pick.title = `A line of ${voice.tag}`;
    pick.placeholder = "Words of the line, or of its scene's name";
    pick.matchOnDescription = true;
    pick.matchOnDetail = true;
    let open = true;
    const show = () => {
      pick.items = store.rows.length ? store.rows : [{ label: store.done ? "The game has no lip synced lines for this voice" : "Reading the game's lines...", alwaysShow: true }];
    };
    const load = async () => {
      pick.busy = !store.done;
      try {
        // Scenes already read stay; the next pages follow while the list is open.
        while (open && !store.done) {
          const offset = store.next;
          const page = await lipsyncLines(call, { character: voice.id, offset, limit: Page });
          page.scenes.forEach((s, i) => {
            for (const raw of s.lines) {
              // A line in another language comes as markup: its translation is the words.
              const l = { ...raw, text: plainWords(raw.text) };
              store.rows.push({
                label: l.text ?? l.clip,
                description: `${Number(l.seconds.toFixed(2))} s${l.audio ? "" : " · no voice file"}`,
                detail: `${fileName(s.scene)} · scene ${offset + i + 1} of ${page.total}`,
                line: { id: l.lineId, set: s.set, clip: l.clip, ...(l.audio ? { voice: l.audio } : {}), ...(l.text ? { text: l.text } : {}), seconds: l.seconds, ...(/\.scene$/i.test(s.scene) ? { scene: s.scene } : {}), voiceTag: voice.id },
              });
            }
          });
          store.next = offset + page.scenes.length;
          if (!page.scenes.length || store.next >= page.total) store.done = true;
          if (open) show();
        }
      } catch (e) {
        note(`Lines: the game's lines of ${voice.tag} were not all read: ${(e as Error).message}`);
        if (open && !store.rows.length) pick.items = [{ label: "The game's lines could not be read", description: (e as Error).message, alwaysShow: true }];
      }
      pick.busy = false;
    };
    let chosen: Line | undefined;
    pick.onDidAccept(() => {
      chosen = pick.selectedItems[0]?.line;
      if (chosen) pick.hide();
    });
    pick.onDidHide(() => {
      open = false;
      pick.dispose();
      done(chosen);
    });
    show();
    pick.show();
    void load();
  });
}
