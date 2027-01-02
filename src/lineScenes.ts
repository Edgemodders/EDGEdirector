// Lines (LN3): each line of a scene as a small game scene of its own, in a slot. A slot is one scene
// file and one fact of a fixed phase that ships with the game app: setting the fact plays the scene,
// and the phase sets `<fact>_done` when it ends (docs/lines.md; REDnode's scenes.play). A scene's
// lines take the slots in time order. This file names the slots, lists a scene's spoken lines, and
// makes the request EDGEquest's writer takes (its docs/api.md, writeSpeakingFiles). Pure: no files,
// no VS Code, nothing read from the game.
import { clipEnd, type Clip, type SceneDoc } from "./doc";
import { lineLabel, lineOf, speakerOf, type Line } from "./line";

/** How many lines a scene can speak in the game: the slots of the phase the game app ships. */
export const Slots = 32;
/** A line starts this long after its scene is started, in ms: EDGEquest's own first-line time, the only one played in the game so far. */
export const LeadMs = 1000;
/** A line's scene lasts this long after the line, in ms: the only length played in the game so far (REDnode's S1). */
export const HoldMs = 3000;
/** An unused slot's scene lasts this long, in ms. Nobody starts it. */
export const IdleMs = 500;

const two = (n: number) => String(n).padStart(2, "0");
/** A slot's scene, by its game path. */
export const slotScene = (slot: number) => `mod\\edgedirector\\lines\\slot_${two(slot)}.scene`;
/** The fact that starts a slot's scene; the phase sets `<fact>_done` when the scene ends. */
export const slotFact = (slot: number) => `edgedirector_line_${two(slot)}`;
/** The phase that holds every slot. */
export const SlotsPhase = "mod\\edgedirector\\lines\\slots.questphase";
/** The entity tag a speaking actor is spawned with, so their lines' scenes find them. */
export const actorTag = (trackId: string) => `edgedirector_${trackId.replace(/[^A-Za-z0-9_]/g, "_")}`;
/** The speaker's name inside every line's scene: each scene has one actor. */
const Speaker = "speaker";

/** One line the game can be asked to speak. */
export interface Spoken {
  /** 1 to `Slots`. */
  slot: number;
  /** The line's clip and its lane. */
  clip: string;
  lane: string;
  /** The speaker's actor track. */
  track: string;
  record: string;
  /** When the line starts on the timeline, in seconds. */
  t: number;
  line: Line;
}

/** Why a line is not among a scene's spoken lines. */
export interface Unspoken {
  lane: string;
  clip: string;
  text: string;
}

/**
 * A scene's lines that can be written as game scenes, in time order, each in its slot, and the ones
 * that cannot with why. A line needs a speaker with a character, the game scene it comes from and
 * its voice (both kept when it is picked), and a slot. `max` is how many lines a scene may speak:
 * the slots of the game app's phase, or any number in a packed mod, whose lines have scenes of their own.
 */
export function spokenLines(doc: SceneDoc, max = Slots): { lines: Spoken[]; left: Unspoken[] } {
  const found: (Omit<Spoken, "slot"> & { c: Clip })[] = [];
  const left: Unspoken[] = [];
  for (const lane of doc.tracks) {
    if (lane.kind !== "line" || lane.mute) continue;
    const speaker = speakerOf(doc, lane);
    for (const c of lane.clips) {
      const line = lineOf(c);
      // No speaker: said by lineNotes already.
      if (!line || !speaker?.actor?.record || speaker.mute) continue;
      const said = lineLabel(c) ?? "the line";
      if (!line.scene || !line.voiceTag) {
        left.push({ lane: lane.id, clip: c.id, text: `Left out of the game: "${said}" was picked by an older EDGEdirector, which did not keep its game scene and its voice. Delete it and add the line again.` });
        continue;
      }
      found.push({ clip: c.id, lane: lane.id, track: speaker.id, record: speaker.actor.record, t: c.start, line, c });
    }
  }
  found.sort((a, b) => a.t - b.t || clipEnd(a.c) - clipEnd(b.c));
  const lines: Spoken[] = [];
  found.forEach(({ c, ...l }, i) => {
    if (i < max) lines.push({ ...l, slot: i + 1 });
    else left.push({ lane: l.lane, clip: l.clip, text: `Left out of the game: a scene speaks ${max} lines at most, and "${lineLabel(c) ?? "this line"}" is line ${i + 1}.` });
  });
  return { lines, left };
}

/** One scene of the request to EDGEquest's writer. */
export interface SpeakingScene {
  path: string;
  actors: { name: string; tag: string; from: { scene: string; voiceTag: string }; record: string; voiceTag: string; lipsync: string }[];
  lines: { speaker: string; stringId: string; at: number; ms: number; text?: string }[];
  holdMs: number;
}

/** The scenes EDGEquest's writer is asked for: one for each spoken line, in its slot. */
export function speakingScenes(lines: Spoken[]): SpeakingScene[] {
  return lines.map((l) => ({
    path: slotScene(l.slot),
    actors: [{ name: Speaker, tag: actorTag(l.track), from: { scene: l.line.scene!, voiceTag: l.line.voiceTag! }, record: l.record, voiceTag: l.line.voiceTag!, lipsync: l.line.set }],
    lines: [{ speaker: Speaker, stringId: l.line.id, at: LeadMs, ms: Math.round(l.line.seconds * 1000), ...(l.line.text ? { text: l.line.text } : {}) }],
    holdMs: HoldMs,
  }));
}

/** The scenes of the slots no line uses: valid scenes with nobody and no line, so no slot's file is missing. */
export function idleScenes(used: Iterable<number>): { path: string; actors: []; lines: []; holdMs: number }[] {
  const taken = new Set(used);
  return Array.from({ length: Slots }, (_, i) => i + 1)
    .filter((n) => !taken.has(n))
    .map((n) => ({ path: slotScene(n), actors: [], lines: [], holdMs: IdleMs }));
}

/** The phase of every slot, as EDGEquest's writer takes it: each slot plays its scene on its fact. */
export const slotsPhase = () => ({ path: SlotsPhase, slots: Array.from({ length: Slots }, (_, i) => ({ scene: slotScene(i + 1), fact: slotFact(i + 1) })) });

/** What a scene's written lines are known by: it changes when a line, its slot or its speaker changes, and not when a line only moves in time without changing the order. */
export function linesKey(lines: Spoken[]): string {
  return JSON.stringify(speakingScenes(lines));
}

/** A line as the cue sheet carries it. */
export interface LineCue {
  /** When the slot's fact is set, in seconds: the line's start less the scene's lead, not before 0. */
  t: number;
  /** When the line itself starts on the timeline, in seconds: what a note names. From 0.0.86; a sheet of before has none. */
  at?: number;
  /** The speaker's actor track. */
  track: string;
  slot: number;
  fact: string;
  /** How long the slot's scene lasts from its start: the lead, the line and the hold. */
  seconds: number;
}

/** The cue of a spoken line. */
export function lineCue(l: Spoken): LineCue {
  return { t: Math.max(0, Math.round((l.t - LeadMs / 1000) * 1000) / 1000), at: Math.round(l.t * 1000) / 1000, track: l.track, slot: l.slot, fact: slotFact(l.slot), seconds: Math.round((LeadMs + HoldMs) / 10) / 100 + Math.round(l.line.seconds * 100) / 100 };
}
