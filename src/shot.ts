// The camera track (D6c): a clip is a shot, held for as long as the clip lasts.
// `"shot": { "at": { x, y, z }, "aim": { yaw, pitch } or { track, height }, "fov": 50, "glide": 0 }`
// on a clip of the camera track. Places are metres from the scene's origin, as actors' marks are
// (x right, y forward), and z is the height above the scene's floor. A turn is as a mark's: 0 looks
// Forward, 90 to the left. A pitch looks up when it is above 0. A scene has one camera track.
// Pure: no files, no VS Code. docs/d6c-camera.md.
import { addTrack, clipEnd, EditError, findClip, findTrack, fits, freeStart, markOf, nextClipId, playOf, viewOf, type Clip, type SceneDoc, type Track } from "./doc";

export interface Place {
  x: number;
  y: number;
  z: number;
}

/** Where a shot looks: by its own angles, or at an actor's mark at a height. */
export type Aim = { yaw: number; pitch: number } | { track: string; height: number };

export interface Shot {
  at: Place;
  aim: Aim;
  /** The lens: the field of view in degrees. */
  fov: number;
  /** Seconds the view takes to arrive at this shot from what was on before. 0 is a cut. */
  glide: number;
  /**
   * Moving shots: the later keys, in time. The shot's own place, aim and lens are its first key, at
   * the clip's start; each of these is where the camera is `t` seconds into the clip. Absent on a
   * still shot.
   */
  keys?: ShotKey[];
  /** How the camera goes from one key to the next: `smooth` (slow out and slow in) when none is given. */
  ease?: Ease;
  /**
   * Moving shots: the shot travels a path of the scene's set. Its place and its keys are then worked
   * out from the path (`bakeAlong`) and kept in the document, a key every fifth of a second with an
   * even speed between them, so the cue sheet and the game need nothing of the set to play it.
   */
  along?: Along;
}

export interface Along {
  /** The path's id in the set. */
  path: string;
  /** The part travelled, as shares of the path's length from 0 to 1. `from` above `to` travels it backwards. */
  from: number;
  to: number;
  /** The look: as the path's points face (the way a camera faced when each was set; along the path where none did), or along the path. A shot that aims at an actor looks at the actor instead. */
  look: "points" | "ahead";
  /** The whole travel's ease. */
  ease: Ease;
  /** The path was not in the set when the shot was last worked out: it keeps the travel it had. */
  gone?: true;
}

/** A set's path as a travel needs it: `StagePath` in src/set.ts is one. Places are from the scene's origin. */
export interface TravelPath {
  id: string;
  name: string;
  length: number;
  points: { at: [number, number, number]; look?: { yaw: number; pitch: number } }[];
  line: [number, number, number][];
}

export type Ease = "smooth" | "linear";

/** One later key of a moving shot. A shot that aims at an actor keeps doing so: such a key's own angles are not used. */
export interface ShotKey {
  /** Seconds from the clip's start, above 0. */
  t: number;
  at: Place;
  aim: { yaw: number; pitch: number };
  fov: number;
}

/** A view worked out: where it is and the way it looks, in the scene's own space. */
export interface View {
  at: Place;
  yaw: number;
  pitch: number;
  fov: number;
}

export const FovRange = [10, 120] as const;
export const DefaultFov = 50;
/** A standing person's face, above their mark. */
export const DefaultHeight = 1.6;
/** V's eyes above V's feet, and the lens the preview gives V's own view (the game's is the player's own setting). */
export const Eye = 1.7;
export const VFov = 51;
export const MaxGlide = 30;

/**
 * A lens is the angle over the picture's HEIGHT, which is what a spawned camera's `SetFOV` takes in
 * the game (measured in the camera's test on 2026-12-30: a lens of 60 framed an actor as 60 over the
 * height does, not as 60 across the width). The preview's renderer takes the same angle, so the
 * number goes to both as it is. This is the angle across a 16:9 picture's width for it, for the
 * camera shapes and for what a shot has in its frame. V's own lens above is the game's default
 * setting, 80 across, read over the height.
 */
export const widthFov = (fov: number) => (2 * Math.atan(Math.tan((fov * Math.PI) / 360) * (16 / 9)) * 180) / Math.PI;

const Near = 0.001;
const isNumber = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const tidy = (n: number, k = 1000) => Math.round(n * k) / k || 0;
// A turn already from 0 up to 360 is left as it is: the sum below would cost it its last digits (18.4 comes back as 18.399999999999977).
const norm = (deg: number) => (deg > 0 && deg < 360 ? deg : ((deg % 360) + 360) % 360);
const clamp = (n: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, n));

export const aimsAtActor = (aim: Aim): aim is { track: string; height: number } => typeof (aim as { track?: unknown }).track === "string";

