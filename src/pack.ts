// Packing scenes into a mod (docs/pack.md): the pack's own document (`<name>.edgemod`), the names
// a packed mod's files go by, a scene as the packed mod carries it, and the mod's manifest and
// README. Pure: no files, no VS Code, nothing read from the game. src/packFiles.ts writes the files.
import { cuesOf, type CueSheet, type GameNote, type MadeClips } from "./cues";
import type { SceneDoc } from "./doc";
import { HoldMs, LeadMs, spokenLines, type SpeakingScene } from "./lineScenes";

export const PackExtension = ".edgemod";

/** How a scene of a packed mod starts. Every scene is also in the mod's window, with Play and Stop. */
export type Start =
  | { kind: "window" }
  /** By itself when V comes within `radius` metres of the scene's place; again after V has gone twice that far. */
  | { kind: "near"; radius: number };

export interface PackScene {
  /** The scene's file on this PC. */
  file: string;
  /** Its id on the Desk, when it is there: it is found by this first, so a rename does not lose it. */
  desk?: string;
  start: Start;
}

/** A pack: the mod's facts, its scenes, and how each starts. */
export interface Pack {
  edgemod: 1;
  /** The mod's name, as the player reads it. */
  name: string;
  /** The mod's id: its folder in the game, and the start of every name it brings. */
  id: string;
  version: string;
  author?: string;
  scenes: PackScene[];
}

/** Thrown for a pack that cannot be read or made: the message is fit to show. */
export class PackError extends Error {}

export const NearRadius = 8;
const IdRule = /^[a-z][a-z0-9_]{1,31}$/;
const VersionRule = /^\d+\.\d+\.\d+$/;

/** A mod id made from a name: a to z, 0 to 9 and _, starting with a letter, 32 at most. */
export function modIdOf(name: string): string {
  const id = name
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32)
    .replace(/_+$/, "");
  const lettered = /^[a-z]/.test(id) ? id : `mod_${id}`.slice(0, 32).replace(/_+$/, "");
  return lettered.length >= 2 ? lettered : "my_scenes";
}

/** Why a pack's facts cannot be used, or undefined. */
export function packFault(pack: Pack): string | undefined {
  if (!pack.name.trim()) return "The mod needs a name";
  if (!IdRule.test(pack.id)) return "The mod's id is 2 to 32 of a to z, 0 to 9 and _, starting with a letter";
  if (/^edgedirector/.test(pack.id)) return 'The mod\'s id may not start with "edgedirector": that is EDGEdirector\'s own app in the game';
  if (!VersionRule.test(pack.version)) return "The mod's version is three numbers, such as 1.0.0";
  if (!pack.scenes.length) return "The mod has no scene yet";
  for (const s of pack.scenes) if (s.start.kind === "near" && !(s.start.radius >= 1 && s.start.radius <= 200)) return "A scene starts when V is within 1 to 200 metres";
  return undefined;
}

export function newPack(name: string): Pack {
  return { edgemod: 1, name: name.trim(), id: modIdOf(name), version: "1.0.0", scenes: [] };
}

export function parsePack(text: string): Pack {
  let p: Pack;
  try {
    p = JSON.parse(text) as Pack;
  } catch (e) {
    throw new PackError(`The pack cannot be read: ${(e as Error).message}`);
  }
  if (!p || typeof p !== "object" || p.edgemod !== 1) throw new PackError("This is not a pack this version reads (edgemod: 1)");
  if (typeof p.name !== "string" || typeof p.id !== "string" || typeof p.version !== "string" || !Array.isArray(p.scenes)) throw new PackError("The pack's name, id, version or scenes are missing");
  const scenes = p.scenes.map((s, i): PackScene => {
    if (!s || typeof s.file !== "string" || !s.file) throw new PackError(`The pack's scene ${i + 1} names no file`);
    const start: Start = s.start?.kind === "near" ? { kind: "near", radius: Number(s.start.radius) || NearRadius } : { kind: "window" };
    return { file: s.file, ...(typeof s.desk === "string" && s.desk ? { desk: s.desk } : {}), start };
  });
  return { edgemod: 1, name: p.name, id: p.id, version: p.version, ...(typeof p.author === "string" && p.author.trim() ? { author: p.author.trim() } : {}), scenes };
}

export const formatPack = (pack: Pack): string => JSON.stringify(pack, null, 2) + "\n";

// ---- the names of a packed mod ------------------------------------------------------------------

const three = (n: number) => String(n).padStart(3, "0");
const slug = (text: string, max = 40) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, max) || "x";

/**
 * Every name a packed mod brings into the game starts with the mod's id, so two packed mods, and
 * the modder's own game app, sit side by side (docs/pack.md, "Names that cannot meet").
 */
