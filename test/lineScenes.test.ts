// Lines (LN3): a scene's spoken lines in their slots, the request for EDGEquest's writer, the cue
// sheet's lines (src/lineScenes.ts, src/cues.ts), and the `lines` folder beside a scene's file
// (src/lineFiles.ts) with stand-ins for the writer and the packer. Made-up names; nothing from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { cuesOf } from "../src/cues";
import { addAnimClip, addTrack, moveClips, newDoc, removeClips, setActor, setTrack, type SceneDoc } from "../src/doc";
import { addLineClip, addLineTrack, lineTrackOf, type Line } from "../src/line";
import { linesArchive, linesCurrent, linesDir, linesState, writeLines, type Packer, type Writer } from "../src/lineFiles";
import { actorTag, HoldMs, idleScenes, LeadMs, linesKey, slotFact, slotScene, Slots, slotsPhase, speakingScenes, spokenLines } from "../src/lineScenes";

const line = (n: number, seconds = 1.5): Line => ({ id: String(1000 + n), set: `base\\localization\\en-us\\lipsync\\made_up\\scene_${n % 2}.anims`, clip: `f_${n.toString(16).toUpperCase().padStart(16, "0")}`, text: `Line ${n}.`, seconds, scene: `base\\quest\\made_up\\scene_${n % 2}.scene`, voiceTag: "42" });

/** Ana, with a character, an animation and a line lane; Ben the same. */
function scene() {
  let doc: SceneDoc = addTrack(addTrack(newDoc("Alley"), "actor", "Ana"), "actor", "Ben");
  const [ana, ben] = doc.tracks.map((t) => t.id);
  for (const [id, record] of [[ana, "Character.Ana"], [ben, "Character.Ben"]] as const) {
    doc = setActor(doc, id, { record, name: record.slice(10), rig: "base\\rigs\\woman_base.rig" });
    doc = addAnimClip(doc, id, { set: "base\\animations\\made_up\\stand.anims", name: "stand_idle", rig: "base\\rigs\\woman_base.rig", seconds: 20 }, 0).doc;
  }
  const a = addLineTrack(doc, ana);
  const b = addLineTrack(a.doc, ben);
  return { doc: b.doc, ana, ben, anaLane: a.id, benLane: b.id };
}

test("a scene's lines take the slots in time order, whoever says them", () => {
  const s = scene();
  let d = addLineClip(s.doc, s.anaLane, line(1), 6).doc;
  d = addLineClip(d, s.benLane, line(2), 2).doc;
  d = addLineClip(d, s.anaLane, line(3), 12).doc;
  const { lines, left } = spokenLines(d);
  assert.deepEqual(left, []);
  assert.deepEqual(lines.map((l) => [l.slot, l.track, l.t, l.line.id]), [[1, s.ben, 2, "1002"], [2, s.ana, 6, "1001"], [3, s.ana, 12, "1003"]]);
  assert.equal(slotScene(1), "mod\\edgedirector\\lines\\slot_01.scene");
  assert.equal(slotFact(12), "edgedirector_line_12");
  assert.equal(actorTag("t 1"), "edgedirector_t_1");
});

test("the request for the writer: one actor found by tag and voice, one line, for each slot", () => {
  const s = scene();
  const d = addLineClip(s.doc, s.anaLane, line(1, 2.4333), 6).doc;
  const scenes = speakingScenes(spokenLines(d).lines);
  assert.deepEqual(scenes, [
    {
      path: "mod\\edgedirector\\lines\\slot_01.scene",
      actors: [{ name: "speaker", tag: actorTag(s.ana), from: { scene: "base\\quest\\made_up\\scene_1.scene", voiceTag: "42" }, record: "Character.Ana", voiceTag: "42", lipsync: "base\\localization\\en-us\\lipsync\\made_up\\scene_1.anims" }],
      lines: [{ speaker: "speaker", stringId: "1001", at: LeadMs, ms: 2433, text: "Line 1." }],
      holdMs: HoldMs,
    },
  ]);
  // The slots nobody uses get a scene with no line, and the phase holds every slot.
  const idle = idleScenes([1]);
  assert.equal(idle.length, Slots - 1);
  assert.deepEqual(idle[0], { path: slotScene(2), actors: [], lines: [], holdMs: 500 });
  const phase = slotsPhase();
  assert.equal(phase.slots.length, Slots);
  assert.deepEqual(phase.slots[31], { scene: slotScene(32), fact: slotFact(32) });
});

test("lines the game cannot be asked for: picked by an older build, past the last slot, a lane or actor muted", () => {
  const s = scene();
  const { scene: _scene, ...old } = line(1);
  let d = addLineClip(s.doc, s.anaLane, old, 0).doc;
  let got = spokenLines(d);
  assert.equal(got.lines.length, 0);
  assert.match(got.left[0].text, /picked by an older EDGEdirector/);
  // More lines than slots: the last ones are left out, with their number.
  d = s.doc;
  for (let i = 0; i < Slots + 2; i++) d = addLineClip(d, s.anaLane, line(i, 0.5), i * 4).doc;
  got = spokenLines(d);
  assert.equal(got.lines.length, Slots);
  assert.equal(got.left.length, 2);
  assert.match(got.left[1].text, /speaks 32 lines at most, and "Line 33\." is line 34/);
  // A muted lane, or a muted actor, speaks nothing.
  assert.equal(spokenLines(setTrack(d, s.anaLane, { mute: true })).lines.length, 0);
  assert.equal(spokenLines(setTrack(d, s.ana, { mute: true })).lines.length, 0);
});

