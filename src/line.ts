// Lines (LN1): an actor speaks. A line lane belongs to one actor track and stands under it; a line
// clip is one spoken line, named as REDcode's line list names a game line.
//   track: { "kind": "line", "of": "t1", "voice": { "tag": "judy", "id": "123" }, ... }
//   clip:  "line": { "id": "3301234567890123456", "set": "base\\localization\\en-us\\lipsync\\...anims",
//                    "clip": "f_2DCE...", "voice": "base\\localization\\en-us\\vo\\...wem",
//                    "text": "The words.", "seconds": 2.9, "language": "en-us",
//                    "scene": "base\\quest\\...\\the_scene.scene" }
// A clip is as long as its voice. In the game each line is a small scene of its own (docs/lines.md),
// and a person is in one scene at a time, so a line needs a gap after it before the actor's next.
// Pure: no files, no VS Code, nothing read from the game.
import { clipEnd, EditError, findTrack, freeStart, nextClipId, nextTrackId, toFrame, type Clip, type SceneDoc, type Track } from "./doc";

/** One spoken line. */
export interface Line {
  /** The line's string id, decimal, as the game's voice and subtitle maps hold it. */
  id: string;
  /** The lip sync set's game path (`.anims`). */
  set: string;
  /** The lip clip's name in the set: `f_` or `m_` and 16 hex digits. */
  clip: string;
  /** The voice file's game path (`.wem`), when the line is voiced. */
  voice?: string;
  /** The words: the subtitle. */
  text?: string;
  /** How long the line is. */
  seconds: number;
  /** The language the set and the voice are in; absent for `en-us`. */
  language?: string;
  /** The game scene the line is spoken in, by its game path: where the speaker's face idle is copied from (LN3). */
  scene?: string;
  /** The id of the voice tag the line's lip sync set belongs to: who says it in the game's own scene (LN3). */
  voiceTag?: string;
}

/** Whose voice a line lane's lines are picked from: a voice tag's name and id, as the game's lip sync map holds them. */
export interface Voice {
  tag: string;
  id: string;
}

/**
 * The seconds the game needs between the end of an actor's line and the start of their next one. A
 * line's scene holds its speaker for 3 s after the words (`HoldMs` in src/lineScenes.ts; REDnode's
 * spike, 2026-12-12), and the next line's scene starts 1 s before its own words (`LeadMs`): 4 s, and
 * half a second to spare. It was 3 until 0.0.86, which let a line through that the game then left
 * out (measured in the game on 2026-12-29: a line with 0.2 s to spare was lost to one short freeze).
 */
export const SceneTail = 4.5;

const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const text = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : undefined);
const round = (n: number) => Math.round(n * 1e4) / 1e4;
const sorted = (clips: Clip[]) => [...clips].sort((a, b) => a.start - b.start);

/**
 * A line's words as read: the game writes a line spoken in another language as markup,
 * `<kiroshi l="jpn" o="..." t="Good evening, V." .../>`, whose `t` is the translation the subtitle
 * shows. Any other markup is taken out.
 */
export function plainWords(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const shown = raw.replace(/<kiroshi\b[^>]*?\bt="([^"]*)"[^>]*>/gi, "$1").replace(/<[^>]*>/g, "");
  const out = shown.replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&").replace(/\s+/g, " ").trim();
  return out || undefined;
}

/** A line clip's line, when it names one. */
export function lineOf(clip: Clip): Line | undefined {
  const l = clip.line as Partial<Line> | undefined;
  if (clip.kind !== "line" || !l || typeof l !== "object") return undefined;
  const id = text(l.id);
  const set = text(l.set);
  const name = text(l.clip);
  if (!id || !set || !name || !isNumber(l.seconds) || l.seconds <= 0) return undefined;
  const voice = text(l.voice);
  const words = plainWords(text(l.text));
  const language = text(l.language);
  const scene = text(l.scene);
  const voiceTag = text(l.voiceTag);
  return { id, set, clip: name, ...(voice ? { voice } : {}), ...(words ? { text: words } : {}), seconds: l.seconds, ...(language && language !== "en-us" ? { language } : {}), ...(scene ? { scene } : {}), ...(voiceTag ? { voiceTag } : {}) };
}

/** What a line clip is called on the lane when it has no name of its own: its words, or its clip's name. */
export function lineLabel(clip: Clip): string | undefined {
  const l = lineOf(clip);
  return l ? (l.text ?? l.clip) : undefined;
}

/** The line lane of an actor track, when it has one. */
export function lineTrackOf(doc: SceneDoc, actorTrackId: string): Track | undefined {
  return doc.tracks.find((t) => t.kind === "line" && t.of === actorTrackId);
}

/** The actor track a line lane belongs to. */
export function speakerOf(doc: SceneDoc, lane: Track): Track | undefined {
  return lane.kind === "line" && typeof lane.of === "string" ? doc.tracks.find((t) => t.kind === "actor" && t.id === lane.of) : undefined;
}

/** The voice a line lane's lines are picked from, when one was chosen. */
export function voiceOf(lane: Track): Voice | undefined {
  const v = lane.voice as Partial<Voice> | undefined;
  const tag = text(v?.tag);
  const id = text(v?.id);
  return lane.kind === "line" && tag && id ? { tag, id } : undefined;
}

