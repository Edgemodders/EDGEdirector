// Paths: an EDGEbuilder scene's `path` objects (its B3e, docs/paths.md in the EDGEbuilder repo), read
// for a scene on that set. A path is a row of points in the world, each smooth or a corner, open or
// closed, with an optional facing at a point. It is a place, as a pin is, not a track: clips that
// follow one come with the camera and the effects track (docs/design.md, "Paths, weapons and
// effects"). This file reads a path, draws its curve by EDGEbuilder's written rule, and measures it.
// Pure: no VS Code, no page, no files.

export type V3 = [number, number, number];
export type Quat = [number, number, number, number];

export interface PathPoint {
  /** In the world, metres. */
  at: V3;
  /** `smooth`: the path curves through the point. `corner`: it turns sharply. */
  join: "smooth" | "corner";
  /** Which way a camera faced when the point was set, in the world; absent when the point has none. */
  facing?: Quat;
}

/** One path of a set, its points in the world. */
export interface SetPath {
  id: string;
  name: string;
  closed: boolean;
  points: PathPoint[];
}

const num = (v: unknown): v is number => typeof v === "number" && Number.isFinite(v);
const v3 = (v: unknown, or: V3): V3 => (Array.isArray(v) && v.length >= 3 && v.slice(0, 3).every(num) ? [v[0], v[1], v[2]] : or);
const quat = (v: unknown): Quat | undefined => (Array.isArray(v) && v.length >= 4 && v.slice(0, 4).every(num) ? [v[0], v[1], v[2], v[3]] : undefined);

const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const dist = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);

/** A vector turned by a quaternion (x, y, z, w). */
function rotate(q: Quat, v: V3): V3 {
  const [x, y, z, w] = q;
  // t = 2 q × v; v' = v + w t + q × t
  const t: V3 = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])];
  return [v[0] + w * t[0] + (y * t[2] - z * t[1]), v[1] + w * t[1] + (z * t[0] - x * t[2]), v[2] + w * t[2] + (x * t[1] - y * t[0])];
}

/**
 * A point's facing as a turn and a pitch, as a mark and a shot have them: a turn of 0 looks north
 * (the game's +Y), 90 to the west; a pitch above 0 looks up. The facing is the way a camera looked.
 */
export function lookOfFacing(q: Quat): { yaw: number; pitch: number } {
  const f = rotate(q, [0, 1, 0]);
  const flat = Math.hypot(f[0], f[1]);
  const yaw = flat < 1e-9 ? 0 : (((Math.atan2(-f[0], f[1]) * 180) / Math.PI) % 360 + 360) % 360;
  return { yaw: Math.round(yaw * 10) / 10, pitch: Math.round(((Math.atan2(f[2], flat) * 180) / Math.PI) * 10) / 10 };
}

/** Two turns as one: `a` after `b`. */
function turns(a: Quat, b: Quat): Quat {
  const [ax, ay, az, aw] = a;
  const [bx, by, bz, bw] = b;
  return [aw * bx + ax * bw + ay * bz - az * by, aw * by - ax * bz + ay * bw + az * bx, aw * bz + ax * by - ay * bx + az * bw, aw * bw - ax * bx - ay * by - az * bz];
}

/**
 * A scene object of the kind `path` as a path in the world, or undefined when it is not one or has
 * fewer than two points. Its points are in the object's own space: the object's place, turn and
 * scale put them in the world.
 */
export function readPath(o: Record<string, unknown>): SetPath | undefined {
  if (o.kind !== "path" || typeof o.id !== "string" || !o.id) return undefined;
  const data = o.path as { closed?: unknown; points?: unknown } | undefined;
  if (!data || typeof data !== "object" || !Array.isArray(data.points)) return undefined;
  const t = (o.transform ?? {}) as Record<string, unknown>;
  const place = v3(t.position, [0, 0, 0]);
  const turn = quat(t.rotation) ?? [0, 0, 0, 1];
  const scale = v3(t.scale, [1, 1, 1]);
  const points: PathPoint[] = [];
  for (const p of data.points as Record<string, unknown>[]) {
    if (!p || typeof p !== "object") continue;
    const own = v3(p.position, [NaN, NaN, NaN]);
    if (!own.every(num)) continue;
    const facing = quat(p.facing);
    points.push({ at: add(place, rotate(turn, [own[0] * scale[0], own[1] * scale[1], own[2] * scale[2]])), join: p.join === "corner" ? "corner" : "smooth", ...(facing ? { facing: turns(turn, facing) } : {}) });
  }
  if (points.length < 2) return undefined;
  return { id: o.id, name: typeof o.name === "string" && o.name ? o.name : o.id, closed: data.closed === true, points };
}