/** A camera clip's shot, when it has a place. What is missing is filled in. */
export function shotOf(clip: Clip): Shot | undefined {
  const s = clip.shot as Partial<Shot> | undefined;
  if (clip.kind !== "camera" || !s || typeof s !== "object") return undefined;
  const at = s.at as Partial<Place> | undefined;
  if (!at || !isNumber(at.x) || !isNumber(at.y)) return undefined;
  const a = (s.aim ?? {}) as { yaw?: unknown; pitch?: unknown; track?: unknown; height?: unknown };
  const aim: Aim = typeof a.track === "string" && a.track ? { track: a.track, height: isNumber(a.height) ? a.height : DefaultHeight } : { yaw: isNumber(a.yaw) ? norm(a.yaw) : 0, pitch: isNumber(a.pitch) ? clamp(a.pitch, -89, 89) : 0 };
  const fov = isNumber(s.fov) ? clamp(s.fov, FovRange[0], FovRange[1]) : DefaultFov;
  const keys: ShotKey[] = [];
  for (const k of Array.isArray(s.keys) ? (s.keys as Partial<ShotKey>[]) : []) {
    const p = k?.at as Partial<Place> | undefined;
    if (!k || !isNumber(k.t) || k.t <= 0 || !p || !isNumber(p.x) || !isNumber(p.y)) continue;
    const ka = (k.aim ?? {}) as { yaw?: unknown; pitch?: unknown };
    keys.push({ t: k.t, at: { x: p.x, y: p.y, z: isNumber(p.z) ? p.z : Eye }, aim: { yaw: isNumber(ka.yaw) ? norm(ka.yaw) : 0, pitch: isNumber(ka.pitch) ? clamp(ka.pitch, -89, 89) : 0 }, fov: isNumber(k.fov) ? clamp(k.fov, FovRange[0], FovRange[1]) : fov });
  }
  keys.sort((a, b) => a.t - b.t);
  return {
    at: { x: at.x, y: at.y, z: isNumber(at.z) ? at.z : Eye },
    aim,
    fov,
    glide: isNumber(s.glide) ? clamp(s.glide, 0, Math.min(MaxGlide, clip.length)) : 0,
    ...(keys.length ? { keys, ease: s.ease === "linear" ? "linear" : "smooth" } : {}),
    ...(alongOf(s.along) ? { along: alongOf(s.along) } : {}),
  };
}

function alongOf(a: unknown): Along | undefined {
  const x = a as Partial<Along> | undefined;
  if (!x || typeof x !== "object" || typeof x.path !== "string" || !x.path) return undefined;
  return { path: x.path, from: isNumber(x.from) ? clamp(x.from, 0, 1) : 0, to: isNumber(x.to) ? clamp(x.to, 0, 1) : 1, look: x.look === "ahead" ? "ahead" : "points", ease: x.ease === "linear" ? "linear" : "smooth", ...(x.gone ? { gone: true as const } : {}) };
}

/** The scene's camera track that plays: the first that is not muted. */
export const cameraTrack = (doc: SceneDoc): Track | undefined => doc.tracks.find((t) => t.kind === "camera" && !t.mute);

/** The turn and pitch that look from one place at another. */
export function lookAt(from: Place, to: Place): { yaw: number; pitch: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const flat = Math.hypot(dx, dy);
  return { yaw: flat < 1e-6 ? 0 : tidy(norm((Math.atan2(-dx, dy) * 180) / Math.PI), 10) % 360, pitch: tidy((Math.atan2(to.z - from.z, flat) * 180) / Math.PI, 10) };
}

/** The actor's track a shot aims at, when it is in the scene. */
export function aimedAt(doc: SceneDoc, shot: Shot): Track | undefined {
  if (!aimsAtActor(shot.aim)) return undefined;
  const t = findTrack(doc, shot.aim.track);
  return t?.kind === "actor" ? t : undefined;
}

/** A shot as a view: its angles as they are, or worked out from the actor it aims at. An actor who is gone leaves it looking Forward. */
export function viewOfShot(doc: SceneDoc, shot: Shot): View {
  let look = { yaw: 0, pitch: 0 };
  if (aimsAtActor(shot.aim)) {
    const who = aimedAt(doc, shot);
    if (who) {
      const m = markOf(doc, who.id);
      look = lookAt(shot.at, { x: m.x, y: m.y, z: shot.aim.height });
    }
  } else look = { yaw: shot.aim.yaw, pitch: shot.aim.pitch };
  return { at: shot.at, ...look, fov: shot.fov };
}

/** A moving shot's keys as views, in time: the shot itself at 0, then each later key. A still shot has the one. */
export function keyViews(doc: SceneDoc, shot: Shot): { t: number; view: View }[] {
  const out = [{ t: 0, view: viewOfShot(doc, shot) }];
  for (const k of shot.keys ?? []) out.push({ t: k.t, view: viewOfShot(doc, { ...shot, at: k.at, aim: aimsAtActor(shot.aim) ? shot.aim : k.aim, fov: k.fov }) });
  return out;
}

/** How far along from one key to the next, eased: `smooth` is a smoothstep, as REDcode's Shot camera. */
export const eased = (k: number, ease: Ease | undefined) => (ease === "linear" ? k : k * k * (3 - 2 * k));

/** Where a shot's camera is `into` seconds into its clip: at a key, between two, or held at the first or the last. */
export function moveAt(doc: SceneDoc, shot: Shot, into: number): View {
  const keys = keyViews(doc, shot);
  if (keys.length === 1 || into <= 0) return keys[0].view;
  const last = keys[keys.length - 1];
  if (into >= last.t) return last.view;
  const i = keys.findIndex((k) => k.t > into);
  const a = keys[i - 1];
  const b = keys[i];
  return mix(a.view, b.view, eased((into - a.t) / (b.t - a.t), shot.ease));
}

/** V's own view at the scene's start, when the scene starts in front of V: at the viewpoint, at eye height. */
export function vView(doc: SceneDoc): View | undefined {
  if (doc.anchor.mode !== "player") return undefined;
  const v = viewOf(doc);
  return { at: { x: v.x, y: v.y, z: Eye }, yaw: norm(v.yaw), pitch: 0, fov: VFov };
}

const shots = (doc: SceneDoc) => (cameraTrack(doc)?.clips ?? []).filter((c) => shotOf(c)).sort((a, b) => a.start - b.start);

/** The shot's clip under a moment. */
export function shotAt(doc: SceneDoc, time: number): Clip | undefined {
  return shots(doc).find((c) => time >= c.start - 1e-6 && time < clipEnd(c) - 1e-6);
}

