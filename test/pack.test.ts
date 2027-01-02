// Packing scenes into a mod (docs/pack.md): the pack's document, the mod's own names, a scene as
// the mod carries it, the files and the zip, and the runtime's starts against a stand-in player.
// Made-up names and places; nothing is read from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import * as zlib from "node:zlib";
import type { PlayerState } from "../director/play.mjs";
import { placeOf, Runtime, type PlayerLike } from "../pack/runtime";
import { addAnimClip, addTrack, formatDoc, newDoc, parseDoc, setActor, setPlace, type SceneDoc } from "../src/doc";
import { addLineClip, addLineTrack } from "../src/line";
import { formatPack, manifestOf, modIdOf, newPack, packFault, packNames, packScene, parsePack, readmeOf, sceneKey, type Pack, type PackedScene } from "../src/pack";
import { writePack, type PackDeps } from "../src/packFiles";
import { crc32, zip } from "../src/zip";

const W = "base\\made_up\\woman.rig";
const SET = "base\\made_up\\a.anims";
const ana = { record: "Character.Ana", name: "Ana", appearance: "street", entity: "a.ent", rig: W };
const hello = { id: "1234567890", set: "base\\made_up\\lipsync\\ana.anims", clip: "vo_hello", voice: "ana.wem", text: "Hello there", seconds: 1.5, scene: "base\\made_up\\q.scene", voiceTag: "ana" };

/** Ana with a game clip (0 to 2) and a made clip (2 to 5), and a line at 1 s. */
function scene(name = "Alley Talk"): SceneDoc {
  let doc = setActor(addTrack(newDoc(name), "actor"), "t1", ana);
  doc = addAnimClip(doc, "t1", { set: SET, name: "walk", rig: W, seconds: 2 }, 0).doc;
  doc = addAnimClip(doc, "t1", { id: "made-1", name: "wave", rig: W, seconds: 3 }, 2).doc;
  const lane = addLineTrack(doc, "t1");
  return addLineClip(lane.doc, lane.id, hello, 1).doc;
}
const made = { "made-1": { set: "my_project\\anims\\wave\\wave.anims", anim: "wave" } };

test("a zip holds its files with their names, sizes and checksums", () => {
  assert.equal(crc32(Buffer.from("123456789")), 0xcbf43926);
  const text = "a packed mod ".repeat(200);
  const data = zip([{ name: "red4ext/a.txt", data: Buffer.from(text) }, { name: "b.bin", data: Buffer.from([1, 2, 3]) }], new Date(2027, 0, 2, 10, 30, 0));
  // The end record: two files, and where the list of them starts.
  const end = data.length - 22;
  assert.equal(data.readUInt32LE(end), 0x06054b50);
  assert.equal(data.readUInt16LE(end + 10), 2);
  // The first file, read back from its own header.
  assert.equal(data.readUInt32LE(0), 0x04034b50);
  const method = data.readUInt16LE(8);
  const size = data.readUInt32LE(18);
  const nameLength = data.readUInt16LE(26);
  assert.equal(data.subarray(30, 30 + nameLength).toString(), "red4ext/a.txt");
  const body = data.subarray(30 + nameLength, 30 + nameLength + size);
  assert.equal(method, 8);
  assert.equal(zlib.inflateRawSync(body).toString(), text);
  assert.equal(data.readUInt32LE(14), crc32(Buffer.from(text)));
  assert.throws(() => zip([{ name: "a" }, { name: "A" }]), /Two files/);
  assert.throws(() => zip([{ name: "../a" }]), /cannot hold/);
});

