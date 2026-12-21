// Made animations in the game (MA1, MA2): where a made clip's game file is (src/core/made.ts), the
// cue sheet with made clips (src/cues.ts), and a scene's `clips` folder (src/clipFiles.ts), with a
// stand-in for the packer. Made-up names and files; nothing from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { clipsDir, clipsFor, clipsState, madeAtHand, madeIds, writeClips, type MadeSource } from "../src/clipFiles";
import { findMade, gameFileOf, libraryAnims, projectAnims } from "../src/core/made";
import { cuesOf } from "../src/cues";
import { addAnimClip, addTrack, addTransition, newDoc, setActor, type Actor } from "../src/doc";

const temp = () => fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-clips-"));
const write = (file: string, data: unknown) => {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data));
};
const W = "base\\made_up\\woman.rig";
const SET = "base\\made_up\\a.anims";
const ana: Actor = { record: "Character.made_up_ana", name: "Ana", entity: "base\\made_up\\ana.ent", rig: W };
const facts = (name: string, seconds: number, more: object = {}) => ({ rig: W, seconds, fps: 30, rootMotion: false, loop: false, name, ...more });

/** A project with two made clips: one with its game file, one whose game file was never built. */
function project(): string {
  const dir = temp();
  const clip = (name: string, id: string, anims: string | undefined, more: object = {}) => {
    const raw = path.join(dir, "source", "raw", "mymod", "anims", name);
    write(path.join(raw, `${name}.edgefab.json`), { kind: "anim", id, name, anim: facts(name, 2, more) });
    write(path.join(raw, `${name}.glb`), "glb");
    if (anims !== undefined) write(path.join(dir, "source", "archive", "mymod", "anims", name, `${name}.anims`), anims);
  };
  clip("kneel", "id-kneel", "kneel v1", { loopClip: "kneel_loop" });
  clip("wave", "id-wave", undefined);
  return dir;
}

const scene = (ids: string[]) => {
  let doc = setActor(addTrack(newDoc("S"), "actor"), "t1", ana);
  doc = addAnimClip(doc, "t1", { set: SET, name: "sit", rig: W, seconds: 3 }, 0).doc;
  let at = 3;
  for (const id of ids) {
    doc = addAnimClip(doc, "t1", { id, name: id.replace("id-", ""), rig: W, seconds: 2 }, at).doc;
    at += 2;
  }
  return doc;
};
const pack = (calls: string[][]) => async (dir: string, outDir: string, name: string) => {
  const files: string[] = [];
  const walk = (d: string) => fs.readdirSync(d, { withFileTypes: true }).forEach((e) => (e.isDirectory() ? walk(path.join(d, e.name)) : files.push(path.relative(dir, path.join(d, e.name)).replace(/\\/g, "/"))));
  walk(dir);
  calls.push(files.sort());
  const archive = path.join(outDir, `${name}.archive`);
  fs.writeFileSync(archive, files.join("\n"));
  return { archive };
};

test("a made clip's game file follows from where its record sits", () => {
  const dir = project();
  const [kneel, wave] = projectAnims(dir);
  assert.equal(kneel.set, "mymod\\anims\\kneel\\kneel.anims");
  assert.equal(kneel.anims, path.join(dir, "source", "archive", "mymod", "anims", "kneel", "kneel.anims"));
  assert.equal(kneel.loopClip, "kneel_loop");
  // The path is known, the file is not there.
  assert.equal(wave.set, "mymod\\anims\\wave\\wave.anims");
  assert.equal(wave.anims, "");
  assert.equal(wave.loopClip, undefined);
  // A Library item holds both folders at the same paths.
  const root = temp();
  const item = path.join(root, "Moves", "kneel.anim.asset");
  write(path.join(item, "asset.json"), { format: 1, id: "id-kneel", name: "kneel", kind: "anim", main: "source/raw/mymod/anims/kneel/kneel.glb", version: 1, anim: facts("kneel", 2) });
  write(path.join(item, "source", "raw", "mymod", "anims", "kneel", "kneel.glb"), "glb");
  write(path.join(item, "source", "archive", "mymod", "anims", "kneel", "kneel.anims"), "kneel lib");
  const [lib] = libraryAnims(root);
  assert.equal(lib.set, "mymod\\anims\\kneel\\kneel.anims");
  assert.equal(lib.anims, path.join(item, "source", "archive", "mymod", "anims", "kneel", "kneel.anims"));
  // A glTF that is not under source\raw has no game path.
  assert.deepEqual(gameFileOf(path.join(root, "loose", "x.glb")), { set: "", anims: "" });
  // A clip that is itself named "raw" is still found from the project's source\raw.
  const odd = temp();
  write(path.join(odd, "source", "raw", "mymod", "anims", "Raw", "Raw.glb"), "glb");
  write(path.join(odd, "source", "archive", "mymod", "anims", "Raw", "Raw.anims"), "raw");
  assert.equal(gameFileOf(path.join(odd, "source", "raw", "mymod", "anims", "Raw", "Raw.glb")).set, "mymod\\anims\\Raw\\Raw.anims");
});

