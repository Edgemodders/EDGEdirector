// Made animations in the game (MA2): a scene carries its own copy of the game files of the made
// clips it uses, packed, in `clips` beside the scene's file:
//   clips/archive/<mod>/anims/<name>/<name>.anims   each clip's game file, at its path in the game
//   clips/packed/edgedirector_clips.archive         the same, packed, for the game app to swap in:
//                                                   it replaces the archive of that name in the game whole
//   clips/clips.json                                which clips, by id, and what the copies are known by
// The game app reads clips.json for each clip's path, so it plays with VS Code closed and with no
// project open. The packer (REDbridge's project.pack) is handed in: no VS Code here.
// docs/made-animations-in-the-game.md.
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as path from "node:path";
import type { MadeClips } from "./cues";
import { playOf, unfit, type SceneDoc } from "./doc";
import { flat } from "./pose";

/** The folder a scene's made clips are kept in, beside the scene's file. */
export const ClipsFolder = "clips";
/** The packed archive's name, without its ending. */
export const ClipsArchive = "edgedirector_clips";

export type Packer = (dir: string, outDir: string, modName: string) => Promise<{ archive: string }>;

/** A made animation as the writer needs it: where its game file is on this PC, and what the game calls it. */
export interface MadeSource {
  id: string;
  /** The animation's name inside its set. */
  name: string;
  /** The set's path in the game. */
  set: string;
  /** The set's file on this PC; empty when it has none. */
  anims: string;
  loopClip?: string;
}

/** What `clips.json` keeps. */
export interface ClipsState {
  edgedirectorClips: 1;
  /** What the copies are known by: each clip's id, path and the contents of its file. */
  key: string;
  /** The clips whose game files are in the archive, by id. */
  clips: MadeClips;
  /** The packed archive, named from the `clips` folder; absent when no clip has a game file. */
  archive?: string;
  /** When, as an ISO time. */
  at: string;
}

/**
 * The folder a scene's made clips are kept in: `clips` beside the scene's file. A scene on the Desk
 * is alone in its folder, and a rename there keeps the folder. Where another scene's file sits in
 * the same folder (scenes kept loose in a project), each has its own, `<scene's file name>.clips`,
 * so the two do not write over each other.
 */
export function clipsDir(sceneFile: string): string {
  const dir = path.dirname(sceneFile);
  const mine = path.basename(sceneFile).toLowerCase();
  let shared = false;
  try {
    shared = fs.readdirSync(dir).some((f) => /\.edgedir$/i.test(f) && f.toLowerCase() !== mine);
  } catch {
    // A folder that cannot be listed has one scene, as far as this can tell.
  }
  return path.join(dir, shared ? `${path.basename(sceneFile, path.extname(sceneFile))}.${ClipsFolder}` : ClipsFolder);
}

/** The ids of the made animations a scene's actors play: clips on actor tracks that are not muted, blocks opened out. */
export function madeIds(doc: SceneDoc): string[] {
  const ids = new Set<string>();
  for (const lane of doc.tracks) {
    if (lane.kind !== "actor" || lane.mute) continue;
    const track = flat(lane);
    for (const c of track.clips) {
      const anim = playOf(c)?.anim;
      if (anim && !anim.set && anim.id && !unfit(track, c)) ids.add(anim.id);
    }
  }
  return [...ids].sort();
}

/**
 * The made animations of a scene that have a game file at hand, as the cue sheet takes them: what
 * the editor's notes go by, before anything is written.
 */
export function madeAtHand(doc: SceneDoc, find: (id: string) => MadeSource | undefined): MadeClips {
  const out: MadeClips = {};
  for (const id of madeIds(doc)) {
    const m = find(id);
    if (m?.anims && m.set) out[id] = { set: m.set, anim: m.name, ...(m.loopClip ? { loopClip: m.loopClip } : {}) };
  }
  return out;
}

/** What was last written for a scene, or undefined when nothing was or the file does not read. */
export function clipsState(sceneFile: string): ClipsState | undefined {
  try {
    const s = JSON.parse(fs.readFileSync(path.join(clipsDir(sceneFile), "clips.json"), "utf8")) as ClipsState;
    return s && s.edgedirectorClips === 1 && typeof s.key === "string" && s.clips && typeof s.clips === "object" ? s : undefined;
  } catch {
    return undefined;
  }
}

/** The packed archive of a scene's made clips on this PC, when it is there. */
export function clipsArchive(sceneFile: string): string | undefined {
  const s = clipsState(sceneFile);
  const file = s?.archive ? path.join(clipsDir(sceneFile), s.archive) : undefined;
  return file && fs.existsSync(file) ? file : undefined;
}

/** What a play is given of a scene's made clips: the packed archive on this PC, what it is known by, and the clips in it. */
export interface PlayClips {
  archive: string;
  key: string;
  made: MadeClips;
}

/**
 * A scene's made clips for a play: its packed archive and the clips in it. Undefined when the scene
 * uses no made clip, or none of them has been written; the cue sheet then leaves each out and says so.
 */
export function clipsFor(sceneFile: string, doc: SceneDoc): PlayClips | undefined {
  if (!madeIds(doc).length) return undefined;
  const s = clipsState(sceneFile);
  const archive = clipsArchive(sceneFile);
  return s && archive ? { archive, key: s.key, made: s.clips } : undefined;
}