test("a pack has a name, an id of its own, a version and scenes with a start each", () => {
  const pack = newPack("Night City Stories!");
  assert.deepEqual([pack.id, pack.version, pack.scenes], ["night_city_stories", "1.0.0", []]);
  assert.equal(modIdOf("2077 tales"), "mod_2077_tales");
  assert.match(packFault(pack)!, /no scene/);
  pack.scenes.push({ file: "a.edgedir", desk: "abc", start: { kind: "near", radius: 8 } }, { file: "b.edgedir", start: { kind: "window" } });
  assert.equal(packFault(pack), undefined);
  assert.deepEqual(parsePack(formatPack(pack)), pack);
  assert.match(packFault({ ...pack, id: "edgedirector_x" })!, /may not start with "edgedirector"/);
  assert.match(packFault({ ...pack, id: "Bad Id" })!, /a to z/);
  assert.match(packFault({ ...pack, version: "1.0" })!, /three numbers/);
  assert.throws(() => parsePack("{}"), /not a pack/);
  assert.equal(sceneKey("Alley Talk", ["alley_talk"]), "alley_talk_2");
});

test("a packed scene goes by the mod's own names: its made clips, its lines, its tags", () => {
  const names = packNames("my_mod");
  const parts = packScene(scene(), made, { id: "my_mod", key: "alley_talk", firstLine: 40, start: { kind: "window" } });
  // The game's own clip keeps its path; the made one is at the mod's path.
  assert.deepEqual(parts.sheet.cast[0].clips.map((c) => c.set), [SET, "mod\\my_mod\\clips\\made_1.anims"]);
  assert.deepEqual(parts.clips, [{ id: "made-1", from: made["made-1"].set, to: names.clip("made-1") }]);
  // The line is the mod's 41st: its own scene and fact, and the speaker's tag is the mod's.
  assert.equal(parts.sheet.lines![0].fact, "my_mod_line_041");
  assert.equal(parts.sheet.cast[0].tag, "my_mod_alley_talk_t1");
  assert.deepEqual(parts.slots, [{ scene: "mod\\my_mod\\lines\\line_041.scene", fact: "my_mod_line_041" }]);
  assert.equal(parts.scenes[0].path, parts.slots[0].scene);
  assert.equal(parts.scenes[0].actors[0].tag, "my_mod_alley_talk_t1");
  assert.equal(parts.scenes[0].lines[0].stringId, "1234567890");
  // A scene in front of V has no place to come near.
  assert.match(packScene(scene(), made, { id: "my_mod", key: "k", firstLine: 0, start: { kind: "near", radius: 8 } }).startFault!, /no place to come near/);
  assert.equal(packScene(setPlace(scene(), { at: [10, 20, 3], yaw: 0 }), made, { id: "my_mod", key: "k", firstLine: 0, start: { kind: "near", radius: 8 } }).startFault, undefined);
  // More than the game app's 32 slots: a packed mod has no such limit.
  let many = scene();
  const lane = many.tracks.find((t) => t.kind === "line")!.id;
  for (let i = 0; i < 40; i++) many = addLineClip(many, lane, { ...hello, id: String(2000 + i) }, 10 + i * 8).doc;
  assert.equal(packScene(many, made, { id: "my_mod", key: "k", firstLine: 0, start: { kind: "window" } }).scenes.length, 41);
});

test("the manifest and the README say what the mod needs", () => {
  const pack: Pack = { edgemod: 1, name: "Alley Tales", id: "alley_tales", version: "1.2.0", author: "Me", scenes: [{ file: "a", start: { kind: "window" } }] };
  const m = manifestOf(pack, { lines: true, clips: true, shots: false }, "0.0.107") as { id: string; requires: Record<string, string>; permissions: string[]; main: string };
  assert.deepEqual([m.id, m.main, m.permissions], ["alley_tales", "mod.mjs", ["bridge", "archives"]]);
  assert.ok(m.requires.rednode && m.requires.redbridge && m.requires.codeware && m.requires.archivexl);
  assert.equal((manifestOf(pack, { lines: false, clips: false, shots: false }, "x") as { requires: Record<string, string> }).requires.archivexl, undefined);
  const text = readmeOf(pack, [{ name: "Talk", start: { kind: "near", radius: 12 } }], { lines: true, clips: false, shots: true, body: "wa" }, "0.0.107");
  assert.match(text, /Alley Tales 1\.2\.0, by Me/);
  assert.match(text, /ArchiveXL/);
  assert.match(text, /within 12 m/);
  assert.match(text, /feminine body/);
});