const mix = (a: View, b: View, k: number): View => {
  const turn = ((b.yaw - a.yaw + 540) % 360) - 180;
  const l = (x: number, y: number) => x + (y - x) * k;
  return { at: { x: l(a.at.x, b.at.x), y: l(a.at.y, b.at.y), z: l(a.at.z, b.at.z) }, yaw: norm(a.yaw + turn * k), pitch: l(a.pitch, b.pitch), fov: l(a.fov, b.fov) };
};

/**
 * What the camera shows at a moment, for Through the Camera: the shot under it, or V's own view in a
 * gap (`clip` is then absent; undefined where V's place is not known, on a set or at a place). Inside
 * a shot's glide the view is part way from what was on before, in a straight line: the game's own
 * blend may move otherwise.
 */
export function cameraAt(doc: SceneDoc, time: number): (View & { clip?: string; gliding?: number }) | undefined {
  const all = shots(doc);
  const i = all.findIndex((c) => time >= c.start - 1e-6 && time < clipEnd(c) - 1e-6);
  if (i < 0) return vView(doc);
  const clip = all[i];
  const shot = shotOf(clip)!;
  const into = time - clip.start;
  const here = moveAt(doc, shot, into);
  if (shot.glide <= 0 || into >= shot.glide) return { ...here, clip: clip.id };
  const prev = all[i - 1];
  // What was on before: the shot before it where it ended, or V's view.
  const before = prev && Math.abs(clipEnd(prev) - clip.start) < Near ? moveAt(doc, shotOf(prev)!, prev.length) : vView(doc);
  if (!before) return { ...here, clip: clip.id };
  const k = clamp(into / shot.glide, 0, 1);
  return { ...mix(before, here, k), clip: clip.id, gliding: tidy(k) };
}

/** Whether a point is in a view's frame, taken as a cone of the lens's angle: near enough for a note. */
function sees(view: View, p: Place): boolean {
  const d = { x: p.x - view.at.x, y: p.y - view.at.y, z: p.z - view.at.z };
  const far = Math.hypot(d.x, d.y, d.z);
  if (far < 0.05) return true;
  const yaw = (view.yaw * Math.PI) / 180;
  const pitch = (view.pitch * Math.PI) / 180;
  const f = { x: -Math.sin(yaw) * Math.cos(pitch), y: Math.cos(yaw) * Math.cos(pitch), z: Math.sin(pitch) };
  const cos = (d.x * f.x + d.y * f.y + d.z * f.z) / far;
  return cos >= Math.cos((widthFov(view.fov) * Math.PI) / 360);
}

/** Whether V, standing at the viewpoint, is in a shot's frame. False where V's place is not known. */
export function seesV(doc: SceneDoc, shot: Shot): boolean {
  if (doc.anchor.mode !== "player") return false;
  const v = viewOf(doc);
  // A moving shot: at any of its keys.
  return keyViews(doc, shot).some(({ view }) => [0.3, 0.9, 1.5].some((z) => sees(view, { x: v.x, y: v.y, z })));
}

const tidyPlace = (p: Place): Place => ({ x: tidy(p.x), y: tidy(p.y), z: tidy(p.z) });

function tidyShot(s: Shot): Shot {
  const aim: Aim = aimsAtActor(s.aim) ? { track: s.aim.track, height: tidy(s.aim.height, 100) } : { yaw: tidy(norm(s.aim.yaw), 10) % 360, pitch: tidy(s.aim.pitch, 10) };
  const keys = [...(s.keys ?? [])].sort((a, b) => a.t - b.t).map((k) => ({ t: tidy(k.t), at: tidyPlace(k.at), aim: { yaw: tidy(norm(k.aim.yaw), 10) % 360, pitch: tidy(k.aim.pitch, 10) }, fov: tidy(k.fov, 10) }));
  const along = s.along ? { path: s.along.path, from: tidy(s.along.from), to: tidy(s.along.to), look: s.along.look, ease: s.along.ease, ...(s.along.gone ? { gone: true as const } : {}) } : undefined;
  return { at: tidyPlace(s.at), aim, fov: tidy(s.fov, 10), glide: tidy(s.glide, 100), ...(keys.length ? { keys, ...(s.ease === "linear" ? { ease: "linear" as const } : {}) } : {}), ...(along ? { along } : {}) };
}

/** A new shot on the camera track, at a time or the first free place after it. */
export function addShotClip(doc: SceneDoc, trackId: string, o: { start: number; length?: number; view: View }): { doc: SceneDoc; id: string } {
  const track = findTrack(doc, trackId);
  if (!track) throw new EditError("That track is no longer in the scene");
  if (track.kind !== "camera") throw new EditError("A shot goes on the camera track");
  if (track.lock) throw new EditError("That track is locked");
  const length = o.length ?? 3;
  const start = freeStart(track, "camera", Math.max(0, o.start), length);
  if (!fits(track, "camera", start, length)) throw new EditError("There is no room for a shot there");
  const id = nextClipId(doc);
  const shot = tidyShot({ at: o.view.at, aim: { yaw: o.view.yaw, pitch: clamp(o.view.pitch, -89, 89) }, fov: clamp(o.view.fov, FovRange[0], FovRange[1]), glide: 0 });
  const clip: Clip = { id, kind: "camera", start, length, shot };
  return { doc: { ...doc, tracks: doc.tracks.map((t) => (t.id === trackId ? { ...t, clips: [...t.clips, clip].sort((a, b) => a.start - b.start) } : t)) }, id };
}

export interface ShotChange {
  at?: Partial<Place>;
  aim?: Partial<{ yaw: number; pitch: number; track: string; height: number }>;
  fov?: number;
  glide?: number;
  /** Moving shots: how the camera goes between keys, and the later keys as a whole. */
  ease?: Ease;
  keys?: ShotKey[];
  /** The travel along a path, or null to take it off (`setAlong` and `bakeAlong` use it). */
  along?: Along | null;
}

