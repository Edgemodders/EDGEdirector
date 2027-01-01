// Play in game (D5d): how the extension reaches EDGEdirector's app in the game, and which one it needs.
// The Director is the REDnode package under director/ (edgedirector), its own release file: a
// player installs its zip with their mod manager, and EDGEdirector copies nothing into the game's folder
// (a developer's command aside). Play and Stop call the game app's service through REDnode's
// editor channel (src/channel.ts), after the player's Allow in the game. The folder
// %LOCALAPPDATA%\EDGEdirector\play carries the quiet things: the extension writes roots.json and
// editor.json there, the game app state.json and alive.json. It is in the player's own Windows
// profile, so only their own programs can write it. No VS Code in here.
// docs/play-through-rednode.md; docs/d5-play-in-game.md, "How VS Code reaches the player".
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import manifest from "../director/rednode-app.json";
import { call, ChannelError, info, RednodeNeeded, type ChannelOptions } from "./channel";
import type { CueSheet } from "./cues";
import type { SceneDoc } from "./doc";
import type { PlayLines } from "./lineFiles";
import { fromOf, setOf } from "./set";
import { soundPath } from "./soundFiles";

export const PlayerId = "edgedirector";

/** The Director this EDGEdirector was built with: an older one in the game is asked to be updated. */
export const DirectorVersion: string = manifest.version;

/** Where the Director's zip is: each EDGEdirector release on GitHub has it beside the extension. */
export const DirectorDownload = "https://github.com/Edgemodders/EDGEdirector/releases/latest";

/** The folder the extension and the game app share: `%LOCALAPPDATA%\EDGEdirector\play`. */
export function playDir(): string {
  const local = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  return path.join(local, "EDGEdirector", "play");
}

/** What the player says of a play (player/play.mjs). */
export interface PlayState {
  id?: string;
  state: "idle" | "writing" | "loading" | "spawning" | "warming" | "playing" | "paused" | "ended" | "stopped" | "failed";
  text: string;
  scene?: string;
  length?: number;
  /** When the scene started, on this PC's clock, in milliseconds. */
  startedAt?: number;
  late?: { t: number; track: string; jump: string; ms: number; ok: boolean; error?: string }[];
  notes?: string[];
  error?: string;
  version?: string;
}

/** The set a scene plays on, as the player is given it: the set's file, where the scene's origin is, and which object each track directs. */
export interface PlayStage {
  origin: [number, number, number];
  scene: unknown;
  from: Record<string, string>;
}

export interface PlayRequest {
  id: string;
  /** The scene's file, so the Director shows the scene that plays. The sheet is what plays: it may be newer than the file. */
  file?: string;
  sheet: CueSheet;
  stage?: PlayStage;
  /** D6b: where each of the sheet's sound files is on this PC, by the name the sheet has it under. */
  sounds?: Record<string, string>;
  /** Lines (LN4): the scene's packed lines on this PC, or why they are left out. */
  lines?: PlayLines;
  /** Made animations (MA3): the scene's packed made clips on this PC and what they are known by. The sheet names each clip's path already. */
  clips?: { archive: string; key: string };
}

/**
 * Where a scene's sound files are on this PC: each of the sheet's files, looked for from the
 * scene's own folder. `missing` are the ones that are not there.
 */
export function soundsFor(sceneFile: string, sheet: CueSheet): { sounds: Record<string, string>; missing: string[] } {
  const sounds: Record<string, string> = {};
  const missing: string[] = [];
  for (const s of sheet.sounds ?? []) {
    if (!s.file || s.file in sounds || missing.includes(s.file)) continue;
    // A file is the scene's own: a name that climbs out of the scene's folder is not played.
    const full = soundPath(sceneFile, s.file);
    if (full) sounds[s.file] = full;
    else missing.push(s.file);
  }
  return { sounds, missing };
}

const readJson = (file: string): unknown => {
  try {
    return JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    return undefined;
  }
};

/**
 * The running player's version, when it said it was alive in the last `within` milliseconds. It says
 * so every 2 s. REDnode ends a package without telling it (#48), so silence is the only sign it stopped.
 */
export function alive(dir = playDir(), now = Date.now(), within = 5000): string | undefined {
  const a = readJson(path.join(dir, "alive.json")) as { version?: string; at?: number } | undefined;
  return a && typeof a.at === "number" && now - a.at < within && now - a.at > -within ? String(a.version ?? "0") : undefined;
}