test("a scene keeps its copy of a clip that cannot be found now, and a failed pack leaves the copy as it was", async () => {
  const dir = project();
  const sceneFile = path.join(temp(), "S.edgedir");
  const made = projectAnims(dir);
  const find = (id: string): MadeSource | undefined => findMade(id, made, []);
  const doc = scene(["id-kneel"]);
  const calls: string[][] = [];
  assert.equal((await writeClips(sceneFile, doc, find, pack(calls))).state, "written");
  const before = clipsFor(sceneFile, doc)!;
  // The project is closed: nothing is found, and the scene's own copy still plays.
  const closed = await writeClips(sceneFile, doc, () => undefined, pack(calls));
  assert.equal(closed.state, "same");
  assert.equal(closed.kept, 1);
  assert.deepEqual(closed.left, []);
  assert.deepEqual(clipsFor(sceneFile, doc), before);
  assert.equal(calls.length, 1);
  // The clip changed, and the packer fails: the old archive and its list stay.
  fs.writeFileSync(made[0].anims, "kneel v2");
  await assert.rejects(writeClips(sceneFile, doc, find, async () => Promise.reject(new Error("no bridge"))), /no bridge/);
  assert.deepEqual(clipsFor(sceneFile, doc), before);
  const folder = path.join(path.dirname(sceneFile), "clips");
  assert.equal(fs.readFileSync(path.join(folder, "archive", "mymod", "anims", "kneel", "kneel.anims"), "utf8"), "kneel v1");
  assert.deepEqual(fs.readdirSync(folder).sort(), ["archive", "clips.json", "packed"]);
  // With the packer back, the changed clip is packed.
  assert.equal((await writeClips(sceneFile, doc, find, pack(calls))).state, "written");
  assert.notEqual(clipsFor(sceneFile, doc)!.key, before.key);
});

test("two scenes in one folder each keep their own clips", async () => {
  const dir = project();
  const made = projectAnims(dir);
  const find = (id: string): MadeSource | undefined => findMade(id, made, []);
  const folder = temp();
  const a = path.join(folder, "A.edgedir");
  const b = path.join(folder, "B.edgedir");
  fs.writeFileSync(a, "{}");
  fs.writeFileSync(b, "{}");
  assert.equal(clipsDir(a), path.join(folder, "A.clips"));
  assert.equal(clipsDir(b), path.join(folder, "B.clips"));
  const calls: string[][] = [];
  await writeClips(a, scene(["id-kneel"]), find, pack(calls));
  await writeClips(b, scene([]), find, pack(calls));
  assert.ok(clipsFor(a, scene(["id-kneel"])));
  // A scene alone in its folder, as on the Desk, has plain `clips`.
  const alone = path.join(temp(), "S.edgedir");
  fs.writeFileSync(alone, "{}");
  assert.equal(clipsDir(alone), path.join(path.dirname(alone), "clips"));
});

test("the cue sheet plays a made clip whose game file is at hand", () => {
  const doc = addTransition(scene(["id-kneel", "id-wave"]), "t1", 3).doc;
  // With nothing at hand both are left out, as before.
  let { sheet, notes } = cuesOf(doc);
  assert.deepEqual(sheet.cast[0].clips.map((c) => c.anim), ["sit"]);
  assert.deepEqual(notes.filter((n) => n.kind === "made").map((n) => n.clip), ["c2", "c3"]);
  assert.match(notes.find((n) => n.kind === "made")!.text, /its game file is not with the scene/);
  // With kneel at hand it is an entry like any other, with a jump at its start, and its transition has its note.
  ({ sheet, notes } = cuesOf(doc, { "id-kneel": { set: "mymod\\anims\\kneel\\kneel.anims", anim: "kneel" } }));
  assert.deepEqual(sheet.cast[0].clips, [
    { name: "c1", set: SET, anim: "sit" },
    { name: "c2", set: "mymod\\anims\\kneel\\kneel.anims", anim: "kneel" },
  ]);
  assert.deepEqual(sheet.timeline, [
    { t: 0, track: "t1", jump: "c1" },
    { t: 3, track: "t1", jump: "c2" },
  ]);
  assert.deepEqual(notes.map((n) => n.kind).sort(), ["made", "transition"]);
  assert.equal(notes.find((n) => n.kind === "made")!.clip, "c3");
  // The actor holds from kneel's end: wave, which follows it, is not played.
  assert.deepEqual(sheet.ends, [{ t: 5, track: "t1" }]);
  // A scene of made clips only has somebody to spawn now.
  const only = addAnimClip(setActor(addTrack(newDoc("S"), "actor"), "t1", ana), "t1", { id: "id-kneel", name: "kneel", rig: W, seconds: 2 }, 0).doc;
  assert.equal(cuesOf(only).sheet.cast.length, 0);
  assert.equal(cuesOf(only, { "id-kneel": { set: "m\\k.anims", anim: "kneel" } }).sheet.cast.length, 1);
});