/** One stretch of a path, from one point to the next: a cubic Bézier curve (a straight line between two corners). */
export interface Segment {
  p1: V3;
  b1: V3;
  b2: V3;
  p2: V3;
}

/**
 * A path's segments, by EDGEbuilder's rule: at a smooth point the handle follows the centripetal
 * Catmull-Rom tangent through its neighbours (alpha 0.5), so the curve passes through every point
 * with no loop or overshoot; at a corner the handle is the point itself. At an open path's end the
 * missing neighbour is the next point mirrored through the end.
 */
export function segmentsOf(path: Pick<SetPath, "points" | "closed">): Segment[] {
  const pts = path.points;
  const n = pts.length;
  if (n < 2) return [];
  // As EDGEbuilder's own code has it: two points cannot close.
  const closed = path.closed && n > 2;
  const at = (i: number): V3 | undefined => (closed ? pts[((i % n) + n) % n].at : i >= 0 && i < n ? pts[i].at : undefined);
  const out: Segment[] = [];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % n];
    const p1 = a.at;
    const p2 = b.at;
    const p0 = at(i - 1) ?? sub(mul(p1, 2), p2);
    const p3 = at(i + 2) ?? sub(mul(p2, 2), p1);
    const d1 = Math.sqrt(dist(p0, p1));
    const d2 = Math.sqrt(dist(p1, p2));
    const d3 = Math.sqrt(dist(p2, p3));
    // As EDGEbuilder's own code has it: two points on one spot make a stretch of no length (the handles
    // are the points), and a neighbour on the point's own spot gives a handle a third of the way along.
    const Tiny = 1e-6;
    let b1: V3 = p1;
    let b2: V3 = p2;
    if (d2 > Tiny) {
      if (a.join !== "corner") b1 = d1 > Tiny ? mul(add(sub(mul(p2, d1 * d1), mul(p0, d2 * d2)), mul(p1, 2 * d1 * d1 + 3 * d1 * d2 + d2 * d2)), 1 / (3 * d1 * (d1 + d2))) : add(p1, mul(sub(p2, p1), 1 / 3));
      if (b.join !== "corner") b2 = d3 > Tiny ? mul(add(sub(mul(p1, d3 * d3), mul(p3, d2 * d2)), mul(p2, 2 * d3 * d3 + 3 * d3 * d2 + d2 * d2)), 1 / (3 * d3 * (d3 + d2))) : add(p2, mul(sub(p1, p2), 1 / 3));
    }
    out.push({ p1, b1, b2, p2 });
  }
  return out;
}

/** A place on a segment, `u` from 0 to 1. */
export function bezier(s: Segment, u: number): V3 {
  const v = 1 - u;
  const a = v * v * v;
  const b = 3 * v * v * u;
  const c = 3 * v * u * u;
  const d = u * u * u;
  return [a * s.p1[0] + b * s.b1[0] + c * s.b2[0] + d * s.p2[0], a * s.p1[1] + b * s.b1[1] + c * s.b2[1] + d * s.p2[1], a * s.p1[2] + b * s.b1[2] + c * s.b2[2] + d * s.p2[2]];
}

/** The path as a line of places close enough to draw and to measure: `perSegment` steps on each curved stretch, the ends of a straight one. */
export function lineOf(path: Pick<SetPath, "points" | "closed">, perSegment = 24): V3[] {
  const segments = segmentsOf(path);
  if (!segments.length) return [];
  const out: V3[] = [segments[0].p1];
  for (const s of segments) {
    const straight = s.b1 === s.p1 && s.b2 === s.p2;
    const steps = straight ? 1 : Math.max(1, perSegment);
    for (let k = 1; k <= steps; k++) out.push(k === steps ? s.p2 : bezier(s, k / steps));
  }
  return out;
}

/** A line's length in metres. */
export function lengthOf(line: V3[]): number {
  let total = 0;
  for (let i = 1; i < line.length; i++) total += dist(line[i - 1], line[i]);
  return total;
}
