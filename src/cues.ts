// The cue sheet (D5b): what the game is told for a scene, as a pure function of the document. The
// cast, each actor's workspot clips, the jumps in time order, and the notes on what the game will
// not match. No VS Code, no page, no files, nothing read from the game. docs/d5-play-in-game.md.
import { clipEnd, markOf, playOf, sceneLength, transitionOf, unfit, type Clip, type Mark, type SceneDoc, type Track } from "./doc";
import { lineNotes } from "./line";
import { actorTag, lineCue, spokenLines, type LineCue } from "./lineScenes";
import { flat, joinOf } from "./pose";
import { cameraTrack, shotCues } from "./shot";
import { soundCues, type Category } from "./sound";
import { weatherCues, weatherTrack } from "./weather";

/** One entry of an actor's workspot: a game animation, looping, named for its clip. */
export interface CueClip {
  /** The entry's name: the clip's id, with only letters, digits and `_`. */
  name: string;
  /** The `.anims` file's game path. */
  set: string;
  /** The animation's name in it. */
  anim: string;
}

/** One person the scene spawns and directs. */
export interface CastMember {
  track: string;
  name: string;
  record: string;
  appearance?: string;
  rig: string;
  /** Where the person stands, from the scene's anchor. */
  at: Mark;
  clips: CueClip[];
  /** Lines: the entity tag the person is spawned with, when they speak: their lines' scenes find them by it. */
  tag?: string;
}

/** One timed order: at `t`, the track's person jumps to the entry `jump`. */
export interface Cue {
  t: number;
  track: string;
  jump: string;
}

export interface CueSheet {
  cues: 1;
  scene: string;
  /** The scene's length in seconds; after it the cast holds its last clips. */
  length: number;
  anchor: SceneDoc["anchor"];
  cast: CastMember[];
  /**
   * V as an actor: V's own clips, played on the real V (docs/v-as-an-actor.md). V's jumps are in
   * `timeline` and V's holds in `ends`, under `track`, as a cast member's are. `body` is the V the
   * clips are made for (`wa` or `ma`) and `rig` that V's own skeleton; `tier` is the scene tier V is
   * held in from V's first clip to the end of V's last. `at` is V's mark, in a scene with a place of
   * its own: V is moved there at Play. In a scene in front of V there is none: V is at the
   * viewpoint already. Absent when V has no clip; a game app from before 0.15.0 leaves V out.
   */
  player?: { track: string; name: string; body: "wa" | "ma"; rig: string; clips: CueClip[]; tier: number; at?: Mark };
  timeline: Cue[];
  /**
   * Where an actor's clip ends with no clip starting there: a gap on the lane, or the end of the last
   * clip. From there the actor holds that clip's last pose until their next clip. Absent in sheets
   * from before EDGEdirector 0.6.0, which played a clip again and again through a gap.
   */
  ends?: { t: number; track: string }[];
  /** D6a: the weather to hold from a moment, or to give back (`reset`). Absent when the scene has none. */
  weather?: { t: number; state?: string; blend?: number; reset?: true }[];
  /**
   * D6b: the sounds, each from `t` to `end`. A `file` is named from the scene's folder (the request
   * says where each is on this PC) and starts `in` seconds into itself; an `event` is one of the
   * game's sounds by name. Absent when the scene has none.
   */
  sounds?: { t: number; end: number; file?: string; event?: string; in?: number; volume?: number; fadeIn?: number; fadeOut?: number; category?: Category }[];
  /**
   * Lines: the spoken lines, each a slot whose fact is set at `t` (src/lineScenes.ts). A speaker's
   * cast member has `tag`. Absent when the scene has none.
   */
  lines?: LineCue[];
  /**
   * D6c: the camera's shots, each from `t` to `end`: where the camera is and the way it looks, in
   * the scene's own space (metres right, forward and up from the origin; a turn as a mark's, a pitch
   * up above 0), the lens, and the seconds it glides in over. Where no shot is, the view is V's.
   * Absent when the scene has none; a game app from before 0.13.0 leaves the list out.
   */
  shots?: {
    t: number;
    end: number;
    at: { x: number; y: number; z: number };
    yaw: number;
    pitch: number;
    fov: number;
    glide: number;
    /** Moving shots: the later keys, `t` seconds from the shot's start, and `ease` (`smooth` or `linear`) between them. A game app from before 0.14.0 plays such a shot still, at its first key. */
    keys?: { t: number; at: { x: number; y: number; z: number }; yaw: number; pitch: number; fov: number }[];
    ease?: "smooth" | "linear";
  }[];
}