/** What the player last said. */
export function readState(dir = playDir()): PlayState | undefined {
  const s = readJson(path.join(dir, "state.json")) as PlayState | undefined;
  return s && typeof s.state === "string" ? s : undefined;
}

// ---- the game app through REDnode's editor channel -----------------------------------------------

/**
 * Whether the game app can be called, and if not, why:
 * `noRednode` REDnode is not running; `oldRednode` it is older than the channel's service call;
 * `noGame` the game is not linked to it yet; `noApp` the game app is not running there;
 * `olderApp` it is older than this extension needs; `denied` the player said no in the game;
 * `failed` anything else, in `text`.
 */
export type Ready =
  | { ok: true; version: string }
  | { ok: false; why: "noRednode" | "oldRednode" | "noGame" | "noApp" | "olderApp" | "denied" | "noAnswer" | "failed"; text?: string; running?: string };

/**
 * Asks REDnode, then the game app. The first call from EDGEdirector to the app waits for the
 * player's Allow in the game, so this can take as long as the player does.
 */
export async function ready(need: string = DirectorVersion, options: ChannelOptions = {}): Promise<Ready> {
  try {
    const r = await info(options);
    if (older(r.version, RednodeNeeded)) return { ok: false, why: "oldRednode", running: r.version };
    if (!r.connected) return { ok: false, why: "noGame" };
    const h = await call<{ version?: string }>(PlayerId, "hello", [], options);
    const version = String(h?.version ?? "0");
    return older(version, need) ? { ok: false, why: "olderApp", running: version } : { ok: true, version };
  } catch (e) {
    if (!(e instanceof ChannelError)) throw e;
    // A game app from before 0.8.0 has a service with no `hello`: REDnode says the function is not there.
    if (e.reason === "failed" && e.status === 422 && !/not started/i.test(e.message)) return { ok: false, why: "olderApp" };
    return { ok: false, why: e.reason, text: e.message };
  }
}

/** A new play's id: the game app's state carries it, so a play is told from the one before. */
export const playId = () => crypto.randomBytes(8).toString("hex");

/** Hands the game app a scene to play. Answers the play's first state. Throws a `ChannelError`. */
export const sendPlay = (request: PlayRequest, options: ChannelOptions = {}) => call<PlayState>(PlayerId, "play", [request], options);

/** Stops the play in the game. Answers the state it ended in. */
export const sendStop = (options: ChannelOptions = {}) => call<PlayState>(PlayerId, "stop", [], { timeout: 20000, ...options });

/** What the play is doing now. */
export const askState = (options: ChannelOptions = {}) => call<PlayState>(PlayerId, "state", [], { timeout: 5000, ...options });

/**
 * Tells the Director where sets are looked for: the Library's root and the open project's folder.
 * It reads them when it opens a scene by itself, with VS Code closed or open.
 */
export function writeRoots(roots: { library?: string; project?: string }, dir = playDir()): void {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = path.join(dir, `roots.${process.pid}.tmp`);
    fs.writeFileSync(tmp, JSON.stringify(roots));
    fs.renameSync(tmp, path.join(dir, "roots.json"));
  } catch {
    // The Director then looks in the Library alone.
  }
}

/**
 * Tells the Director which scenes VS Code has open with changes that are not saved (`editor.json`):
 * it plays those and does not change them, so neither tool overwrites the other. Written at each
 * change, and every few seconds while there are any, since a list that is old counts as empty.
 */
export function writeUnsaved(files: string[], dir = playDir(), now = Date.now()): void {
  try {
    fs.mkdirSync(dir, { recursive: true });
    const tmp = path.join(dir, `editor.${process.pid}.tmp`);
    fs.writeFileSync(tmp, JSON.stringify({ at: now, dirty: files }));
    fs.renameSync(tmp, path.join(dir, "editor.json"));
  } catch {
    // The Director then takes the scenes as saved.
  }
}

/** The stage for a scene on a set: `setText` is the set's file as EDGEbuilder saved it. Undefined for a scene with no set. */
export function stageFor(doc: SceneDoc, setText: string): PlayStage | undefined {
  const link = setOf(doc);
  if (!link) return undefined;
  const from: Record<string, string> = {};
  for (const t of doc.tracks) {
    const id = fromOf(t);
    if (id) from[t.id] = id;
  }
  return { origin: link.origin, scene: JSON.parse(setText), from };
}