export function packNames(id: string) {
  return {
    /** The package's folder in the zip. */
    app: `red4ext/plugins/REDnode/apps/${id}`,
    /** The archives, without their ending, and their folder in the zip. */
    archives: "archive/pc/mod",
    clipsArchive: `${id}_clips`,
    linesArchive: `${id}_lines`,
    /** A made clip's path in the game, by the clip's own id. */
    clip: (madeId: string) => `mod\\${id}\\clips\\${slug(madeId, 60)}.anims`,
    /** A spoken line's scene, its fact, and the phase that holds them all; `n` counts from 1 through the whole mod. */
    lineScene: (n: number) => `mod\\${id}\\lines\\line_${three(n)}.scene`,
    lineFact: (n: number) => `${id}_line_${three(n)}`,
    phase: `mod\\${id}\\lines\\lines.questphase`,
    /** The tag a speaking actor is spawned with. */
    tag: (sceneKey: string, track: string) => `${id}_${sceneKey}_${track.replace(/[^A-Za-z0-9_]/g, "_")}`,
  };
}

/** A scene's key in a mod: its name as a file name, made different from the ones taken. */
export function sceneKey(name: string, taken: Iterable<string>): string {
  const used = new Set(taken);
  const base = slug(name, 32);
  let key = base;
  for (let n = 2; used.has(key); n++) key = `${base}_${n}`;
  return key;
}

// ---- a scene as the mod carries it --------------------------------------------------------------

/** What `scenes/<key>.json` in a packed mod holds: everything the runtime needs to play one scene. */
export interface PackedScene {
  edgedirectorScene: 1;
  key: string;
  name: string;
  start: Start;
  sheet: CueSheet;
  /** The set the scene plays on: its origin, the EDGEbuilder scene, and which object each track directs. */
  stage?: { origin: unknown; scene: unknown; from: Record<string, string> };
  /** Each sound file the sheet names, by its path in the package, with `/`. */
  sounds: Record<string, string>;
  /** What the game will not match, for the mod's window. */
  notes: string[];
}

export interface PackedParts {
  sheet: CueSheet;
  notes: GameNote[];
  /** The lines' scenes for EDGEquest's writer, at the mod's own paths, and each one's slot in the mod's phase. */
  scenes: SpeakingScene[];
  slots: { scene: string; fact: string }[];
  /** The made clips the sheet plays, each with its path in the game as the modder has it and as the mod carries it. */
  clips: { id: string; from: string; to: string }[];
  /** The sound files the sheet names. */
  sounds: string[];
  /** Why the scene's start cannot be used, or undefined. */
  startFault?: string;
}

/**
 * A scene's cue sheet under a packed mod's names. `firstLine` is the number of the mod's lines
 * before this scene's: each line of the mod has a scene and a fact of its own, with no limit.
 */
export function packScene(doc: SceneDoc, made: MadeClips | undefined, opts: { id: string; key: string; firstLine: number; start: Start }): PackedParts {
  const names = packNames(opts.id);
  const { sheet: own, notes } = cuesOf(doc, made, Number.MAX_SAFE_INTEGER);
  const sheet: CueSheet = JSON.parse(JSON.stringify(own));
  // Made clips: each at the mod's own path.
  const bySet = new Map<string, string>();
  for (const [id, m] of Object.entries(made ?? {})) bySet.set(m.set.toLowerCase(), id);
  const clips = new Map<string, { id: string; from: string; to: string }>();
  for (const member of [...sheet.cast, ...(sheet.player ? [sheet.player] : [])]) {
    for (const c of member.clips) {
      const id = bySet.get(c.set.toLowerCase());
      if (!id) continue;
      const to = names.clip(id);
      clips.set(id, { id, from: c.set, to });
      c.set = to;
    }
  }
  // Lines: each in a scene and under a fact of the mod's own; the speakers' tags too.
  const spoken = spokenLines(doc, Number.MAX_SAFE_INTEGER).lines;
  const scenes: SpeakingScene[] = [];
  const slots: { scene: string; fact: string }[] = [];
  for (const cue of sheet.lines ?? []) {
    const line = spoken.find((l) => l.slot === cue.slot);
    if (!line) continue;
    const n = opts.firstLine + scenes.length + 1;
    cue.fact = names.lineFact(n);
    const path = names.lineScene(n);
    scenes.push({
      path,
      actors: [{ name: "speaker", tag: names.tag(opts.key, line.track), from: { scene: line.line.scene!, voiceTag: line.line.voiceTag! }, record: line.record, voiceTag: line.line.voiceTag!, lipsync: line.line.set }],
      lines: [{ speaker: "speaker", stringId: line.line.id, at: LeadMs, ms: Math.round(line.line.seconds * 1000), ...(line.line.text ? { text: line.line.text } : {}) }],
      holdMs: HoldMs,
    });
    slots.push({ scene: path, fact: cue.fact });
  }
  for (const member of sheet.cast) if (member.tag) member.tag = names.tag(opts.key, member.track);
  const sounds = [...new Set((sheet.sounds ?? []).map((s) => s.file).filter((f): f is string => !!f))];
  const placed = sheet.anchor?.mode === "world" || sheet.anchor?.mode === "set";
  const startFault = opts.start.kind === "near" && !placed ? "A scene in front of V has no place to come near: it starts from the mod's window. Give the scene a place, a set or a pin first" : undefined;
  return { sheet, notes, scenes, slots, clips: [...clips.values()], sounds, ...(startFault ? { startFault } : {}) };
}

