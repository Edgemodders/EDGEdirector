// D6c: the camera track's shots (src/shot.ts), their cues (src/cues.ts), and the player's camera
// steps against a stand-in (director/play.mjs). Made-up names and places; nothing is read from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import { turn } from "../director/camera";
import { Player, refusal } from "../director/play.mjs";
import { cuesOf, playable, type CueSheet } from "../src/cues";
import { addClip, addTrack, EditError, findClip, newDoc, pasteTrack, setActor, setMark, setPlace, trimClip, type SceneDoc } from "../src/doc";
import { addShotClip, cameraAt, lookAt, seesV, setShot, shotAt, shotCues, shotLabel, shotOf, widthFov, vView, type View } from "../src/shot";
import { clipTip } from "../src/tip";

const view = (more: Partial<View> = {}): View => ({ at: { x: 2, y: -4, z: 1.5 }, yaw: 30, pitch: -5, fov: 60, ...more });

/** A scene with a camera track `t1` and two shots: c1 from 1 s for 3 s, c2 from 4 s for 2 s. */
function filmed(): SceneDoc {
  let doc = addTrack(newDoc("Alley"), "camera");
  doc = addShotClip(doc, "t1", { start: 1, view: view() }).doc;
  doc = addShotClip(doc, "t1", { start: 4, length: 2, view: view({ at: { x: -3, y: 1, z: 2 }, yaw: 270, pitch: 0, fov: 35 }) }).doc;
  return doc;
}

test("a shot is a clip on the one camera track, made from a view", () => {
  const doc = filmed();
  assert.deepEqual(doc.tracks[0].clips.map((c) => [c.id, c.start, c.length]), [["c1", 1, 3], ["c2", 4, 2]]);
  assert.deepEqual(shotOf(doc.tracks[0].clips[0]), { at: { x: 2, y: -4, z: 1.5 }, aim: { yaw: 30, pitch: -5 }, fov: 60, glide: 0 });
  assert.throws(() => addTrack(doc, "camera"), /one camera track/);
  assert.throws(() => pasteTrack(doc, doc.tracks[0]), /one camera track/);
  // A third shot asked for inside the first lands after the shots that are in its way.
  assert.equal(findClip(addShotClip(doc, "t1", { start: 2, view: view() }).doc, "c3")!.clip.start, 6);
  assert.throws(() => addShotClip(addTrack(doc, "weather"), "t2", { start: 0, view: view() }), /camera track/);
  // A clip with no shot yet, and what it reads on the lane.
  const bare = addClip(doc, "t1", { start: 10, length: 1 });
  assert.equal(shotOf(findClip(bare.doc, bare.id)!.clip), undefined);
  assert.equal(shotLabel(doc.tracks[0], doc.tracks[0].clips[1]), "Shot 2  35°");
  assert.equal(shotAt(doc, 4.5)?.id, "c2");
  assert.equal(shotAt(doc, 0.5), undefined);
});