/** Changes a shot. What is not named stays. An `aim` with a `track` aims at that actor; one with `yaw` or `pitch` goes back to angles, from the way the shot looks now. */
export function setShot(doc: SceneDoc, clipId: string, change: ShotChange): SceneDoc {
  let found = false;
  const tracks = doc.tracks.map((t) => {
    const clip = t.clips.find((c) => c.id === clipId);
    if (!clip) return t;
    found = true;
    if (t.kind !== "camera" || clip.kind !== "camera") throw new EditError("Only a clip on the camera track is a shot");
    if (t.lock) throw new EditError("That track is locked");
    const was = shotOf(clip) ?? { at: { x: 0, y: -3, z: Eye }, aim: { yaw: 0, pitch: 0 }, fov: DefaultFov, glide: 0 };
    const at = { ...was.at, ...change.at };
    if (![at.x, at.y, at.z].every(isNumber)) throw new EditError("A shot's place is three numbers");
    let aim: Aim = was.aim;
    if (change.aim) {
      const a = change.aim;
      if (a.track !== undefined) {
        const who = findTrack(doc, a.track);
        if (who?.kind !== "actor") throw new EditError("A shot aims at an actor's track");
        aim = { track: a.track, height: isNumber(a.height) ? a.height : aimsAtActor(was.aim) ? was.aim.height : DefaultHeight };
      } else if (a.height !== undefined && aimsAtActor(was.aim)) {
        if (!isNumber(a.height)) throw new EditError("A height is a number of metres");
        aim = { track: was.aim.track, height: a.height };
      } else {
        const now = viewOfShot(doc, { ...was, at });
        const yaw = a.yaw ?? now.yaw;
        const pitch = a.pitch ?? now.pitch;
        if (!isNumber(yaw) || !isNumber(pitch)) throw new EditError("A turn and a pitch are numbers of degrees");
        if (pitch < -89 || pitch > 89) throw new EditError("A pitch is from -89 to 89 degrees");
        aim = { yaw, pitch };
      }
    }
    const fov = change.fov ?? was.fov;
    if (!isNumber(fov) || fov < FovRange[0] || fov > FovRange[1]) throw new EditError(`A lens is from ${FovRange[0]} to ${FovRange[1]} degrees`);
    const glide = change.glide ?? was.glide;
    if (!isNumber(glide) || glide < 0) throw new EditError("A glide is 0 seconds or more");
    if (glide > clip.length + Near) throw new EditError(`A glide is not longer than its shot (${tidy(clip.length, 100)} s)`);
    if (glide > MaxGlide) throw new EditError(`A glide is ${MaxGlide} seconds at most`);
    const keys = change.keys ?? was.keys;
    for (const k of keys ?? []) {
      if (!isNumber(k.t) || k.t <= 0) throw new EditError("A key's time is above 0 seconds: the shot itself is the key at its start");
      if (![k.at.x, k.at.y, k.at.z, k.aim.yaw, k.aim.pitch].every(isNumber)) throw new EditError("A key's place and look are numbers");
      if (k.aim.pitch < -89 || k.aim.pitch > 89) throw new EditError("A pitch is from -89 to 89 degrees");
      if (!isNumber(k.fov) || k.fov < FovRange[0] || k.fov > FovRange[1]) throw new EditError(`A lens is from ${FovRange[0]} to ${FovRange[1]} degrees`);
    }
    const ease = change.ease ?? was.ease;
    const along = change.along === null ? undefined : (change.along ?? was.along);
    // What a shot made from a clip remembers of it stays with the shot through every change.
    const from = (clip.shot as { from?: unknown } | undefined)?.from;
    return { ...t, clips: t.clips.map((c) => (c.id === clipId ? { ...c, shot: { ...tidyShot({ at, aim, fov, glide, keys, ease, along }), ...(from && typeof from === "object" ? { from } : {}) } } : c)) };
  });
  if (!found) throw new EditError("That clip is no longer in the scene");
  return { ...doc, tracks };
}

/** A clip's shot, for an edit. `own`: for an edit of keys by hand, which a shot that travels a path refuses. */
const theShot = (doc: SceneDoc, clipId: string, own = true): { clip: Clip; shot: Shot } => {
  for (const t of doc.tracks) {
    const clip = t.clips.find((c) => c.id === clipId);
    const shot = clip && shotOf(clip);
    if (clip && shot?.along && own) throw new EditError("This shot travels a path, which sets its keys. Choose No path under Travels to key it by hand");
    if (clip && shot && own && shotFrom(clip)?.follows) throw new EditError("This shot follows its clip's camera. Press Key It by Hand first");
    if (clip && shot) return { clip, shot };
    if (clip) throw new EditError("That clip has no shot yet");
  }
  throw new EditError("That clip is no longer in the scene");
};

/**
 * Moving shots: keys a view `into` seconds into a shot's clip. A key within `near` seconds of that
 * moment takes the view in its place; at the clip's start the view becomes the shot itself. A shot
 * that aims at an actor takes the place and the lens, and goes on aiming.
 */
export function keyShot(doc: SceneDoc, clipId: string, into: number, view: View, near = 1 / 30): SceneDoc {
  const { clip, shot } = theShot(doc, clipId);
  if (!isNumber(into) || into < -near || into > clip.length + near) throw new EditError("Put the playhead inside the shot to key it");
  const fov = clamp(view.fov, FovRange[0], FovRange[1]);
  const aim = { yaw: view.yaw, pitch: clamp(view.pitch, -89, 89) };
  if (into <= near) return setShot(doc, clipId, { at: view.at, fov, ...(aimsAtActor(shot.aim) ? {} : { aim }) });
  const keys = (shot.keys ?? []).filter((k) => Math.abs(k.t - into) > near);
  return setShot(doc, clipId, { keys: [...keys, { t: Math.min(into, clip.length), at: view.at, aim, fov }] });
}