test("a scene's made clips are copied to their game paths and packed, once", async () => {
  const dir = project();
  const sceneFile = path.join(temp(), "S.edgedir");
  const made = projectAnims(dir);
  const find = (id: string): MadeSource | undefined => findMade(id, made, []);
  const doc = scene(["id-kneel", "id-wave", "id-gone"]);
  assert.deepEqual(madeIds(doc), ["id-gone", "id-kneel", "id-wave"]);
  assert.deepEqual(madeAtHand(doc, find), { "id-kneel": { set: "mymod\\anims\\kneel\\kneel.anims", anim: "kneel", loopClip: "kneel_loop" } });
  // Nothing written yet: a play is given nothing, and the sheet leaves the clips out.
  assert.equal(clipsFor(sceneFile, doc), undefined);

  const calls: string[][] = [];
  const done = await writeClips(sceneFile, doc, find, pack(calls));
  assert.equal(done.state, "written");
  assert.equal(done.clips, 1);
  assert.deepEqual(calls, [["mymod/anims/kneel/kneel.anims"]]);
  assert.deepEqual(done.left.map((l) => l.id), ["id-gone", "id-wave"]);
  assert.match(done.left[0].why, /not in the open REDcode project or the Library/);
  assert.match(done.left[1].why, /has no game file/);
  const folder = path.join(path.dirname(sceneFile), "clips");
  assert.equal(fs.readFileSync(path.join(folder, "archive", "mymod", "anims", "kneel", "kneel.anims"), "utf8"), "kneel v1");
  assert.equal(clipsState(sceneFile)!.archive, "packed/edgedirector_clips.archive");

  // A play is given the archive and the clips in it; the sheet made with them plays kneel.
  const given = clipsFor(sceneFile, doc)!;
  assert.equal(given.archive, path.join(folder, "packed", "edgedirector_clips.archive"));
  assert.deepEqual(cuesOf(doc, given.made).sheet.cast[0].clips.map((c) => c.anim), ["sit", "kneel"]);

  // Unchanged: nothing is packed again.
  assert.equal((await writeClips(sceneFile, doc, find, pack(calls))).state, "same");
  assert.equal(calls.length, 1);
  // The clip changed in REDcode: its file's contents differ, so it is copied and packed again, under a new key.
  fs.writeFileSync(made.find((m) => m.id === "id-kneel")!.anims, "kneel v2");
  const again = await writeClips(sceneFile, doc, find, pack(calls));
  assert.equal(again.state, "written");
  assert.equal(calls.length, 2);
  assert.notEqual(clipsFor(sceneFile, doc)!.key, given.key);
  assert.equal(fs.readFileSync(path.join(folder, "archive", "mymod", "anims", "kneel", "kneel.anims"), "utf8"), "kneel v2");

  // The made clips taken off the scene: the copies and the archive go, and a play is given nothing.
  const none = await writeClips(sceneFile, scene([]), find, pack(calls));
  assert.equal(none.state, "none");
  assert.equal(fs.existsSync(path.join(folder, "packed")), false);
  assert.equal(clipsFor(sceneFile, doc), undefined);
});

test("two made clips with one game path are refused, and a muted track's clips are not taken", async () => {
  const sceneFile = path.join(temp(), "S.edgedir");
  const file = path.join(temp(), "a.anims");
  fs.writeFileSync(file, "a");
  const find = (id: string): MadeSource => ({ id, name: id, set: "m\\anims\\a\\a.anims", anims: file });
  const calls: string[][] = [];
  const r = await writeClips(sceneFile, scene(["id-one", "id-two"]), find, pack(calls));
  assert.equal(r.state, "refused");
  assert.match(r.errors[0], /two made animations with one game path/);
  assert.equal(calls.length, 0);
  // A path that would leave the folder is not copied.
  const out = await writeClips(sceneFile, scene(["id-one"]), (id) => ({ id, name: id, set: "..\\x.anims", anims: file }), pack(calls));
  assert.equal(out.state, "none");
  assert.match(out.left[0].why, /has no game file/);
  const doc = scene(["id-one"]);
  doc.tracks[0].mute = true;
  assert.deepEqual(madeIds(doc), []);
});