test("a shot's numbers are changed one at a time, and its rules hold", () => {
  let doc = filmed();
  doc = setShot(doc, "c1", { at: { z: 3 }, fov: 80 });
  assert.deepEqual(shotOf(findClip(doc, "c1")!.clip), { at: { x: 2, y: -4, z: 3 }, aim: { yaw: 30, pitch: -5 }, fov: 80, glide: 0 });
  doc = setShot(doc, "c2", { glide: 1.5 });
  assert.equal(shotOf(findClip(doc, "c2")!.clip)!.glide, 1.5);
  assert.throws(() => setShot(doc, "c2", { glide: 2.5 }), /not longer than its shot/);
  assert.throws(() => setShot(doc, "c1", { fov: 5 }), /lens is from 10 to 120/);
  assert.throws(() => setShot(doc, "c1", { aim: { pitch: 95 } }), /pitch/);
  assert.throws(() => setShot(doc, "c1", { aim: { track: "t1" } }), /actor's track/);
  assert.throws(() => setShot(doc, "nope", { fov: 50 }), EditError);
  // A clip cut shorter than its glide: the glide is as long as the clip.
  const cut = trimClip(doc, "c2", "end", 5);
  assert.equal(shotOf(findClip(cut, "c2")!.clip)!.glide, 1);
});

test("a shot aims at an actor's mark, and follows it", () => {
  let doc = addTrack(filmed(), "actor");
  doc = setActor(doc, "t2", { record: "Character.Ana", name: "Ana", rig: "w.rig" });
  doc = setMark(doc, "t2", { x: 2, y: 0 });
  doc = setShot(doc, "c1", { aim: { track: "t2" } });
  assert.deepEqual(shotOf(findClip(doc, "c1")!.clip)!.aim, { track: "t2", height: 1.6 });
  // From 2, -4 at 1.5 m up to 2, 0 at 1.6 m: straight Forward, a little up.
  const cue = shotCues(doc).cues[0];
  assert.deepEqual([cue.yaw, cue.pitch], [0, 1.4]);
  // The actor steps to the left: the shot turns that way (a turn to the left is above 0).
  assert.equal(shotCues(setMark(doc, "t2", { x: -2 })).cues[0].yaw, 45);
  assert.equal(clipTip(doc, doc.tracks[0], doc.tracks[0].clips[0]).facts.find((f) => f[0] === "Aims at")?.[1], "Ana");
  // Back to its own angles: the way it looks now is kept.
  const own = setShot(doc, "c1", { aim: { yaw: undefined } });
  assert.deepEqual(shotOf(findClip(own, "c1")!.clip)!.aim, { yaw: 0, pitch: 1.4 });
  // The actor's track is gone: the shot says so, and looks Forward.
  const gone = { ...doc, tracks: doc.tracks.filter((t) => t.id !== "t2") };
  assert.match(shotCues(gone).notes.map((n) => n.text).join(" "), /no longer in the scene/);
  assert.deepEqual(lookAt({ x: 0, y: 0, z: 1 }, { x: 0, y: -3, z: 1 }), { yaw: 180, pitch: 0 });
});

test("through the camera: the shot under the playhead, V's view in a gap, and a straight glide", () => {
  let doc = filmed();
  // In front of V: a gap shows V's own view, from the viewpoint at eye height.
  assert.deepEqual(vView(doc), { at: { x: 0, y: -3, z: 1.7 }, yaw: 0, pitch: 0, fov: 51 });
  assert.equal(cameraAt(doc, 0.5)?.clip, undefined);
  assert.deepEqual(cameraAt(doc, 0.5)?.at, { x: 0, y: -3, z: 1.7 });
  assert.equal(cameraAt(doc, 2)?.clip, "c1");
  // c2 glides in over 1 s from c1, which ends where it starts: half way at 4.5 s.
  doc = setShot(doc, "c2", { glide: 1 });
  const mid = cameraAt(doc, 4.5)!;
  assert.deepEqual([mid.clip, mid.gliding, mid.at, mid.fov], ["c2", 0.5, { x: -0.5, y: -1.5, z: 1.75 }, 47.5]);
  // The turn goes the short way round: from 30 to 270 is back through 0.
  assert.equal(mid.yaw, 330);
  assert.equal(cameraAt(doc, 5.2)?.gliding, undefined);
  // c1 glides in from V's view, since no shot is on before it.
  doc = setShot(doc, "c1", { glide: 2 });
  assert.deepEqual(cameraAt(doc, 2)!.at, { x: 1, y: -3.5, z: 1.6 });
  // At a place of its own, where V stands is not known.
  const placed = setPlace(doc, { at: [10, 20, 3], yaw: 0 });
  assert.equal(cameraAt(placed, 0.5), undefined);
  assert.equal(cameraAt(placed, 1.5)?.gliding, undefined);
  // The lens is the angle over the picture's height; across a 16:9 picture's width it is wider.
  assert.ok(Math.abs(widthFov(36) - 60.02) < 0.01);
});

test("the cue sheet has the shots, and the notes say what the game shows", () => {
  let doc = filmed();
  doc = setShot(doc, "c2", { glide: 1 });
  const { sheet, notes } = cuesOf(doc);
  assert.deepEqual(sheet.shots, [
    { t: 1, end: 4, at: { x: 2, y: -4, z: 1.5 }, yaw: 30, pitch: -5, fov: 60, glide: 0 },
    { t: 4, end: 6, at: { x: -3, y: 1, z: 2 }, yaw: 270, pitch: 0, fov: 35, glide: 1 },
  ]);
  // A scene with only shots plays.
  assert.ok(playable(sheet));
  assert.equal(refusal(sheet), undefined);
  // The first shot, 60° over the height, is wide enough across to have V's starting place in its frame.
  assert.deepEqual(notes.map((n) => [n.kind, n.clip, n.text.slice(0, 9)]), [["shot", "c1", "V's place"], ["shot", "c2", "The glide"]]);
  // A glide with no shot on before it starts at V's eyes, and says that V's body is in the way.
  assert.match(cuesOf(setShot(doc, "c1", { glide: 1 })).notes.map((n) => n.text).join(" "), /starts from V's own eyes/);
  assert.doesNotMatch(notes.map((n) => n.text).join(" "), /V's own eyes/);
  // A shot from behind V, looking Forward, has V in its frame; one that looks away has not.
  const behind = setShot(doc, "c1", { at: { x: 0, y: -6, z: 1.7 }, aim: { yaw: 0, pitch: 0 } });
  assert.ok(seesV(behind, shotOf(findClip(behind, "c1")!.clip)!));
  assert.match(cuesOf(behind).notes.map((n) => n.text).join(" "), /no head/);
  const away = setShot(doc, "c1", { at: { x: 0, y: -6, z: 1.7 }, aim: { yaw: 180, pitch: 0 } });
  assert.ok(!seesV(away, shotOf(findClip(away, "c1")!.clip)!));
  // A muted camera track plays no shot; a clip with no shot is said.
  assert.equal(cuesOf({ ...doc, tracks: doc.tracks.map((t) => ({ ...t, mute: true })) }).sheet.shots, undefined);
  assert.match(cuesOf(addClip(doc, "t1", { start: 10, length: 1 }).doc).notes.map((n) => n.text).join(" "), /no shot yet/);
  assert.match(clipTip(doc, doc.tracks[0], doc.tracks[0].clips[1]).facts.map((f) => f.join(" ")).join("; "), /Lens 35°.*Arrives Glides in over 1 s/);
});

// ---- the player's camera steps ----

const V = { x: 100, y: 200, z: 5, fx: 0, fy: 1 };
const soon = (ms: number) => new Promise((r) => setTimeout(r, ms));

function rig(fail: Record<string, string> = {}) {
  const calls: [string, ...unknown[]][] = [];
  const note = async <T>(name: string, args: unknown[], answer: T): Promise<T> => {
    calls.push([name, ...args]);
    if (fail[name]) throw new Error(fail[name]);
    return answer;
  };
  const cameras = {
    make: (name: string, position: unknown) => note("make", [name, position], { name }),
    aim: (cam: { name: string }, position: unknown, yaw: number, pitch: number, fov: number) => note("aim", [cam.name, position, yaw, pitch, fov], undefined),
    on: (cam: { name: string }, blend: number) => note("on", [cam.name, blend], undefined),
    toV: (blend: number) => note("toV", [blend], undefined),
    off: (cam: { name: string }) => note("off", [cam.name], undefined),
    remove: (cam: { name: string }) => note("remove", [cam.name], true),
  };
  const world = { remove: async () => true, unload: async () => 1, resetWeather: async () => undefined };
  return { cameras, world, calls, names: () => calls.map((c) => (c[0] === "on" || c[0] === "aim" || c[0] === "off" || c[0] === "remove" || c[0] === "make" ? `${c[0]} ${String(c[1]).slice(-1)}` : c[0])) };
}

const shots = (list: NonNullable<CueSheet["shots"]>, length: number, more: Partial<CueSheet> = {}): CueSheet => ({ cues: 1, scene: "Alley", length, anchor: { mode: "player", distance: 3 } as CueSheet["anchor"], cast: [], timeline: [], shots: list, ...more });
const shot = (t: number, end: number, glide = 0) => ({ t, end, at: { x: 1, y: 2, z: 1.5 }, yaw: 90, pitch: -10, fov: 40, glide });

test("the player cuts to each shot on its time, glides, and gives the view back to V", async () => {
  const r = rig();
  const player = new Player({ world: r.world, cameras: r.cameras, player: async () => V, warmMs: 1, leadMs: 5 });
  // A shot from 0.02 s, a second that glides in where the first ends, then a gap to the scene's end.
  const s = await player.play({ id: "p", sheet: shots([shot(0.02, 0.06), shot(0.06, 0.1, 0.03)], 0.16) });
  assert.equal(s.state, "playing");
  // Two cameras, made at the scene's origin: 3 m ahead of V.
  assert.deepEqual(r.calls.filter((c) => c[0] === "make").map((c) => c[2]), [{ x: 100, y: 203, z: 6.6 }, { x: 100, y: 203, z: 6.6 }]);
  await soon(220);
  // The lens and place before each camera goes on; the two take turns; the second arrives by the game's blend.
  assert.deepEqual(r.names(), ["make 1", "make 2", "aim 1", "on 1", "aim 2", "on 2", "toV", "off 1", "off 2"]);
  // In the world: 1 m right (east) and 2 m forward (north) of the origin, 1.5 m up; V faces north, so a turn of 90 is 90.
  assert.deepEqual(r.calls.find((c) => c[0] === "aim"), ["aim", "edgedirector_camera_1", { x: 101, y: 205, z: 6.5 }, 90, -10, 40]);
  assert.deepEqual(r.calls.filter((c) => c[0] === "on").map((c) => c[2]), [0, 0.03]);
  assert.equal(player.state().state, "ended");
  await player.stop();
  assert.deepEqual(r.names().slice(-2), ["remove 1", "remove 2"]);
});

test("a play from inside a shot cuts to it; Stop gives the view back first", async () => {
  const r = rig();
  const player = new Player({ world: r.world, cameras: r.cameras, player: async () => V, warmMs: 1, leadMs: 2 });
  // From 5 s, inside a shot that would have glided in: it goes on as a cut.
  await player.play({ id: "p", from: 5, sheet: shots([shot(1, 30, 2)], 30) });
  await soon(30);
  assert.deepEqual(r.names(), ["make 1", "make 2", "aim 1", "on 1"]);
  assert.equal(r.calls.find((c) => c[0] === "on")![2], 0);
  // Pause and Resume leave the shot that is on as it is.
  assert.ok(await player.pause());
  assert.ok(player.resume());
  await soon(20);
  assert.equal(r.names().length, 4);
  // A seek into a gap gives the view back; one back into the shot cuts to it with the other camera.
  await player.seek(0);
  await soon(20);
  assert.deepEqual(r.names().slice(4), ["toV", "off 1", "off 2"]);
  await player.seek(10);
  await soon(20);
  assert.deepEqual(r.names().slice(7), ["aim 1", "on 1"]);
  await player.stop();
  assert.deepEqual(r.names().slice(9), ["toV", "off 1", "off 2", "remove 1", "remove 2"]);
});

test("a camera that cannot be made, and a player with none, leave the shots out with a note", async () => {
  const bad = rig({ make: "no such template" });
  const sheet = shots([shot(0, 1)], 1, { weather: [{ t: 0, state: "Rain", blend: 1 }] });
  const world = { ...bad.world, setWeather: async () => ({ applied: true }) };
  const s = await new Player({ world, cameras: bad.cameras, player: async () => V, warmMs: 1, leadMs: 1 }).play({ id: "p", sheet });
  assert.equal(s.state, "playing");
  assert.match((s.notes ?? []).join(" "), /shots are left out: a camera could not be made: no such template/);
  const none = await new Player({ world, player: async () => V, warmMs: 1, leadMs: 1 }).play({ id: "q", sheet });
  assert.match((none.notes ?? []).join(" "), /has no camera/);
});

test("a camera's turn: about the vertical, then up or down about its own side", () => {
  const close = (a: number, b: number) => assert.ok(Math.abs(a - b) < 1e-9, `${a} is not ${b}`);
  const level = turn(90, 0);
  close(level.i, 0);
  close(level.j, 0);
  close(level.k, Math.SQRT1_2);
  close(level.r, Math.SQRT1_2);
  // Looking down has a pitch below 0: the spike's "tilted 20 down" was its quaternion for -20.
  const down = turn(0, -20);
  close(down.i, Math.sin((-10 * Math.PI) / 180));
  close(down.k, 0);
});