// ---- the player in the game's folder ---------------------------------------------------------

/** REDnode's apps folder in a game folder. */
export const appsDir = (gamePath: string) => path.join(gamePath, "red4ext", "plugins", "REDnode", "apps");

/** The version of the player in a folder (its manifest's), or undefined when there is none. */
export function playerVersion(folder: string): string | undefined {
  const m = readJson(path.join(folder, "rednode-app.json")) as { id?: string; version?: string } | undefined;
  return m?.id === PlayerId && typeof m.version === "string" ? m.version : undefined;
}

/** Whether version `a` is older than `b`: numbers compared part by part. */
export function older(a: string, b: string): boolean {
  const pa = a.split(".").map((n) => parseInt(n, 10) || 0);
  const pb = b.split(".").map((n) => parseInt(n, 10) || 0);
  for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
    if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) < (pb[i] ?? 0);
  }
  return false;
}

/**
 * How the Director in the game's folder stands to the version EDGEdirector needs (`need`):
 * `noRednode` (REDnode is not in the game), `none`, `older`, or `ready` (the same or newer).
 */
export function installState(need: string, gamePath: string): "noRednode" | "none" | "older" | "ready" {
  if (!fs.existsSync(path.join(gamePath, "red4ext", "plugins", "REDnode"))) return "noRednode";
  const there = playerVersion(path.join(appsDir(gamePath), PlayerId));
  if (!there) return "none";
  return older(there, need) ? "older" : "ready";
}

/**
 * A developer's way in: copies a built Director (`source`, this repo's dist/director) into the game's
 * REDnode apps folder, over the one there. A player installs the release's zip instead. Answers the folder.
 */
export function install(source: string, gamePath: string): string {
  if (!playerVersion(source)) throw new Error(`No built game app is in ${source}: run npm run build in EDGEdirector's repo first`);
  const to = path.join(appsDir(gamePath), PlayerId);
  fs.mkdirSync(to, { recursive: true });
  // The Director is a handful of files in one folder: its own are replaced, nothing else is touched.
  for (const name of fs.readdirSync(source)) {
    if (fs.statSync(path.join(source, name)).isFile()) fs.copyFileSync(path.join(source, name), path.join(to, name));
  }
  // Lines: the app's own lines archive and its ArchiveXL file, where the game reads mods from, when
  // they are beside the built app (`<source>/../../director/lines` in this repo). An archive that is
  // there already is left: it may be a scene's own, which holds the same phase.
  const lines = path.resolve(source, "..", "..", "director", "lines");
  const mods = path.join(gamePath, "archive", "pc", "mod");
  for (const name of ["edgedirector_lines.archive", "edgedirector_lines.archive.xl"]) {
    const from = path.join(lines, name);
    if (!fs.existsSync(from) || fs.existsSync(path.join(mods, name))) continue;
    fs.mkdirSync(mods, { recursive: true });
    fs.copyFileSync(from, path.join(mods, name));
  }
  return to;
}

/** A play's state as one line for the editor, and whether it is bad news. */
export function lineOf(s: PlayState): { text: string; bad: boolean } {
  if (s.state === "failed") return { text: `Not played: ${s.text}`, bad: true };
  // The play's own notes: what the game app left out or could not do. A line that only tells of
  // something (the scene speaks lines) is not bad news; one that leaves a thing out is.
  const notes = s.notes ?? [];
  const lost = notes.filter((n) => /left out|was not|were not|did not|could not/i.test(n));
  // One thing left out is said itself; more are counted, and listed in the output and the app's window.
  const more = notes.length === 1 && lost.length === 1 ? `. ${notes[0]}` : notes.length ? `; ${notes.length} ${notes.length === 1 ? "note" : "notes"} from the game${lost.length ? `, ${lost.length} of something left out` : ""}: see EDGEdirector's output, or the game app's window` : "";
  if (s.state === "playing") {
    const missed = (s.late ?? []).filter((c) => !c.ok).length;
    // The game app says when it waits for a line to end before it stops.
    const doing = /^Waiting/.test(s.text) ? `${s.text} in the game` : "Playing in the game";
    return { text: `${missed ? `${doing}; ${missed} jump${missed === 1 ? "" : "s"} did not land` : doing}${more}`, bad: missed > 0 || lost.length > 0 };
  }
  return { text: s.state === "ended" ? `${s.text}${more}` : s.text, bad: s.state === "ended" && lost.length > 0 };
}
