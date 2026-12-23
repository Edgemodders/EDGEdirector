// Paths (src/paths.ts): an EDGEbuilder scene's `path` objects read into the world, the curve by
// EDGEbuilder's rule, and a set's paths from a scene's origin (src/set.ts). Made-up places.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import { bezier, lengthOf, lineOf, readPath, segmentsOf, type SetPath } from "../src/paths";
import { originOf, parseSet, stagePaths } from "../src/set";

const half = Math.SQRT1_2;
const near = (a: number[], b: number[], eps = 1e-6) => assert.ok(a.length === b.length && a.every((x, i) => Math.abs(x - b[i]) < eps), `${JSON.stringify(a)} is not ${JSON.stringify(b)}`);

const object = (more: object = {}) => ({
  id: "path_1",
  kind: "path",
  name: "Dolly along the bar",
  transform: { position: [100, 200, 20], rotation: [0, 0, 0, 1], scale: [1, 1, 1] },
  path: { closed: false, points: [{ position: [0, 0, 0], join: "smooth", facing: [0, 0, 0, 1] }, { position: [6, 0, 0], join: "corner" }, { position: [6, 8, 0.5], join: "corner" }] },
  ...more,
});

test("a path's points are put in the world by its object's place, turn and scale", () => {
  const p = readPath(object())!;
  assert.equal(p.name, "Dolly along the bar");
  assert.equal(p.closed, false);
  assert.deepEqual(p.points.map((x) => [x.at, x.join]), [[[100, 200, 20], "smooth"], [[106, 200, 20], "corner"], [[106, 208, 20.5], "corner"]]);
  assert.deepEqual(p.points[0].facing, [0, 0, 0, 1]);
  assert.equal(p.points[1].facing, undefined);
  // Turned a quarter about the up axis and made twice as long: x goes to y.
  const turned = readPath(object({ transform: { position: [100, 200, 20], rotation: [0, 0, half, half], scale: [2, 1, 1] } }))!;
  near(turned.points[1].at, [100, 212, 20]);
  near(turned.points[0].facing!, [0, 0, half, half]);
  // Not a path, or too short to be one.
  assert.equal(readPath({ id: "crate", kind: "mesh" }), undefined);
  assert.equal(readPath(object({ path: { points: [{ position: [0, 0, 0] }] } })), undefined);
  // A point with no join is smooth; a name that is missing is the id.
  const bare = readPath({ id: "p", kind: "path", path: { points: [{ position: [0, 0, 0] }, { position: [1, 0, 0] }] } })!;
  assert.deepEqual([bare.name, bare.points[0].join, bare.closed], ["p", "smooth", false]);
});

test("the curve: straight between corners, through every point, and closed when the path is", () => {
  const corners: SetPath = { id: "a", name: "a", closed: false, points: [{ at: [0, 0, 0], join: "corner" }, { at: [4, 0, 0], join: "corner" }, { at: [4, 3, 0], join: "corner" }] };
  assert.equal(segmentsOf(corners).length, 2);
  assert.deepEqual(lineOf(corners), [[0, 0, 0], [4, 0, 0], [4, 3, 0]]);
  assert.equal(lengthOf(lineOf(corners)), 7);
  // Closed: the last point joins the first.
  assert.equal(segmentsOf({ ...corners, closed: true }).length, 3);
  assert.equal(lengthOf(lineOf({ ...corners, closed: true })), 12);

  // Smooth points on one straight line give a straight curve of the same length.
  const line: SetPath = { id: "b", name: "b", closed: false, points: [0, 2, 4, 6].map((x) => ({ at: [x, 0, 0] as [number, number, number], join: "smooth" as const })) };
  for (const p of lineOf(line)) near([p[1], p[2]], [0, 0]);
  assert.ok(Math.abs(lengthOf(lineOf(line)) - 6) < 1e-6);

  // A smooth bend passes through its points, leaves the straight line between them, and is longer than the chord.
  const bend: SetPath = { id: "c", name: "c", closed: false, points: [{ at: [0, 0, 0], join: "smooth" }, { at: [4, 0, 0], join: "smooth" }, { at: [4, 4, 0], join: "smooth" }] };
  const [first, second] = segmentsOf(bend);
  near(bezier(first, 0), [0, 0, 0]);
  near(bezier(first, 1), [4, 0, 0]);
  near(bezier(second, 1), [4, 4, 0]);
  assert.ok(Math.abs(bezier(first, 0.5)[1]) > 0.01, "the first stretch does not bend");
  assert.ok(lengthOf(lineOf(bend)) > 8);
  // The handle at the middle point follows the line through its neighbours: (4,4) - (0,0).
  const out = [second.b1[0] - 4, second.b1[1] - 0];
  assert.ok(out[0] > 0 && Math.abs(out[0] - out[1]) < 1e-9, `the tangent is ${out}`);
  // Two points on one spot do not break it.
  assert.ok(lineOf({ ...bend, points: [bend.points[0], bend.points[0], bend.points[2]] }).every((p) => p.every(Number.isFinite)));
});

test("a set's paths are paths, not props, and are given from the scene's origin", () => {
  const scene = JSON.stringify({
    format: 3,
    name: "Bar",
    objects: [
      { id: "ana", kind: "npc", record: "Character.Ana", transform: { position: [100, 200, 20], rotation: [0, 0, 0, 1], scale: [1, 1, 1] } },
      object({ transform: { position: [101, 202, 21], rotation: [0, 0, 0, 1], scale: [1, 1, 1] } }),
      { id: "broken", kind: "path", path: { points: [] } },
    ],
  });
  const info = parseSet(scene);
  assert.deepEqual(info.props, []);
  assert.deepEqual(info.paths.map((p) => p.id), ["path_1"]);
  // The origin is the person's place; the path does not move it.
  assert.deepEqual(originOf(info), [100, 200, 20]);
  const [shown] = stagePaths(info);
  assert.equal(shown.name, "Dolly along the bar");
  assert.deepEqual(shown.points.map((p) => [p.at, p.corner]), [[[1, 2, 1], false], [[7, 2, 1], true], [[7, 10, 1.5], true]]);
  assert.deepEqual(shown.line[0], [1, 2, 1]);
  assert.deepEqual(shown.line[shown.line.length - 1], [7, 10, 1.5]);
  assert.ok(shown.length > 14 && shown.length < 14.1, `length ${shown.length}`);
  // A set with no path has none.
  assert.deepEqual(parseSet(JSON.stringify({ format: 2, name: "x", objects: [] })).paths, []);
});