const sha = (file: string) => crypto.createHash("sha1").update(fs.readFileSync(file)).digest("hex");
const samePath = (a: string, b: string) => a.toLowerCase() === b.toLowerCase();
/** A set's path is taken as a path inside the archive's folder only when it is a plain relative one. */
const plain = (set: string) => /\.anims$/i.test(set) && !/^[\\/]|\.\.|:/.test(set);

export interface WrittenClips {
  /** `same`: what is on disk is current, nothing was done. `none`: the scene has no made clip with a game file. */
  state: "written" | "same" | "none" | "refused";
  /** How many clips are in the archive. */
  clips: number;
  /** How many of them could not be found now and are kept from the scene's own copy. */
  kept: number;
  archive?: string;
  /** The made clips left out, each with the reason. */
  left: { id: string; why: string }[];
  errors: string[];
}

/**
 * Brings a scene's `clips` folder up to its document: the game file of each made clip it uses,
 * copied to its path in the game, and the folder packed. `find` gives a made animation by its id
 * (the open project's before the Library's). A clip with no game file is left out and named.
 * Nothing is changed when two clips would have one path: what was there stays.
 */
export async function writeClips(sceneFile: string, doc: SceneDoc, find: (id: string) => MadeSource | undefined, pack: Packer): Promise<WrittenClips> {
  const ids = madeIds(doc);
  const dir = clipsDir(sceneFile);
  const save = (s: Omit<ClipsState, "edgedirectorClips" | "at">) => fs.writeFileSync(path.join(dir, "clips.json"), JSON.stringify({ edgedirectorClips: 1, ...s, at: new Date().toISOString() } satisfies ClipsState, null, 2) + "\n");
  const clear = () => {
    fs.rmSync(path.join(dir, "archive"), { recursive: true, force: true });
    fs.rmSync(path.join(dir, "packed"), { recursive: true, force: true });
  };
  const left: WrittenClips["left"] = [];
  const take: MadeSource[] = [];
  const old = clipsState(sceneFile);
  // A clip that cannot be found now (its project is closed, and it is not in the Library) keeps the
  // copy the scene already has: that is what the copy is for.
  const keptCopy = (id: string): MadeSource | undefined => {
    const was = old?.clips[id];
    if (!was || !plain(was.set)) return undefined;
    const file = path.join(dir, "archive", ...was.set.split(/[\\/]/));
    return fs.existsSync(file) ? { id, name: was.anim, set: was.set, anims: file, ...(was.loopClip ? { loopClip: was.loopClip } : {}) } : undefined;
  };
  let kept = 0;
  for (const id of ids) {
    const m = find(id);
    const usable = !!m && !!m.anims && !!m.set && plain(m.set);
    const copy = usable ? undefined : keptCopy(id);
    if (usable) take.push(m!);
    else if (copy) {
      take.push(copy);
      kept++;
    } else if (!m) left.push({ id, why: "it is not in the open REDcode project or the Library" });
    else left.push({ id, why: `"${m.name}" has no game file: make it again in REDcode` });
  }
  if (!take.length) {
    if (fs.existsSync(dir)) {
      clear();
      save({ key: "", clips: {} });
    }
    return { state: "none", clips: 0, kept: 0, left, errors: [] };
  }
  // Two clips at one path would be one file in the game: refused, with both named.
  for (const a of take) {
    const b = take.find((x) => x !== a && samePath(x.set, a.set));
    if (b) return { state: "refused", clips: 0, kept: 0, left, errors: [`"${a.name}" and "${b.name}" are two made animations with one game path (${a.set}). Rename one of them in REDcode`] };
  }
  const key = crypto
    .createHash("sha1")
    .update(JSON.stringify(take.map((m) => [m.id, m.set, m.name, m.loopClip ?? "", sha(m.anims)])))
    .digest("hex");
  const clips: MadeClips = Object.fromEntries(take.map((m) => [m.id, { set: m.set, anim: m.name, ...(m.loopClip ? { loopClip: m.loopClip } : {}) }]));
  if (old?.key === key && clipsArchive(sceneFile)) return { state: "same", clips: take.length, kept, archive: clipsArchive(sceneFile), left, errors: [] };
  // Copied and packed beside what is there, and put in its place only when the pack is made: a
  // packer that fails (no REDbridge, no game folder) leaves the scene's working copy as it was.
  const fresh = path.join(dir, "archive.new");
  const freshPacked = path.join(dir, "packed.new");
  const drop = () => {
    fs.rmSync(fresh, { recursive: true, force: true });
    fs.rmSync(freshPacked, { recursive: true, force: true });
  };
  drop();
  let name: string;
  try {
    for (const m of take) {
      const to = path.join(fresh, ...m.set.split(/[\\/]/));
      fs.mkdirSync(path.dirname(to), { recursive: true });
      fs.copyFileSync(m.anims, to);
    }
    fs.mkdirSync(freshPacked, { recursive: true });
    name = path.basename((await pack(fresh, freshPacked, ClipsArchive)).archive);
    if (!fs.existsSync(path.join(freshPacked, name))) throw new Error("The packer answered with no archive");
  } catch (e) {
    drop();
    throw e;
  }
  clear();
  fs.renameSync(fresh, path.join(dir, "archive"));
  fs.renameSync(freshPacked, path.join(dir, "packed"));
  save({ key, clips, archive: `packed/${name}` });
  return { state: "written", clips: take.length, kept, archive: path.join(dir, "packed", name), left, errors: [] };
}