// ---- the manifest and the README ----------------------------------------------------------------

/** What a packed mod needs on the player's PC. */
export interface Needs {
  lines: boolean;
  clips: boolean;
  shots: boolean;
  /** The body V's clips are made for, when a scene directs V. */
  body?: "wa" | "ma";
}

/** The REDnode a packed mod asks for: the one whose calls the runtime uses (V held while acting, #70). */
export const PackRednode = ">=0.98.0";

/** The mod's `rednode-app.json`. */
export function manifestOf(pack: Pack, needs: Needs, runtime: string): Record<string, unknown> {
  const scenes = pack.scenes.length;
  return {
    id: pack.id,
    name: pack.name,
    version: pack.version,
    ...(pack.author ? { author: pack.author } : {}),
    description: `${scenes} ${scenes === 1 ? "scene" : "scenes"} directed with EDGEdirector: characters placed in the world who act, speak and are filmed, played by this mod itself. Open its window to play a scene; a scene with a place may start by itself when you come near. Made with EDGEdirector ${runtime}.`,
    entry: "index.html",
    main: "mod.mjs",
    service: "service.mjs",
    kind: "window",
    width: 420,
    height: 360,
    resizable: true,
    minWidth: 320,
    minHeight: 220,
    anchor: "right",
    x: -16,
    y: 0,
    hideWith: ["menu"],
    open: false,
    // The actors' workspots are written on the player's PC by REDnode, through REDbridge, and swapped in.
    permissions: ["bridge", "archives"],
    requires: { rednode: PackRednode, codeware: ">=1.14", redbridge: ">=0.12.0", ...(needs.lines ? { archivexl: ">=1.16" } : {}) },
  };
}

/** The mod's README.txt, for the player. */
export function readmeOf(pack: Pack, scenes: { name: string; start: Start }[], needs: Needs, runtime: string): string {
  const lines = [
    `${pack.name} ${pack.version}${pack.author ? `, by ${pack.author}` : ""}`,
    "",
    "A mod for Cyberpunk 2077 (PC) made with EDGEdirector: scenes in which characters are placed in the",
    "world, act, and may speak and be filmed.",
    "",
    "NEEDS",
    "- REDnode (0.98.0 or later) with REDbridge and Codeware.",
    ...(needs.lines ? ["- ArchiveXL, for the spoken lines. Load a save once after installing, before a line is said.", "- The lines are spoken in English."] : []),
    ...(needs.body ? [`- One scene directs V: it plays on a V with the ${needs.body === "wa" ? "feminine" : "masculine"} body. With the other V, V's part is left out.`] : []),
    "",
    "INSTALL",
    "Install the zip with your mod manager (EDGEdeck, Vortex) or extract it into the game's folder.",
    `Start the game, open REDnode's Mod Manager and switch "${pack.name}" on. It asks for REDbridge and`,
    "for swapping files into the game: both are for the characters' animations.",
    "",
    "PLAY",
    `Open the mod's window from REDnode's launcher. It lists the ${scenes.length === 1 ? "scene" : "scenes"}; Play starts one, Stop ends it.`,
    ...scenes.map((s) => `- ${s.name}: ${s.start.kind === "near" ? `starts by itself when you come within ${s.start.radius} m of its place; it can also be played from the window.` : "played from the window, where you stand."}`),
    "While a scene plays, do not save the game during a spoken line.",
    ...(needs.shots ? ["A scene may take the camera for a shot; Stop gives the view back at once."] : []),
    "",
    "REMOVE",
    "Switch the mod off in the Mod Manager, then remove it with your mod manager. It changes no save.",
    "",
    `Made with EDGEdirector ${runtime}: https://edgemodders.ai/wiki/edgedirector/`,
    "",
  ];
  return lines.join("\r\n");
}