/** Whether a cue sheet has anything for the game: somebody to play, a weather to hold, a sound, or a shot. */
export const playable = (sheet: CueSheet): boolean => sheet.cast.length > 0 || !!sheet.player || (sheet.weather?.length ?? 0) > 0 || (sheet.sounds?.length ?? 0) > 0 || (sheet.shots?.length ?? 0) > 0;

export type GameNoteKind = "in" | "speed" | "made" | "unfit" | "transition" | "cut" | "player" | "noActor" | "noRig" | "standIn" | "weather" | "sound" | "line" | "shot";

/** One thing the game will not play as the preview shows it. */
export interface GameNote {
  kind: GameNoteKind;
  track: string;
  /** The clip it is about, by the id the lane knows it by (a block's inner clip is `block/clip`). Absent for a note about the whole track. */
  clip?: string;
  text: string;
}

/**
 * The made animations a scene may play in the game, by their id: each one's game file as the game
 * names it, and the animation's name in it. A made clip in the document names only its id, since
 * the path changes when the clip is carried to another project. docs/made-animations-in-the-game.md.
 */
export type MadeClips = Record<string, { set: string; anim: string; loopClip?: string }>;

/** What the game plays for a clip's animation: the game's own by its set, a made one by its id. */
const gameClip = (anim: { set?: string; id?: string; name: string }, made?: MadeClips): { set: string; anim: string } | undefined =>
  anim.set ? { set: anim.set, anim: anim.name } : anim.id && made?.[anim.id]?.set ? { set: made[anim.id].set, anim: made[anim.id].anim } : undefined;

/** V as an actor: the scene tier V is held in. Tier 3 keeps V from walking and from drawing a weapon; the player can still look round (REDnode 0.78.1's retest). */
export const VTier = 3;

const entryName = (id: string) => id.replace(/[^A-Za-z0-9_]/g, "_");
const label = (c: Clip) => c.name ?? (c.anim as { name?: string } | undefined)?.name ?? "the clip";
const num = (n: number) => String(Number(n.toFixed(3)));

/**
 * The cue sheet of a scene and its notes. A track is in the cast when it has one of the game's
 * characters as its actor, is not muted, and has a clip the game can play. Each such clip is one
 * looping workspot entry and one jump at its start; what ends a clip is the next clip's jump.
 * `made` is the made animations whose game files are at hand; one that is not among them is left
 * out, and said. `lines` is how many lines the scene may speak (the game app's slots unless given:
 * a packed mod has no such limit).
 */