/** Moving shots: changes one of a shot's later keys, by its place in time (0 is the first later key). What is not named stays. */
export function changeKey(doc: SceneDoc, clipId: string, index: number, change: { t?: number; at?: Partial<Place>; aim?: Partial<{ yaw: number; pitch: number }>; fov?: number }): SceneDoc {
  const { clip, shot } = theShot(doc, clipId);
  const was = shot.keys?.[index];
  if (!was) throw new EditError("That key is no longer in the shot");
  const t = change.t ?? was.t;
  if (isNumber(t) && t > clip.length + Near) throw new EditError(`A key is inside its shot (${tidy(clip.length, 100)} s)`);
  if (isNumber(t) && shot.keys!.some((k, i) => i !== index && Math.abs(k.t - t) < 1e-3)) throw new EditError("The shot has a key at that time already");
  const next: ShotKey = { t, at: { ...was.at, ...change.at }, aim: { ...was.aim, ...change.aim }, fov: change.fov ?? was.fov };
  return setShot(doc, clipId, { keys: shot.keys!.map((k, i) => (i === index ? next : k)) });
}

/** Moving shots: takes one of a shot's later keys out. */
export function removeKey(doc: SceneDoc, clipId: string, index: number): SceneDoc {
  const { shot } = theShot(doc, clipId);
  if (!shot.keys?.[index]) throw new EditError("That key is no longer in the shot");
  return setShot(doc, clipId, { keys: shot.keys.filter((_, i) => i !== index) });
}

/** The key a moment of a shot is at, within `near` seconds: -1 for the shot itself, at its start, else the later key's place; undefined between keys. */
export function keyAt(shot: Shot, into: number, near = 1 / 30): number | undefined {
  if (Math.abs(into) <= near) return -1;
  const i = (shot.keys ?? []).findIndex((k) => Math.abs(k.t - into) <= near);
  return i < 0 ? undefined : i;
}

// ---- Along a path ----

/** How many keys a second a travel along a path is worked out into. */
export const AlongRate = 5;

/**
 * A place on a path, `share` of its length along it (0 to 1), with the way the path goes there and,
 * where the path's points have facings, the facing blended between the nearest points with one on
 * either side (one alone where only one side has any).
 */
export function travel(path: TravelPath, share: number): { at: Place; ahead: { yaw: number; pitch: number }; look?: { yaw: number; pitch: number } } {
  const line = path.line;
  const far = (a: number[], b: number[]) => Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  // Each line place's distance from the path's start.
  const run: number[] = [0];
  for (let i = 1; i < line.length; i++) run.push(run[i - 1] + far(line[i - 1], line[i]));
  const total = run[run.length - 1] || 0;
  const d = clamp(share, 0, 1) * total;
  let i = run.findIndex((r) => r >= d - 1e-9);
  if (i < 1) i = 1;
  const a = line[i - 1];
  const b = line[i] ?? a;
  const span = run[i] - run[i - 1];
  const k = span > 1e-9 ? (d - run[i - 1]) / span : 0;
  const at = { x: a[0] + (b[0] - a[0]) * k, y: a[1] + (b[1] - a[1]) * k, z: a[2] + (b[2] - a[2]) * k };
  const ahead = lookAt({ x: a[0], y: a[1], z: a[2] }, { x: b[0], y: b[1], z: b[2] });
  // The path's own points are places of the line: each one's distance is its line place's.
  const marks = path.points.map((p) => {
    const n = line.findIndex((q) => far(q, p.at) < 1e-6);
    return { d: n < 0 ? 0 : run[n], look: p.look };
  });
  // Between the nearest points that have a facing, on either side: a point with none has no say, so
  // the look turns evenly past it (EDGEbuilder's own Fly along takes the one neighbour's facing
  // there, which snaps the look at such a point). With a facing on one side only, that facing.
  const before = [...marks].reverse().find((m) => m.look && m.d <= d + 1e-9);
  const after = marks.find((m) => m.look && m.d > d + 1e-9);
  let look: { yaw: number; pitch: number } | undefined;
  if (before?.look && after?.look) {
    const u = after.d - before.d > 1e-9 ? (d - before.d) / (after.d - before.d) : 0;
    const turn = ((after.look.yaw - before.look.yaw + 540) % 360) - 180;
    look = { yaw: norm(before.look.yaw + turn * u), pitch: before.look.pitch + (after.look.pitch - before.look.pitch) * u };
  } else look = before?.look ?? after?.look;
  return { at, ahead, ...(look ? { look } : {}) };
}

/** A shot's place and keys for its travel along a path, over a clip of a length: a key every fifth of a second, the ease in their places. */
function alongKeys(along: Along, path: TravelPath, length: number): { first: { at: Place; aim: { yaw: number; pitch: number } }; keys: Omit<ShotKey, "fov">[] } {
  const steps = Math.max(2, Math.round(length * AlongRate));
  // Travelling a path backwards looks along the way travelled, not the way the path was drawn.
  const back = along.to < along.from;
  const at = (n: number) => {
    const here = travel(path, along.from + (along.to - along.from) * eased(n / steps, along.ease));
    const ahead = back ? { yaw: norm(here.ahead.yaw + 180), pitch: -here.ahead.pitch || 0 } : here.ahead;
    const aim = along.look === "points" && here.look ? here.look : ahead;
    return { at: here.at, aim: { yaw: aim.yaw, pitch: clamp(aim.pitch, -89, 89) } };
  };
  return { first: at(0), keys: Array.from({ length: steps }, (_, n) => ({ t: ((n + 1) * length) / steps, ...at(n + 1) })) };
}