/** A scratch folder with a runtime, a scene with a sound, and stand-ins for the writer and the packer. */
function fixture() {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-pack-"));
  const runtimeDir = path.join(dir, "runtime");
  fs.mkdirSync(runtimeDir);
  for (const f of ["mod.mjs", "app.js", "index.html", "service.mjs", "LICENSE.txt"]) fs.writeFileSync(path.join(runtimeDir, f), `// ${f}\n`);
  const sceneFile = path.join(dir, "scenes", "Alley Talk.edgedir");
  fs.mkdirSync(path.dirname(sceneFile), { recursive: true });
  fs.writeFileSync(sceneFile, formatDoc(scene()));
  const anims = path.join(dir, "project", "wave.anims");
  fs.mkdirSync(path.dirname(anims), { recursive: true });
  fs.writeFileSync(anims, "ANIMS");
  const asked: { writer?: Parameters<NonNullable<PackDeps["writer"]>>[0]; packed: [string, string[]][] } = { packed: [] };
  const list = (root: string, d = root): string[] => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? list(root, path.join(d, e.name)) : [path.relative(root, path.join(d, e.name)).replace(/\\/g, "/")]));
  const deps: PackDeps = {
    runtimeDir,
    edgedirector: "0.0.107",
    resolve: (s) => s.file,
    read: (file) => parseDoc(fs.readFileSync(file, "utf8")),
    find: (id) => (id === "made-1" ? { id, name: "wave", set: made["made-1"].set, anims } : undefined),
    setText: () => undefined,
    writer: async (request) => {
      asked.writer = request;
      const files = request.scenes.map((s) => path.join(request.outDir, ...s.path.split("\\")));
      for (const f of files) {
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, "SCENE");
      }
      fs.writeFileSync(request.xl, "xl");
      return { files, errors: [], warnings: [] };
    },
    packer: async (from, outDir, name) => {
      asked.packed.push([name, list(from).sort()]);
      const archive = path.join(outDir, `${name}.archive`);
      fs.writeFileSync(archive, "ARCHIVE");
      return { archive };
    },
  };
  const packFile = path.join(dir, "packs", "Alley Tales.edgemod");
  fs.mkdirSync(path.dirname(packFile), { recursive: true });
  const pack: Pack = { edgemod: 1, name: "Alley Tales", id: "alley_tales", version: "1.0.0", scenes: [{ file: sceneFile, start: { kind: "window" } }] };
  return { dir, deps, pack, packFile, sceneFile, asked, list };
}