export function cuesOf(doc: SceneDoc, made?: MadeClips, lines?: number): { sheet: CueSheet; notes: GameNote[] } {
  const cast: CastMember[] = [];
  let player: CueSheet["player"];
  const timeline: Cue[] = [];
  const ends: { t: number; track: string }[] = [];
  const notes: GameNote[] = [];
  for (const lane of doc.tracks) {
    if (lane.kind !== "actor" || lane.mute) continue;
    const track = flat(lane);
    const anims = track.clips.filter((c) => playOf(c) && !unfit(track, c));
    // A clip made for another rig is skipped in the game: say so there too, not only in the editor's red clip.
    for (const c of track.clips) {
      const why = playOf(c) && unfit(track, c);
      if (why) notes.push({ kind: "unfit", track: lane.id, clip: c.id, text: `Left out of the game: "${label(c)}" does not fit ${lane.actor?.name ?? lane.name}. ${why}.` });
    }
    if (!anims.length) continue;
    const who = whyLeftOut(lane);
    if (who) {
      notes.push({ ...who, track: lane.id });
      continue;
    }
    const actor = lane.actor!;
    const member: CastMember = {
      track: lane.id,
      name: actor.name ?? lane.name,
      record: actor.record ?? "",
      ...(actor.appearance ? { appearance: actor.appearance } : {}),
      rig: actor.rig!,
      at: markOf(doc, lane.id),
      clips: [],
    };
    let played = false;
    for (const c of anims) {
      const p = playOf(c)!;
      const game = gameClip(p.anim, made);
      if (!game) {
        notes.push({ kind: "made", track: lane.id, clip: c.id, text: `Left out of the game: "${label(c)}" is a made animation, and its game file is not with the scene. Save the scene in VS Code with the animation's REDcode project open, or with the animation in the Library.${played ? " The clip before it goes on looping." : ""}` });
        continue;
      }
      const name = entryName(c.id);
      member.clips.push({ name, ...game });
      timeline.push({ t: c.start, track: lane.id, jump: name });
      if (p.in > 1e-6) notes.push({ kind: "in", track: lane.id, clip: c.id, text: `In the game "${label(c)}" starts from the animation's beginning, not from ${num(p.in)} s: a clip in the game has no start point.` });
      if (Math.abs(p.speed - 1) > 1e-6) notes.push({ kind: "speed", track: lane.id, clip: c.id, text: `In the game "${label(c)}" plays at normal speed, not at ${num(p.speed)}: a clip in the game has no speed.` });
      if (played && !joined(track, c)) notes.push({ kind: "cut", track: lane.id, clip: c.id, text: `The preview cuts to "${label(c)}"; the game blends into it by itself, for about half a second (not measured).` });
      played = true;
    }
    for (const tr of track.clips) {
      if (tr.kind !== "transition") continue;
      const { a, b } = joinOf(track, tr);
      if (!a || !b || !playOf(b) || !gameClip(playOf(b)!.anim, made)) continue;
      const { method } = transitionOf(tr);
      notes.push({
        kind: "transition",
        track: lane.id,
        clip: tr.id,
        text:
          method === "ai"
            ? `No AI provider makes transitions yet. The game joins "${label(a)}" to "${label(b)}" with its own blend.`
            : `The game joins "${label(a)}" to "${label(b)}" with its own blend, about half a second from where "${label(b)}" starts (not measured). This transition's method, length and ease are the preview's.`,
      });
    }
    if (member.clips.length) {
      if (actor.player) {
        // V as an actor: the real V plays V's clips. In a scene with a place of its own V has a mark, and is moved to it.
        const placed = doc.anchor.mode !== "player";
        player = { track: lane.id, name: member.name, body: actor.player, rig: member.rig, clips: member.clips, tier: VTier, ...(placed ? { at: member.at } : {}) };
        notes.push({
          kind: "player",
          track: lane.id,
          text: `In the game the real V plays this: V is held from about a second before V's first clip to the end of V's last (no walking, no weapon; the player can look round), and is seen through V's own eyes unless a shot is on.${placed ? " At Play V is moved to V's mark." : " V stands at the viewpoint."} It plays only when the V in the game has this body.`,
        });
      } else cast.push(member);
      // A clip's end holds when no played clip starts there: before a gap, and at the last clip.
      const played = anims.filter((c) => gameClip(playOf(c)!.anim, made));
      played.forEach((c, i) => {
        const next = played[i + 1];
        if (!next || next.start - clipEnd(c) > 0.001) ends.push({ t: clipEnd(c), track: lane.id });
      });
    }
  }
  timeline.sort((x, y) => x.t - y.t);
  // D6a: the weather track.
  const weather = weatherCues(doc);
  const lane = weatherTrack(doc);
  if (lane) for (const n of weather.notes) notes.push({ kind: "weather", track: lane.id, clip: n.clip, text: n.text });
  const sheet: CueSheet = { cues: 1, scene: doc.name, length: sceneLength(doc), anchor: doc.anchor, cast, timeline };
  if (player) sheet.player = player;
  if (ends.length) sheet.ends = ends;
  if (weather.cues.length) sheet.weather = weather.cues.map(({ clip: _clip, ...cue }) => cue);
  // D6b: the audio tracks.
  const sounds = soundCues(doc);
  for (const n of sounds.notes) notes.push({ kind: "sound", track: n.track, clip: n.clip, text: n.text });
  if (sounds.cues.length) sheet.sounds = sounds.cues.map(({ clip: _clip, track: _track, ...cue }) => cue);
  // Lines: each spoken line in its slot, for a speaker who is in the cast, who then carries a tag
  // the line's scene finds them by (LN3). The game app plays none of them yet (LN4).
  for (const n of lineNotes(doc)) notes.push({ kind: "line", track: n.track, ...(n.clip ? { clip: n.clip } : {}), text: n.text });
  const spoken = spokenLines(doc, lines);
  for (const n of spoken.left) notes.push({ kind: "line", track: n.lane, clip: n.clip, text: n.text });
  const said: LineCue[] = [];
  for (const l of spoken.lines) {
    const member = cast.find((m) => m.track === l.track);
    if (!member) {
      notes.push({ kind: "line", track: l.lane, clip: l.clip, text: "Left out of the game: its actor has no clip the game can play, so nobody is there to say it. Give the actor's track an animation." });
      continue;
    }
    member.tag = actorTag(l.track);
    said.push(lineCue(l));
  }
  if (said.length) sheet.lines = said;
  // D6c: the camera track's shots.
  const shots = shotCues(doc);
  const cam = cameraTrack(doc);
  if (cam) for (const n of shots.notes) notes.push({ kind: "shot", track: cam.id, clip: n.clip, text: n.text });
  if (shots.cues.length) sheet.shots = shots.cues.map(({ clip: _clip, ...cue }) => cue);
  return { sheet, notes };
}