/**
 * Sets, changes or takes off a shot's travel along a path of the scene's set. `paths` are the set's,
 * from the scene's origin; the shot's place and keys are worked out from the path at once.
 */
export function setAlong(doc: SceneDoc, clipId: string, change: Partial<Omit<Along, "gone">> | null, paths: TravelPath[] | undefined): SceneDoc {
  const { shot } = theShot(doc, clipId, false);
  // Taken off: the shot stays where the travel started, with no keys.
  if (change === null) return shot.along ? setShot(doc, clipId, { along: null, keys: [], ease: "smooth" }) : doc;
  const next: Along = { path: change.path ?? shot.along?.path ?? "", from: change.from ?? shot.along?.from ?? 0, to: change.to ?? shot.along?.to ?? 1, look: change.look ?? shot.along?.look ?? "points", ease: change.ease ?? shot.along?.ease ?? "smooth" };
  if (!paths?.some((p) => p.id === next.path)) throw new EditError("That path is not in the scene's set");
  if (![next.from, next.to].every((n) => isNumber(n) && n >= 0 && n <= 1)) throw new EditError("A travel goes from 0 to 100 percent of the path");
  if (Math.abs(next.to - next.from) < 1e-6) throw new EditError("A travel needs somewhere to go: From and To are the same place");
  return bakeAlong(setShot(doc, clipId, { along: next }), paths);
}

/**
 * Works out every travelling shot's place and keys from the set's paths, again: after a clip's
 * length changed, or the set's path did. The same document comes back when nothing changes. With
 * no paths at hand (the set is not read) nothing is touched; a path that is gone from the set
 * leaves its shot the travel it had, and marks it.
 */
export function bakeAlong(doc: SceneDoc, paths: TravelPath[] | undefined): SceneDoc {
  if (!paths) return doc;
  let out = doc;
  for (const t of doc.tracks) {
    if (t.kind !== "camera") continue;
    for (const c of t.clips) {
      const shot = shotOf(c);
      if (!shot?.along) continue;
      const path = paths.find((p) => p.id === shot.along!.path);
      let next: SceneDoc;
      if (!path) next = shot.along.gone ? out : setShot(out, c.id, { along: { ...shot.along, gone: true } });
      else {
        const { first, keys } = alongKeys(shot.along, path, c.length);
        const { gone: _gone, ...along } = shot.along;
        next = setShot(out, c.id, { at: first.at, ...(aimsAtActor(shot.aim) ? {} : { aim: first.aim }), keys: keys.map((k) => ({ ...k, fov: shot.fov })), ease: "linear", along });
      }
      // Only a real change makes a new document: the page asks after every edit.
      const was = JSON.stringify(c.shot);
      const now = JSON.stringify(next.tracks.find((x) => x.id === t.id)?.clips.find((x) => x.id === c.id)?.shot);
      if (was !== now) out = next;
    }
  }
  return out;
}

// ---- Shot from the Clip ----

/** How many keys a second a shot made from a clip follows the clip's camera with. */
export const FollowRate = 10;

/** What a shot made from a clip remembers of it. */
export interface ShotFrom {
  /** The clip's id on its actor's lane, and where it started, what part it played and where its actor stood when the shot was made. */
  clip: string;
  start?: number;
  in?: number;
  speed?: number;
  x?: number;
  y?: number;
  yaw?: number;
  /** The times in the shot of the clip's own camera keys. */
  keys?: number[];
  /** The shot's keys follow the clip's camera, worked out ten a second: they are not made by hand until Key It by Hand. */
  follows?: boolean;
}

/** What a camera clip's shot remembers of the made clip it came from, when it came from one. */
export function shotFrom(clip: Clip): ShotFrom | undefined {
  const from = (clip.shot as { from?: ShotFrom } | undefined)?.from;
  return clip.kind === "camera" && from && typeof from === "object" && typeof from.clip === "string" ? from : undefined;
}

/**
 * Key It by Hand: a shot that follows its clip's camera keeps only the keys at the clip's own keys'
 * times, eased smoothly between them, and is keyed by hand from then on. Between keys its look is
 * then the keys' angles eased, which is not quite the clip's camera, whose look-at point is eased.
 */
export function ownKeys(doc: SceneDoc, clipId: string): SceneDoc {
  const { clip, shot } = theShot(doc, clipId, false);
  const from = shotFrom(clip);
  if (!from?.follows) return doc;
  const keep = (shot.keys ?? []).filter((k) => (from.keys ?? []).some((t) => Math.abs(t - k.t) < 0.002));
  const next = setShot(doc, clipId, { keys: keep, ease: "smooth" });
  const { follows: _follows, ...rest } = from;
  return { ...next, tracks: next.tracks.map((t) => ({ ...t, clips: t.clips.map((c) => (c.id === clipId ? { ...c, shot: { ...(c.shot as object), from: rest } } : c)) })) };
}

/** A made clip's own camera (`ClipCamera` in src/core/made.ts is one): keys in the clip's seconds, in the game's axes from the clip's root at its start. */
export interface ClipCam {
  glideIn: number;
  keys: { at: number; position: [number, number, number]; target: [number, number, number]; fov?: number }[];
}

/**
 * Moving shots: makes a shot on the camera track from the camera keyed on a made clip in REDcode,
 * over the clip's time on its actor's lane. The keys' places are around the clip's root: the
 * actor's mark puts them in the scene, once. Their times are the clip's own: the part the clip
 * plays (`in`, `speed`) sets when each comes, and one before the part or after the clip's first
 * time through is left out. The shot is the scene's own from then on (a copy); `from` on it
 * remembers what it was made from, so the editor can say when the clip has moved since. The
 * scene gets a camera track when it has none. A shot made from the same clip before is replaced.
 */