/** A name as plain words: `judy_alvarez` and "Judy Álvarez" both read "judy alvarez". */
const plain = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();

/**
 * The voice whose name fits an actor's, when one clearly does: the voice named as the actor's whole
 * name or first name, or the only one that has the first name among its words. It is offered first
 * in the list; the modder chooses.
 */
export function guessVoice(all: Voice[], actorName: string | undefined): Voice | undefined {
  const name = plain(actorName ?? "");
  const first = name.split(" ")[0];
  if (!first) return undefined;
  const exact = all.find((v) => plain(v.tag) === name) ?? all.find((v) => plain(v.tag) === first);
  if (exact) return exact;
  const close = all.filter((v) => plain(v.tag).split(" ").includes(first));
  return close.length === 1 ? close[0] : undefined;
}

/** A line lane for an actor track, right under it. Gives the lane's id. An actor has one at most. */
export function addLineTrack(doc: SceneDoc, actorTrackId: string): { doc: SceneDoc; id: string } {
  const actor = findTrack(doc, actorTrackId);
  if (!actor) throw new EditError("That track is no longer in the scene");
  if (actor.kind !== "actor") throw new EditError("A line lane belongs to an actor's track");
  if (actor.actor?.standIn) throw new EditError("A sequence has no lines: add them in a scene, on the actor's track");
  if (lineTrackOf(doc, actorTrackId)) throw new EditError(`"${actor.name}" has a line lane already`);
  const id = nextTrackId(doc);
  const at = doc.tracks.findIndex((t) => t.id === actorTrackId);
  const lane: Track = { id, kind: "line", name: "Lines", of: actorTrackId, clips: [] };
  return { doc: { ...doc, tracks: [...doc.tracks.slice(0, at + 1), lane, ...doc.tracks.slice(at + 1)] }, id };
}

/** The voice a line lane's lines are picked from; undefined forgets it. */
export function setVoice(doc: SceneDoc, laneId: string, voice: Voice | undefined): SceneDoc {
  const lane = findTrack(doc, laneId);
  if (!lane) throw new EditError("That track is no longer in the scene");
  if (lane.kind !== "line") throw new EditError("A voice is chosen for a line lane");
  const next: Track = { ...lane };
  if (voice) next.voice = { tag: voice.tag, id: voice.id };
  else delete next.voice;
  return { ...doc, tracks: doc.tracks.map((t) => (t.id === laneId ? next : t)) };
}

/** A line as a new clip on a line lane, at `start` or the first free time after it, as long as its voice. */
export function addLineClip(doc: SceneDoc, laneId: string, line: Line, start: number): { doc: SceneDoc; id: string } {
  const lane = findTrack(doc, laneId);
  if (!lane) throw new EditError("That track is no longer in the scene");
  if (lane.kind !== "line") throw new EditError("A line goes on a line lane, under its actor's track");
  if (lane.lock) throw new EditError("That track is locked");
  const whole = lineOf({ id: "x", kind: "line", start: 0, length: 1, line });
  if (!whole) throw new EditError("That line is missing its id, its lip sync set, its clip or its length");
  const id = nextClipId(doc);
  const length = Math.max(1 / doc.fps, round(whole.seconds));
  const made: Clip = { id, kind: "line", start: freeStart(lane, "line", toFrame(doc, Math.max(0, start)), length), length, line: { ...whole, seconds: round(whole.seconds) } };
  return { doc: { ...doc, tracks: doc.tracks.map((t) => (t.id === laneId ? { ...t, clips: sorted([...t.clips, made]) } : t)) }, id };
}

/** One thing to know about a line before it plays in the game. */
export interface LineNote {
  track: string;
  /** The line it is about; absent for a note about the whole lane. */
  clip?: string;
  kind: "tooSoon" | "noSpeaker";
  text: string;
}

/**
 * What the game will not play of a scene's lines as the lane shows them. A line that starts within
 * `SceneTail` seconds of the end of the line before it, on the same lane, is too soon: the actor is
 * still in the first line's scene.
 */
export function lineNotes(doc: SceneDoc): LineNote[] {
  const notes: LineNote[] = [];
  for (const lane of doc.tracks) {
    if (lane.kind !== "line" || lane.mute) continue;
    const speaker = speakerOf(doc, lane);
    const lines = sorted(lane.clips).filter((c) => lineOf(c));
    lines.forEach((c, i) => {
      const said = lineLabel(c) ?? "the line";
      if (!speaker?.actor?.record || speaker.mute) {
        notes.push({ track: lane.id, clip: c.id, kind: "noSpeaker", text: speaker?.actor?.player ? "V does not speak in the game yet: this line is left out." : `Left out of the game: "${said}" has nobody to say it. Its actor's track has no character, or is muted.` });
        return;
      }
      const before = lines[i - 1];
      const gap = before ? c.start - clipEnd(before) : Infinity;
      if (gap < SceneTail - 1e-6) notes.push({ track: lane.id, clip: c.id, kind: "tooSoon", text: `Too soon for the game: "${said}" starts ${String(Number(Math.max(0, gap).toFixed(2)))} s after the line before it. The game needs about ${SceneTail} s after a line before the same actor speaks again.` });
    });
  }
  return notes;
}
