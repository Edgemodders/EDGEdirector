// D6c: the camera track's shots (src/shot.ts), their cues (src/cues.ts), and the player's camera
// steps against a stand-in (director/play.mjs). Made-up names and places; nothing is read from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import { turn } from "../director/camera";
import { Player, refusal, viewAtKeys } from "../director/play.mjs";
import { cuesOf, playable, type CueSheet } from "../src/cues";
import { addAnimClip, addClip, addTrack, EditError, findClip, newDoc, pasteTrack, setActor, setMark, setPlace, setPlay, trimClip, type SceneDoc } from "../src/doc";
import { cameraOf } from "../src/core/made";
import { addShotClip, bakeAlong, cameraAt, changeKey, driftOf, ownKeys, setAlong, shotFrom, shotFromClip, travel, type TravelPath, keyAt, keyShot, lookAt, moveAt, removeKey, seesV, setShot, shotAt, shotCues, shotLabel, shotOf, widthFov, vView, type View } from "../src/shot";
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

test("a moving shot: keys after its start, eased between, and held at the ends", () => {
  let doc = filmed();
  // A key 2 s into the first shot (3 s long): 4 m further forward, turned to 90, a longer lens.
  doc = keyShot(doc, "c1", 2, { at: { x: 2, y: 0, z: 1.5 }, yaw: 90, pitch: -5, fov: 30 });
  const shot = () => shotOf(findClip(doc, "c1")!.clip)!;
  assert.deepEqual(shot().keys, [{ t: 2, at: { x: 2, y: 0, z: 1.5 }, aim: { yaw: 90, pitch: -5 }, fov: 30 }]);
  // Smooth by default: half way in time is half way there, a quarter of the time is less than a quarter.
  assert.deepEqual(moveAt(doc, shot(), 1), { at: { x: 2, y: -2, z: 1.5 }, yaw: 60, pitch: -5, fov: 45 });
  assert.equal(moveAt(doc, shot(), 0.5).at.y, -4 + 4 * 0.15625);
  assert.equal(moveAt(doc, shot(), 2.5).at.y, 0);
  assert.equal(moveAt(doc, shot(), -1).at.y, -4);
  assert.equal(cameraAt(doc, 2)?.at.y, -2);
  // Linear: a quarter of the time is a quarter of the way.
  assert.equal(moveAt(setShot(doc, "c1", { ease: "linear" }), shotOf(findClip(setShot(doc, "c1", { ease: "linear" }), "c1")!.clip)!, 0.5).at.y, -3);
  // A key again within a frame of one takes its place; at the clip's start it changes the shot itself and keeps the keys.
  doc = keyShot(doc, "c1", 2.01, { at: { x: 3, y: 0, z: 1.5 }, yaw: 90, pitch: 0, fov: 30 });
  assert.deepEqual(shot().keys!.map((k) => [k.t, k.at.x]), [[2.01, 3]]);
  doc = keyShot(doc, "c1", 0, { at: { x: 1, y: -4, z: 1.5 }, yaw: 30, pitch: -5, fov: 60 });
  assert.deepEqual([shot().at.x, shot().keys!.length], [1, 1]);
  // The shot's own fields change without losing the keys.
  assert.equal(shotOf(findClip(setShot(doc, "c1", { glide: 1 }), "c1")!.clip)!.keys!.length, 1);
  // Which key a moment is at: the shot itself, a later key, or none between.
  assert.deepEqual([keyAt(shot(), 0), keyAt(shot(), 2.02), keyAt(shot(), 1)], [-1, 0, undefined]);
  // A key is moved in time, changed, and taken out.
  doc = changeKey(doc, "c1", 0, { t: 2.5, fov: 20 });
  assert.deepEqual([shot().keys![0].t, shot().keys![0].fov], [2.5, 20]);
  assert.throws(() => changeKey(doc, "c1", 0, { t: 4 }), /inside its shot/);
  assert.throws(() => changeKey(doc, "c1", 3, { fov: 20 }), /no longer in the shot/);
  assert.throws(() => keyShot(doc, "c1", 9, view()), /inside the shot/);
  // The cue sheet has the later keys as views, and a key the clip no longer reaches is left out and said.
  assert.deepEqual(cuesOf(doc).sheet.shots![0].keys, [{ t: 2.5, at: { x: 3, y: 0, z: 1.5 }, yaw: 90, pitch: 0, fov: 20 }]);
  assert.equal(cuesOf(doc).sheet.shots![0].ease, "smooth");
  assert.equal(cuesOf(doc).sheet.shots![1].keys, undefined);
  const short = cuesOf(trimClip(doc, "c1", "end", 3));
  assert.equal(short.sheet.shots![0].keys, undefined);
  assert.match(short.notes.map((n) => n.text).join(" "), /A key is past the clip's end/);
  doc = removeKey(doc, "c1", 0);
  assert.equal(shot().keys, undefined);
  // A shot that aims at an actor goes on aiming at every key: only its place and lens are keyed.
  let aimed = setActor(addTrack(filmed(), "actor"), "t2", { record: "Character.Ana", name: "Ana", rig: "w.rig" });
  aimed = setShot(setMark(aimed, "t2", { x: 0, y: 0 }), "c1", { at: { x: 0, y: -4, z: 1.6 }, aim: { track: "t2" } });
  aimed = keyShot(aimed, "c1", 2, { at: { x: 4, y: 0, z: 1.6 }, yaw: 0, pitch: 0, fov: 60 });
  assert.deepEqual(cuesOf(aimed).sheet.shots![0].keys!.map((k) => [k.yaw, k.pitch]), [[90, 0]]);
  // The game app's rule is the editor's: the same place half way.
  const cue = cuesOf(keyShot(filmed(), "c1", 2, { at: { x: 2, y: 0, z: 1.5 }, yaw: 90, pitch: -5, fov: 30 })).sheet.shots![0];
  assert.deepEqual(viewAtKeys(cue, 1), { at: { x: 2, y: -2, z: 1.5 }, yaw: 60, pitch: -5, fov: 45 });
  assert.equal(viewAtKeys(cue, 5).fov, 30);
});

test("a shot travels a path of the set: its place and keys are worked out from the path", () => {
  // A straight path 10 m to the right at 1.5 m, drawn with a camera that faced Forward at its start and to the left at its end.
  const rail: TravelPath = { id: "rail", name: "Rail", length: 10, points: [{ at: [0, 0, 1.5], look: { yaw: 0, pitch: 0 } }, { at: [10, 0, 1.5], look: { yaw: 90, pitch: -10 } }], line: [[0, 0, 1.5], [5, 0, 1.5], [10, 0, 1.5]] };
  const bare: TravelPath = { ...rail, id: "bare", points: rail.points.map((p) => ({ at: p.at })) };
  // Half way: 5 m along, the facings blended; the way the path goes is to the right, a turn of 270.
  assert.deepEqual(travel(rail, 0.5), { at: { x: 5, y: 0, z: 1.5 }, ahead: { yaw: 270, pitch: 0 }, look: { yaw: 45, pitch: -5 } });
  assert.equal(travel(bare, 0.5).look, undefined);
  // A point in the middle with no facing has no say: the look turns evenly past it, with no snap there.
  const mid: TravelPath = { ...rail, points: [rail.points[0], { at: [5, 0, 1.5] }, rail.points[1]] };
  assert.deepEqual([travel(mid, 0.25).look, travel(mid, 0.5).look, travel(mid, 0.75).look], [{ yaw: 22.5, pitch: -2.5 }, { yaw: 45, pitch: -5 }, { yaw: 67.5, pitch: -7.5 }]);
  // A facing on one side only: that facing.
  const one: TravelPath = { ...rail, points: [{ at: [0, 0, 1.5] }, rail.points[1]] };
  assert.deepEqual(travel(one, 0.2).look, { yaw: 90, pitch: -10 });
  assert.deepEqual(travel(rail, 2).at, { x: 10, y: 0, z: 1.5 });
  // The second shot (2 s long) travels it, at an even speed: 10 keys, one every fifth of a second.
  let doc = setAlong(filmed(), "c2", { path: "rail", ease: "linear" }, [rail, bare]);
  const shot = () => shotOf(findClip(doc, "c2")!.clip)!;
  assert.deepEqual([shot().at, shot().aim, shot().ease], [{ x: 0, y: 0, z: 1.5 }, { yaw: 0, pitch: 0 }, "linear"]);
  assert.deepEqual(shot().keys!.map((k) => [k.t, k.at.x]), [[0.2, 1], [0.4, 2], [0.6, 3], [0.8, 4], [1, 5], [1.2, 6], [1.4, 7], [1.6, 8], [1.8, 9], [2, 10]]);
  assert.deepEqual(shot().keys![9].aim, { yaw: 90, pitch: -10 });
  assert.deepEqual(shot().along, { path: "rail", from: 0, to: 1, look: "points", ease: "linear" });
  assert.equal(shot().keys!.every((k) => k.fov === 35), true);
  // Through the camera at half its time it is half way; the cue sheet has the keys.
  assert.deepEqual(cameraAt(doc, 5)!.at, { x: 5, y: 0, z: 1.5 });
  assert.equal(cuesOf(doc).sheet.shots![1].keys!.length, 10);
  // Smooth: the same places, eased in time. Looking along the path; backwards looks the way it travels.
  doc = setAlong(doc, "c2", { ease: "smooth", look: "ahead" }, [rail]);
  assert.deepEqual([shot().keys![0].at.x, shot().keys![4].at.x, shot().keys![0].aim.yaw], [0.28, 5, 270]);
  doc = setAlong(doc, "c2", { from: 1, to: 0.5 }, [rail]);
  assert.deepEqual([shot().at.x, shot().keys![9].at.x, shot().aim], [10, 5, { yaw: 90, pitch: 0 }]);
  // A path with no facings looks along the path, though the shot asks for the points' facings.
  doc = setAlong(doc, "c2", { path: "bare", from: 0, to: 1, look: "points" }, [rail, bare]);
  assert.deepEqual(shot().aim, { yaw: 270, pitch: 0 });
  // Its keys are not made by hand, and the same document comes back when nothing has changed.
  assert.throws(() => keyShot(doc, "c2", 1, view()), /travels a path/);
  assert.equal(bakeAlong(doc, [rail, bare]), doc);
  assert.equal(bakeAlong(doc, undefined), doc);
  // The clip made longer: more keys, the end still at the path's end. A new lens: every key has it.
  const longer = bakeAlong(trimClip(doc, "c2", "end", 8), [bare]);
  assert.deepEqual([shotOf(findClip(longer, "c2")!.clip)!.keys!.length, shotOf(findClip(longer, "c2")!.clip)!.keys![19].at.x], [20, 10]);
  assert.equal(shotOf(findClip(bakeAlong(setShot(doc, "c2", { fov: 20 }), [bare]), "c2")!.clip)!.keys![3].fov, 20);
  // The path gone from the set: the shot keeps its travel and says so; back in the set, it is worked out again.
  const gone = bakeAlong(doc, [rail]);
  assert.equal(shotOf(findClip(gone, "c2")!.clip)!.along!.gone, true);
  assert.equal(shotOf(findClip(gone, "c2")!.clip)!.keys!.length, 10);
  assert.match(cuesOf(gone).notes.map((n) => n.text).join(" "), /no longer in the scene's set/);
  assert.equal(shotOf(findClip(bakeAlong(gone, [bare]), "c2")!.clip)!.along!.gone, undefined);
  // What is refused, and taking the path off: the shot stays where the travel started, still.
  assert.throws(() => setAlong(doc, "c2", { path: "nope" }, [rail]), /not in the scene's set/);
  assert.throws(() => setAlong(doc, "c2", { from: 0.4, to: 0.4 }, [bare]), /somewhere to go/);
  const off = setAlong(doc, "c2", null, [bare]);
  assert.deepEqual([shotOf(findClip(off, "c2")!.clip)!.along, shotOf(findClip(off, "c2")!.clip)!.keys, shotOf(findClip(off, "c2")!.clip)!.at.x], [undefined, undefined, 0]);
  // A shot that aims at an actor travels and goes on aiming: the keys' own looks are not used.
  let aimed = setActor(addTrack(filmed(), "actor"), "t2", { record: "Character.Ana", name: "Ana", rig: "w.rig" });
  aimed = setAlong(setShot(setMark(aimed, "t2", { x: 5, y: 5 }), "c2", { aim: { track: "t2" } }), "c2", { path: "rail" }, [rail]);
  assert.deepEqual(shotOf(findClip(aimed, "c2")!.clip)!.aim, { track: "t2", height: 1.6 });
  assert.equal(cuesOf(aimed).sheet.shots![1].keys![9].yaw, 45);
});

test("Shot from the Clip: a made clip's REDcode camera becomes a shot over the clip's time", () => {
  // The record's camera: REDcode's applied one as it is (the game's axes), else its shot step turned from the view's axes.
  const applied = cameraOf({ actionCamera: { glideIn: 0.2, glideOut: 0.25, keys: [{ at: 2, position: [1, -3, 1.5], target: [0, 0, 1.5], fov: 30 }, { at: 0, position: [0, -3, 1.5], target: [0, 0, 1.5], fov: 50 }] } })!;
  assert.deepEqual(applied.keys.map((k) => [k.at, k.position, k.fov]), [[0, [0, -3, 1.5], 50], [2, [1, -3, 1.5], 30]]);
  assert.equal(applied.glideIn, 0.2);
  assert.deepEqual(cameraOf({ edits: [{ step: "anim" }, { step: "shot", keys: [{ at: 0, position: [1, 1.5, 3], target: [0, 1.5, 0] }] }] })!.keys[0], { at: 0, position: [1, -3, 1.5], target: [0, 0, 1.5] });
  assert.equal(cameraOf({ edits: [{ step: "move" }] }), undefined);
  // A scene with one actor who faces Forward at 2 m right, and a made clip of 4 s from 1 s on their lane.
  let doc = setActor(addTrack(newDoc("Alley"), "actor"), "t1", { record: "Character.Ana", name: "Ana", rig: "w.rig" });
  doc = setMark(doc, "t1", { x: 2, y: 0, yaw: 0 });
  doc = addAnimClip(doc, "t1", { id: "made-1", name: "wave", rig: "w.rig", seconds: 4 }, 1).doc;
  const got = shotFromClip(doc, "c1", applied);
  const cam = got.doc.tracks.find((t) => t.kind === "camera")!;
  // A camera track was made; the shot spans the clip, is named for it, and glides in as REDcode's does.
  assert.deepEqual(cam.clips.map((c) => [c.id, c.start, c.length, c.name]), [[got.id, 1, 4, "From wave"]]);
  const shot = shotOf(cam.clips[0])!;
  // 3 m behind the actor (who stands 2 m right), looking at them; then a metre to their right 2 s in, with a longer lens.
  assert.deepEqual([shot.at, shot.aim, shot.fov, shot.glide], [{ x: 2, y: -3, z: 1.5 }, { yaw: 0, pitch: 0 }, 50, 0.2]);
  // It follows the clip's camera: a key every tenth of a second up to the clip's last key, an even speed between them.
  assert.deepEqual([shot.keys!.length, shot.ease, shot.keys![19].t, shot.keys![19].at, shot.keys![19].fov, shot.keys![19].aim.yaw], [20, "linear", 2, { x: 3, y: -3, z: 1.5 }, 30, 18.4]);
  assert.deepEqual(shotFrom(cam.clips[0]), { clip: "c1", start: 1, in: 0, speed: 1, x: 2, y: 0, yaw: 0, keys: [2], follows: true });
  // Half way in time the camera is half way there, and looks at the point the clip's camera looks at (the actor,
  // 9.5 degrees off Forward from there), which is not the two keys' angles eased (9.2).
  assert.deepEqual([shot.keys![9].t, shot.keys![9].at.x, shot.keys![9].aim.yaw, shot.keys![9].fov], [1, 2.5, 9.5, 40]);
  assert.equal(driftOf(got.doc, cam.clips[0]), undefined);
  // Its keys are not made by hand until Key It by Hand, which keeps the clip's own keys, eased smoothly.
  assert.throws(() => keyShot(got.doc, got.id, 1, view()), /follows its clip's camera/);
  const mine = ownKeys(got.doc, got.id);
  const kept = mine.tracks.find((t) => t.kind === "camera")!.clips[0];
  assert.deepEqual([shotOf(kept)!.keys!.map((k) => k.t), shotOf(kept)!.ease, shotFrom(kept)!.follows, shotFrom(kept)!.clip], [[2], "smooth", undefined, "c1"]);
  assert.equal(shotOf(findClip(keyShot(mine, got.id, 1, view()), got.id)!.clip)!.keys!.length, 2);
  // The actor turned to face left: the clip's own right is then the scene's Forward.
  const turned = shotFromClip(setMark(doc, "t1", { yaw: 90 }), "c1", applied).doc.tracks.find((t) => t.kind === "camera")!.clips[0];
  assert.deepEqual([shotOf(turned)!.at, shotOf(turned)!.aim], [{ x: 5, y: 0, z: 1.5 }, { yaw: 90, pitch: 0 }]);
  // Pressed again it is made anew in its place, not beside it; another shot in the way is refused.
  const again = shotFromClip(got.doc, "c1", { ...applied, keys: [applied.keys[0]] });
  assert.deepEqual(again.doc.tracks.find((t) => t.kind === "camera")!.clips.map((c) => [c.id, shotOf(c)!.keys]), [[got.id, undefined]]);
  const busy = addShotClip(addTrack(doc, "camera"), "t2", { start: 2, view: view() }).doc;
  assert.throws(() => shotFromClip(busy, "c1", applied), /in the way/);
  // The clip moved, or its actor: the shot says it no longer lines up, also after a change of its own.
  const lens = setShot(got.doc, got.id, { fov: 40 });
  assert.equal(driftOf(lens, lens.tracks.find((t) => t.kind === "camera")!.clips[0]), undefined);
  const stepped = setMark(lens, "t1", { x: 4 });
  assert.match(driftOf(stepped, stepped.tracks.find((t) => t.kind === "camera")!.clips[0]) ?? "", /its actor stands or faces elsewhere/);
  assert.match(cuesOf(stepped).notes.map((n) => n.text).join(" "), /no longer lines up/);
  const gone = { ...lens, tracks: lens.tracks.map((t) => (t.id === "t1" ? { ...t, clips: [] } : t)) };
  assert.match(driftOf(gone, gone.tracks.find((t) => t.kind === "camera")!.clips[0]) ?? "", /no longer in the scene/);
  // A clip that plays from 1 s in at double speed: the key at 2 s of the clip comes half a second into the shot.
  const part = shotFromClip(setPlay(doc, "c1", { in: 1, speed: 2 }), "c1", applied).doc.tracks.find((t) => t.kind === "camera")!.clips[0];
  assert.deepEqual(shotOf(part)!.keys!.map((k) => k.t), [0.1, 0.2, 0.3, 0.4, 0.5]);
  assert.deepEqual(shotFrom(part)!.keys, [0.5]);
  // The game plays a clip from its beginning at normal speed: a shot made from a clip that plays a part, or faster, says so.
  assert.match(cuesOf(shotFromClip(setPlay(doc, "c1", { in: 1, speed: 2 }), "c1", applied).doc).notes.map((n) => n.text).join(" "), /out of step with its clip.*starts 1 s into the clip's camera/);
  assert.doesNotMatch(cuesOf(got.doc).notes.map((n) => n.text).join(" "), /out of step/);
  assert.deepEqual(shotOf(part)!.at, { x: 2.5, y: -3, z: 1.5 });
  assert.throws(() => shotFromClip(doc, "c1", { glideIn: 0, keys: [] }), /no camera keyed/);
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

test("the player moves a keyed shot's camera, step after step, and holds it at Pause", async () => {
  const r = rig();
  const puts: { y: number; yaw: number }[] = [];
  const lenses: number[] = [];
  const cameras = {
    ...r.cameras,
    put: async (_cam: unknown, position: { y: number }, yaw: number) => void puts.push({ y: position.y, yaw }),
    lens: async (_cam: unknown, fov: number) => void lenses.push(fov),
  };
  const logged: string[] = [];
  const player = new Player({ world: r.world, cameras, player: async () => V, warmMs: 1, leadMs: 5, moveMs: 2, log: (text: string) => logged.push(text) });
  // A shot from 0.02 s that travels 4 m forward over 0.4 s, with its lens going from 40 to 20; then a gap.
  const moving = { ...shot(0.02, 0.6), keys: [{ t: 0.4, at: { x: 1, y: 6, z: 1.5 }, yaw: 90, pitch: -10, fov: 20 }], ease: "linear" as const };
  await player.play({ id: "p", sheet: shots([moving], 0.7) });
  await soon(200);
  // Part way: it has moved on from its start (y 205) and is not at its end (209) yet.
  assert.ok(puts.length > 2, `${puts.length} steps`);
  assert.ok(puts[puts.length - 1].y > 205 && puts[puts.length - 1].y < 209);
  assert.ok(await player.pause());
  const held = puts.length;
  await soon(40);
  assert.equal(puts.length, held);
  assert.ok(player.resume());
  await soon(700);
  // It went on from where the scene stood, reached its last key and stayed there; then the view went back.
  assert.equal(puts[puts.length - 1].y, 209);
  assert.equal(lenses[lenses.length - 1], 20);
  assert.ok(lenses.length > 2 && lenses.every((f, i) => i === 0 || f <= lenses[i - 1]));
  const moves = player.state().moves ?? [];
  assert.equal(moves.length, 1);
  assert.ok(moves[0].steps > 2 && moves[0].avgMs > 0 && moves[0].worstMs >= moves[0].avgMs - 1);
  assert.match(logged[0], /The shot at 0.02 s moved in \d+ steps/);
  assert.equal(player.state().state, "ended");
  assert.deepEqual(r.names().slice(-3), ["toV", "off 1", "off 2"]);
  // A shot whose last key is at its clip's end (a travel along a path is): the view's return ends the move at that moment, and the move is still summed up.
  const whole = { ...shot(0.02, 0.32), keys: [{ t: 0.3, at: { x: 1, y: 6, z: 1.5 }, yaw: 90, pitch: -10, fov: 40 }], ease: "linear" as const };
  const said: string[] = [];
  const ending = new Player({ world: r.world, cameras, player: async () => V, warmMs: 1, leadMs: 2, moveMs: 2, log: (text: string) => said.push(text) });
  await ending.play({ id: "e", sheet: shots([whole], 0.5) });
  await soon(650);
  assert.equal((ending.state().moves ?? []).length, 1);
  assert.equal(said.length, 1);
  // A camera with no `put` is moved with `aim`, lens and all.
  const plain = rig();
  const old = new Player({ world: plain.world, cameras: plain.cameras, player: async () => V, warmMs: 1, leadMs: 2, moveMs: 2 });
  await old.play({ id: "q", sheet: shots([moving], 0.7) });
  await soon(250);
  assert.ok(plain.names().filter((n) => n === "aim 1").length > 2);
  await old.stop();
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