export function shotFromClip(doc: SceneDoc, clipId: string, camera: ClipCam): { doc: SceneDoc; id: string } {
  const found = findClip(doc, clipId);
  const play = found && playOf(found.clip);
  if (!found || !play || found.track.kind !== "actor") throw new EditError("Shot from the Clip is for an animation on an actor's track");
  if (!camera.keys.length) throw new EditError("That clip has no camera keyed in REDcode");
  const { clip, track } = found;
  const mark = markOf(doc, track.id);
  const r = (mark.yaw * Math.PI) / 180;
  // The clip's x is to its right and its y is forward; a turn of 0 faces Forward, 90 to the left.
  const place = (p: [number, number, number]): Place => ({ x: mark.x + p[0] * Math.cos(r) - p[1] * Math.sin(r), y: mark.y + p[0] * Math.sin(r) + p[1] * Math.cos(r), z: p[2] });
  const marks = camera.keys.map((k, n) => ({ at: k.at, from: place(k.position), to: place(k.target), fov: clamp(k.fov ?? camera.keys.slice(0, n).reverse().find((b) => b.fov !== undefined)?.fov ?? DefaultFov, FovRange[0], FovRange[1]) }));
  // Where the camera is at a moment of the clip's own time, by REDcode's rule: the place it stands
  // at and the POINT it looks at each ease from one key to the next (a smoothstep), held at the
  // ends. The look is worked out from the two, so between keys it is not the keys' angles eased:
  // close to a body the two differ by tens of degrees (seen by script on 2026-12-31).
  const viewAt = (s: number): View => {
    const one = (m: (typeof marks)[number]): View => ({ at: m.from, ...lookAt(m.from, m.to), fov: m.fov });
    if (s <= marks[0].at) return one(marks[0]);
    const last = marks[marks.length - 1];
    if (s >= last.at) return one(last);
    const i = marks.findIndex((k) => k.at > s);
    const a = marks[i - 1];
    const b = marks[i];
    const u = eased((s - a.at) / (b.at - a.at), "smooth");
    const l = (p: Place, q: Place): Place => ({ x: p.x + (q.x - p.x) * u, y: p.y + (q.y - p.y) * u, z: p.z + (q.z - p.z) * u });
    const at = l(a.from, b.from);
    return { at, ...lookAt(at, l(a.to, b.to)), fov: a.fov + (b.fov - a.fov) * u };
  };
  // The first time through the part played: a looping clip's later times through have no camera of their own.
  const once = Math.min(clip.length, (play.out - play.in) / play.speed);
  const first = viewAt(play.in);
  // The shot follows that motion: a key every tenth of a second, and one at each of the clip's own
  // keys, with an even speed between them (the ease is in their places). None after the clip's last
  // key: the camera holds there.
  const own = marks.map((k) => (k.at - play.in) / play.speed).filter((t) => t > Near && t <= once + Near);
  const end = Math.min(once, (marks[marks.length - 1].at - play.in) / play.speed);
  const times = [...own];
  for (let n = 1; n / FollowRate < end - Near; n++) if (!own.some((t) => Math.abs(t - n / FollowRate) < 0.02)) times.push(n / FollowRate);
  const keys: ShotKey[] = times
    .sort((a, b) => a - b)
    .map((t) => {
      const v = viewAt(play.in + t * play.speed);
      return { t, at: v.at, aim: { yaw: v.yaw, pitch: clamp(v.pitch, -89, 89) }, fov: v.fov };
    });
  // The camera track: the scene's own, or a new one.
  let next = doc;
  let lane = next.tracks.find((t) => t.kind === "camera");
  if (!lane) {
    next = addTrack(next, "camera");
    lane = next.tracks.find((t) => t.kind === "camera")!;
  }
  if (lane.lock) throw new EditError("The camera track is locked");
  // A shot made from this clip before gives way to the new one.
  const old = lane.clips.filter((c) => (c.shot as { from?: { clip?: string } } | undefined)?.from?.clip === clip.id).map((c) => c.id);
  if (!fits(lane, "camera", clip.start, clip.length, old)) throw new EditError("Another shot is in the way on the camera track, over the clip's time. Move or remove it first");
  const id = old[0] ?? nextClipId(next);
  // `keys`: the times of the clip's own keys in the shot, for the lane's diamonds and for Key It by Hand. `follows`: the keys are worked out, not made by hand.
  const from: ShotFrom = { clip: clip.id, start: clip.start, in: tidy(play.in), speed: tidy(play.speed), x: mark.x, y: mark.y, yaw: mark.yaw, keys: own.map((t) => tidy(t)), follows: true };
  const shot = { ...tidyShot({ at: first.at, aim: { yaw: first.yaw, pitch: clamp(first.pitch, -89, 89) }, fov: first.fov, glide: Math.min(camera.glideIn, clip.length), keys, ease: "linear" }), from };
  const made: Clip = { id, kind: "camera", start: clip.start, length: clip.length, name: `From ${clip.name ?? play.anim.name}`, shot };
  const laneId = lane.id;
  return { doc: { ...next, tracks: next.tracks.map((t) => (t.id === laneId ? { ...t, clips: [...t.clips.filter((c) => !old.includes(c.id)), made].sort((a, b) => a.start - b.start) } : t)) }, id };
}