test("Pack writes the mod's folder and its zip: the package, the scenes, the archives", async () => {
  const f = fixture();
  try {
    const r = await writePack(f.packFile, f.pack, f.deps);
    assert.deepEqual([r.state, r.errors], ["packed", []]);
    const files = f.list(r.folder!).sort();
    const app = "red4ext/plugins/REDnode/apps/alley_tales";
    assert.deepEqual(files, [
      "archive/pc/mod/alley_tales_clips.archive",
      "archive/pc/mod/alley_tales_lines.archive",
      "archive/pc/mod/alley_tales_lines.archive.xl",
      `${app}/LICENSE.txt`,
      `${app}/README.txt`,
      `${app}/app.js`,
      `${app}/index.html`,
      `${app}/mod.mjs`,
      `${app}/rednode-app.json`,
      `${app}/scenes/alley_talk.json`,
      `${app}/service.mjs`,
    ]);
    assert.equal(r.files, files.length);
    assert.ok(fs.statSync(r.zip!).size > 100);
    // The made clip was packed at the mod's own path, the lines under the mod's own names.
    assert.deepEqual(f.asked.packed, [["alley_tales_clips", ["mod/alley_tales/clips/made_1.anims"]], ["alley_tales_lines", ["mod/alley_tales/lines/line_001.scene"]]]);
    assert.equal(f.asked.writer!.phase.path, "mod\\alley_tales\\lines\\lines.questphase");
    assert.deepEqual(f.asked.writer!.phase.slots, [{ scene: "mod\\alley_tales\\lines\\line_001.scene", fact: "alley_tales_line_001" }]);
    const packed = JSON.parse(fs.readFileSync(path.join(r.folder!, ...app.split("/"), "scenes", "alley_talk.json"), "utf8")) as PackedScene;
    assert.deepEqual([packed.key, packed.name, packed.start.kind, packed.sheet.lines![0].fact], ["alley_talk", "Alley Talk", "window", "alley_tales_line_001"]);
    const manifest = JSON.parse(fs.readFileSync(path.join(r.folder!, ...app.split("/"), "rednode-app.json"), "utf8")) as { id: string; version: string; requires: Record<string, string> };
    assert.deepEqual([manifest.id, manifest.version, !!manifest.requires.archivexl], ["alley_tales", "1.0.0", true]);
    // Nothing of the work is left beside it.
    assert.deepEqual(fs.readdirSync(path.join(path.dirname(f.packFile), "packed")).sort(), ["alley_tales-1.0.0", "alley_tales-1.0.0.zip"]);
    // The same version again is refused, unless told to write over it.
    assert.match((await writePack(f.packFile, f.pack, f.deps)).errors[0], /is there already/);
    assert.equal((await writePack(f.packFile, f.pack, { ...f.deps, overwrite: true })).state, "packed");
  } finally {
    fs.rmSync(f.dir, { recursive: true, force: true });
  }
});