test("the cue sheet: a line's fact is set a lead before the line, and its speaker carries a tag", () => {
  const s = scene();
  let d = addLineClip(s.doc, s.anaLane, line(1, 2), 6).doc;
  d = addLineClip(d, s.benLane, line(2, 1), 0.4).doc;
  const { sheet, notes } = cuesOf(d);
  assert.deepEqual(sheet.lines, [
    // `at` is the line's own time, for the notes; `t` is when its scene starts, a lead before, not before 0.
    { t: 0, at: 0.4, track: s.ben, slot: 1, fact: "edgedirector_line_01", seconds: 5 },
    { t: 5, at: 6, track: s.ana, slot: 2, fact: "edgedirector_line_02", seconds: 6 },
  ]);
  assert.deepEqual(sheet.cast.map((m) => m.tag), [actorTag(s.ana), actorTag(s.ben)]);
  // A scene with no lines has neither.
  const plain = cuesOf(s.doc).sheet;
  assert.equal(plain.lines, undefined);
  assert.deepEqual(plain.cast.map((m) => m.tag), [undefined, undefined]);
  // A speaker with no clip the game can play is not spawned: the line is left out, with a note.
  const bare = removeClips(d, [d.tracks.find((t) => t.id === s.ana)!.clips[0].id]);
  const without = cuesOf(bare);
  assert.deepEqual(without.sheet.lines?.map((l) => l.track), [s.ben]);
  assert.ok(without.notes.some((n) => n.kind === "line" && /nobody is there to say it/.test(n.text)));
  assert.ok(notes.every((n) => !/nobody is there/.test(n.text)));
});

test("the lines folder: written and packed once, left alone while current, rewritten on a change, kept when refused, emptied with no lines", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-lines-"));
  const file = path.join(dir, "Alley.edgedir");
  const s = scene();
  const asked: { scenes: number; spoken: number; slots: number; outDir: string }[] = [];
  let refuse = false;
  const write: Writer = async ({ outDir, scenes, phase }) => {
    asked.push({ scenes: scenes.length, spoken: scenes.filter((sc) => sc.lines.length).length, slots: phase.slots.length, outDir });
    if (refuse) return { files: [], errors: ["a line's speaker is not in the scene"], warnings: [] };
    const files = scenes.map((sc) => {
      const f = path.join(outDir, sc.path);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      fs.writeFileSync(f, JSON.stringify(sc));
      return f;
    });
    return { files, errors: [], warnings: ["made-up warning"] };
  };
  const packs: string[] = [];
  const pack: Packer = async (from, outDir, name) => {
    packs.push(from);
    const archive = path.join(outDir, `${name}.archive`);
    fs.writeFileSync(archive, "packed");
    return { archive };
  };
  // No lines, no folder: nothing is made.
  assert.equal((await writeLines(file, s.doc, write, pack)).state, "none");
  assert.equal(fs.existsSync(linesDir(file)), false);
  // One line: its scene in its slot, the archive, the state.
  const one = addLineClip(s.doc, s.anaLane, line(1), 2);
  assert.equal(linesCurrent(file, one.doc), false);
  const first = await writeLines(file, one.doc, write, pack);
  assert.deepEqual([first.state, first.lines, first.warnings], ["written", 1, ["made-up warning"]]);
  assert.ok(fs.existsSync(path.join(linesDir(file), "archive", "mod", "edgedirector", "lines", "slot_01.scene")));
  assert.equal(linesArchive(file), path.join(linesDir(file), "packed", "edgedirector_lines.archive"));
  assert.equal(linesState(file)?.key, linesKey(spokenLines(one.doc).lines));
  assert.equal(linesCurrent(file, one.doc), true);
  // Asked again with nothing changed, or with the line only moved in time: nothing is written.
  assert.equal((await writeLines(file, one.doc, write, pack)).state, "same");
  assert.equal((await writeLines(file, moveClips(one.doc, [one.id], 3), write, pack)).state, "same");
  assert.equal(asked.length, 1);
  // Every slot is asked for each time, with the phase: the line's scene and 31 with no line.
  assert.deepEqual([asked[0].scenes, asked[0].spoken, asked[0].slots], [32, 1, 32]);
  assert.ok(fs.existsSync(path.join(linesDir(file), "archive", "mod", "edgedirector", "lines", "slot_32.scene")));
  // A second line: both are written again.
  const two = addLineClip(one.doc, s.benLane, line(2), 0).doc;
  assert.equal((await writeLines(file, two, write, pack)).state, "written");
  assert.deepEqual([asked.length, asked[1].scenes, asked[1].spoken, packs.length], [2, 32, 2, 2]);
  assert.ok(fs.existsSync(path.join(linesDir(file), "archive", "mod", "edgedirector", "lines", "slot_02.scene")));
  // The writer refuses: its words come back, and what was there stays.
  refuse = true;
  const three = addLineClip(two, s.anaLane, line(3), 12).doc;
  const refused = await writeLines(file, three, write, pack);
  assert.deepEqual([refused.state, refused.errors], ["refused", ["a line's speaker is not in the scene"]]);
  assert.equal(linesState(file)?.lines, 2);
  assert.ok(linesArchive(file));
  assert.equal(fs.existsSync(path.join(linesDir(file), "archive.new")), false);
  refuse = false;
  // The lane emptied: the scenes and the archive go, and the folder says so.
  const none = { ...three, tracks: three.tracks.map((t) => (t.kind === "line" ? { ...t, clips: [] } : t)) };
  assert.equal(lineTrackOf(none, s.ana)!.clips.length, 0);
  assert.equal((await writeLines(file, none, write, pack)).state, "none");
  assert.equal(linesArchive(file), undefined);
  assert.equal(linesState(file)?.lines, 0);
  assert.equal(linesCurrent(file, none), true);
  fs.rmSync(dir, { recursive: true, force: true });
});