/** Why a shot made from a clip no longer lines up with it, in words; undefined when it does, or was not made from one. */
export function driftOf(doc: SceneDoc, clip: Clip): string | undefined {
  const from = (clip.shot as { from?: { clip?: string; start?: number; in?: number; speed?: number; x?: number; y?: number; yaw?: number } } | undefined)?.from;
  if (clip.kind !== "camera" || !from?.clip) return undefined;
  const found = findClip(doc, from.clip);
  const play = found && playOf(found.clip);
  if (!found || !play) return "The clip this shot was made from is no longer in the scene.";
  const mark = markOf(doc, found.track.id);
  const why: string[] = [];
  if (Math.abs(found.clip.start - clip.start) > Near || Math.abs((from.start ?? clip.start) - found.clip.start) > Near) why.push("it starts at another time");
  if (Math.abs((from.in ?? 0) - play.in) > Near || Math.abs((from.speed ?? 1) - play.speed) > Near) why.push("it plays another part or at another speed");
  if (Math.abs((from.x ?? mark.x) - mark.x) > Near || Math.abs((from.y ?? mark.y) - mark.y) > Near || Math.abs((from.yaw ?? mark.yaw) - mark.yaw) > Near) why.push("its actor stands or faces elsewhere");
  return why.length ? `This shot was made from "${found.clip.name ?? play.anim.name}", and no longer lines up with it: ${why.join(", ")}. Press Shot from the Clip on that clip to make it anew.` : undefined;
}

/** What a shot's clip reads on the lane: its name, or "Shot 3" by its place on the track, with the lens. */
export function shotLabel(track: Track, clip: Clip, lens?: number): string {
  const s = shotOf(clip);
  const n = [...track.clips].sort((a, b) => a.start - b.start).findIndex((c) => c.id === clip.id) + 1;
  // `lens`: the lens at a moment of a moving shot, in place of its first key's.
  return `${clip.name ?? `Shot ${n}`}${s ? `  ${tidy(lens ?? s.fov, 10)}°` : ""}`;
}

/** What the game is told for a shot: from `t` to `end`, the camera's place and the way it looks, in the scene's own space. */
export interface ShotCue {
  t: number;
  end: number;
  at: Place;
  yaw: number;
  pitch: number;
  fov: number;
  glide: number;
  /** Moving shots: the later keys, `t` seconds from the shot's start, each a view worked out; and how the camera goes between them. Absent on a still shot. */
  keys?: { t: number; at: Place; yaw: number; pitch: number; fov: number }[];
  ease?: Ease;
  /** The clip the cue is from. */
  clip: string;
}

/** The shots of a scene, in time, and the notes: what the game will not show as the preview does. */
export function shotCues(doc: SceneDoc): { cues: ShotCue[]; notes: { clip: string; text: string }[] } {
  const track = cameraTrack(doc);
  const cues: ShotCue[] = [];
  const notes: { clip: string; text: string }[] = [];
  if (!track) return { cues, notes };
  const all = shots(doc);
  for (const c of all) {
    const s = shotOf(c)!;
    // A glide with no shot on before it starts at V's eyes: V's own body is in the way at its start.
    if (s.glide > 0 && !all.some((p) => p !== c && Math.abs(clipEnd(p) - c.start) < Near))
      notes.push({ clip: c.id, text: "This glide starts from V's own eyes, so the view passes through V's body on the way out: for about half a second V's clothes fill the bottom of the picture (seen in the game)." });
    const v = viewOfShot(doc, s);
    // Moving shots: the later keys the clip reaches. One past the clip's end is never reached, and said.
    const later = keyViews(doc, s).slice(1);
    const reached = later.filter((k) => k.t <= c.length + Near);
    const keys = reached.map((k) => ({ t: k.t, at: tidyPlace(k.view.at), yaw: tidy(k.view.yaw, 10), pitch: tidy(k.view.pitch, 10), fov: tidy(k.view.fov, 10) }));
    cues.push({ t: c.start, end: clipEnd(c), at: tidyPlace(v.at), yaw: tidy(v.yaw, 10), pitch: tidy(v.pitch, 10), fov: tidy(v.fov, 10), glide: s.glide, ...(keys.length ? { keys, ease: s.ease ?? "smooth" } : {}), clip: c.id });
    const drift = driftOf(doc, c);
    if (drift) notes.push({ clip: c.id, text: drift });
    // A shot made from a clip keeps time with the clip as the preview plays it. The game plays a
    // clip from its beginning at normal speed, whatever part the lane plays: the two then part.
    const made = shotFrom(c);
    const its = made && findClip(doc, made.clip);
    const part = its && playOf(its.clip);
    if (part && (part.in > Near || Math.abs(part.speed - 1) > Near))
      notes.push({ clip: c.id, text: `In the game this shot is out of step with its clip: the game plays "${its!.clip.name ?? part.anim.name}" from its beginning at normal speed, and the shot's camera keeps time with the part and the speed the lane plays${part.in > Near ? ` (it starts ${tidy(part.in, 100)} s into the clip's camera)` : ""}. Play the clip whole and at normal speed for a shot made from it.` });
    if (s.along?.gone) notes.push({ clip: c.id, text: "The path this shot travels is no longer in the scene's set: it keeps the travel it had. Choose a path again, or No path." });
    if (later.length > reached.length && !s.along) notes.push({ clip: c.id, text: `${later.length - reached.length === 1 ? "A key is" : `${later.length - reached.length} keys are`} past the clip's end and never reached. Make the clip longer, or move or remove the key.` });
    if (aimsAtActor(s.aim) && !aimedAt(doc, s)) notes.push({ clip: c.id, text: "The actor this shot aims at is no longer in the scene: it looks along Forward. Choose who it aims at again." });
    if (s.glide > 0) notes.push({ clip: c.id, text: `The glide (${s.glide} s) is the game's own blend from the view before: the preview shows a straight move, and the game's may look different.` });
    if (seesV(doc, s)) notes.push({ clip: c.id, text: "V's place at the scene's start is in this shot's frame: the game shows V's first person body, with no head. Frame V out, or keep it for V's hands or back." });
  }
  for (const c of track.clips) if (c.kind === "camera" && !shotOf(c)) notes.push({ clip: c.id, text: "Left out of the game: this clip has no shot yet. Use Shot from View." });
  return { cues, notes };
}