test("Pack says what is left out, and refuses what cannot be a mod", async () => {
  const f = fixture();
  try {
    // No EDGEquest: the lines are left out and said; no made clip at hand: it is left out by the cue sheet.
    const r = await writePack(f.packFile, f.pack, { ...f.deps, writer: undefined, find: () => undefined });
    assert.equal(r.state, "packed");
    assert.match(r.scenes[0].left[0], /^The scene's spoken line is left out of the mod: writing it needs EDGEquest/);
    assert.ok(r.scenes[0].notes.some((n) => /is a made animation, and its game file is not with the scene/.test(n)));
    assert.deepEqual(f.list(r.folder!).filter((x) => x.startsWith("archive/")), []);
    const packed = JSON.parse(fs.readFileSync(path.join(r.folder!, "red4ext", "plugins", "REDnode", "apps", "alley_tales", "scenes", "alley_talk.json"), "utf8")) as PackedScene;
    assert.equal(packed.sheet.lines, undefined);
    assert.ok(packed.notes.length >= 2);
    // A scene in front of V cannot start when V is near; a gone scene; a writer that refuses.
    const near = await writePack(f.packFile, { ...f.pack, version: "1.0.1", scenes: [{ file: f.sceneFile, start: { kind: "near", radius: 8 } }] }, f.deps);
    assert.deepEqual([near.state, /no place to come near/.test(near.errors[0])], ["refused", true]);
    const gone = await writePack(f.packFile, { ...f.pack, version: "1.0.2", scenes: [{ file: path.join(f.dir, "none.edgedir"), start: { kind: "window" } }] }, f.deps);
    assert.match(gone.errors[0], /is gone/);
    const refused = await writePack(f.packFile, { ...f.pack, version: "1.0.3" }, { ...f.deps, writer: async () => ({ files: [], errors: ["the voice is not the game's"], warnings: [] }) });
    assert.match(refused.errors[0], /The lines were not written: the voice is not the game's/);
    // A refusal leaves nothing behind.
    assert.deepEqual(fs.readdirSync(path.join(path.dirname(f.packFile), "packed")).sort(), ["alley_tales-1.0.0", "alley_tales-1.0.0.zip"]);
  } finally {
    fs.rmSync(f.dir, { recursive: true, force: true });
  }
});

/** A stand-in for the player: it notes each play and stop, and is idle, playing, ended or stopped. */
function fakePlayer() {
  const calls: string[] = [];
  let st: PlayerState = { state: "idle", text: "Ready" };
  const player: PlayerLike & { end(): void } = {
    state: () => st,
    play: async (request) => {
      const r = request as { id: string; lines?: { key: string } };
      calls.push(`play ${r.id}${r.lines ? ` lines:${r.lines.key}` : ""}`);
      st = { id: r.id, state: "playing", text: "Playing" };
      return st;
    },
    stop: async () => {
      calls.push("stop");
      st = { state: "stopped", text: "Stopped" };
      return st;
    },
    end: () => void (st = { ...st, state: "ended", text: "The scene has ended" }),
  };
  return { player, calls };
}

test("a packed mod's scenes start from its window, when V comes near, and when another mod asks", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-runtime-"));
  try {
    fs.mkdirSync(path.join(dir, "scenes"));
    const sheet = (more: object) => ({ cues: 1, scene: "S", length: 5, cast: [], timeline: [], ...more });
    const here: PackedScene = { edgedirectorScene: 1, key: "talk", name: "Talk", start: { kind: "window" }, sheet: sheet({ anchor: { mode: "player", distance: 3 }, lines: [{ t: 0, track: "t1", slot: 1, fact: "m_line_001", seconds: 5 }] }) as never, sounds: { "a.wav": "sounds/talk/a.wav" }, notes: [] };
    const there: PackedScene = { edgedirectorScene: 1, key: "market", name: "Market", start: { kind: "near", radius: 8 }, sheet: sheet({ anchor: { mode: "world", at: [100, 200, 5], yaw: 0 } }) as never, sounds: {}, notes: [] };
    fs.writeFileSync(path.join(dir, "scenes", "talk.json"), JSON.stringify(here));
    fs.writeFileSync(path.join(dir, "scenes", "market.json"), JSON.stringify(there));
    assert.deepEqual(placeOf(there), { x: 100, y: 200, z: 5 });
    assert.equal(placeOf(here), undefined);
    const { player, calls } = fakePlayer();
    let v: { x: number; y: number; z: number } | null = { x: 0, y: 0, z: 0 };
    const runtime = new Runtime({ dir, id: "m", name: "M", version: "1.0.0", player, whereV: async () => v, publish: () => undefined });
    // The mod's lines are in the game already: the player is told so, and swaps nothing.
    assert.equal(player.swapped, "packed");
    assert.deepEqual(runtime.state().scenes.map((s) => [s.key, s.start.kind]), [["market", "near"], ["talk", "window"]]);
    // From the window, or from another mod, by key or by name.
    const s = await runtime.play("Talk");
    assert.equal(s.playing, "talk");
    assert.deepEqual(calls, ["play talk-1 lines:packed"]);
    await assert.rejects(runtime.play("nothing"), /has no scene "nothing"/);
    await runtime.stop();
    calls.length = 0;
    // Far away: nothing. Within 8 m: it starts, once.
    await runtime.tick();
    assert.deepEqual(calls, []);
    v = { x: 100, y: 205, z: 5 };
    await runtime.tick();
    await runtime.tick();
    assert.deepEqual(calls, ["play market-2"]);
    assert.equal(runtime.state().scenes[0].metres, 5);
    // It has ended and V stays: it is left. V goes beyond twice the distance: its people are removed.
    player.end();
    await runtime.tick();
    assert.deepEqual(calls, ["play market-2"]);
    v = { x: 100, y: 230, z: 5 };
    await runtime.tick();
    assert.deepEqual(calls, ["play market-2", "stop"]);
    // V comes back: it starts again. At the main menu nothing happens.
    v = { x: 100, y: 203, z: 5 };
    await runtime.tick();
    assert.deepEqual(calls, ["play market-2", "stop", "play market-3"]);
    v = null;
    await runtime.tick();
    // A loaded save ends what was in the game, and a near start may start again.
    await runtime.loaded();
    assert.equal(calls[calls.length - 1], "stop");
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