/** Whether a transition leads into a clip. */
function joined(track: Track, clip: Clip): boolean {
  return track.clips.some((c) => c.kind === "transition" && joinOf(track, c).b?.id === clip.id);
}

/** Why a track with clips is not in the cast, or undefined when it is. */
function whyLeftOut(track: Track): Omit<GameNote, "track"> | undefined {
  const actor = track.actor;
  if (!actor) return { kind: "noActor", text: `"${track.name}" is left out of the game: it has clips and no actor. Choose an actor for the track.` };
  if (actor.standIn) return { kind: "standIn", text: "A sequence plays in the game on an actor, in a scene: put it on an actor's track." };
  if (!actor.record && !actor.player) return { kind: "noActor", text: `"${track.name}" is left out of the game: its actor names no character. Choose the actor again.` };
  if (!actor.rig) return { kind: "noRig", text: `"${track.name}" is left out of the game: ${actor.name ?? "the actor"}'s rig is not known. Choose the actor again, with the game's files at hand.` };
  return undefined;
}

/** The notes about one clip on a lane: its own, and for a sequence block those of the clips in it. */
export function notesFor(notes: GameNote[], track: Track, clip: Clip): GameNote[] {
  const mine = notes.filter((n) => n.track === track.id);
  const own = mine.filter((n) => n.clip === clip.id || (clip.kind === "sequence" && n.clip?.startsWith(`${clip.id}/`)));
  // A track that is left out says so on each of its clips.
  return [...mine.filter((n) => !n.clip), ...own];
}
