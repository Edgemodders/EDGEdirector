// Lines (LN1): the line lane and the line clip in the document (src/line.ts, src/doc.ts), what the
// cue sheet's notes and the tooltip say of them, and the voice guessed for an actor. Made-up names
// and ids; nothing from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import { cuesOf, notesFor } from "../src/cues";
import { addAnimClip, addClip, addTrack, EditError, formatDoc, moveClips, moveTrack, newDoc, parseDoc, pasteTrack, removeTrack, setActor, setTrack, splitClip, trimClip, type SceneDoc } from "../src/doc";
import { addLineClip, addLineTrack, guessVoice, lineLabel, lineNotes, lineOf, lineTrackOf, plainWords, SceneTail, setVoice, speakerOf, voiceOf, type Line } from "../src/line";
import { clipTip } from "../src/tip";

const hello: Line = { id: "1001", set: "base\\localization\\en-us\\lipsync\\made_up\\scene_a.anims", clip: "f_00000000000003E9", voice: "base\\localization\\en-us\\vo\\ana_scene_a_f_00000000000003e9.wem", text: "Hello there.", seconds: 1.5, scene: "base\\quest\\made_up\\scene_a.scene", voiceTag: "42" };
const later: Line = { id: "1002", set: hello.set, clip: "f_00000000000003EA", text: "Later.", seconds: 0.8, scene: hello.scene, voiceTag: "42" };

/** A scene with two actor tracks, Ana with a character and Ben with none, and a weather track between them. */
function scene() {
  let doc: SceneDoc = addTrack(addTrack(addTrack(newDoc("Alley"), "actor", "Ana"), "weather"), "actor", "Ben");
  const [ana, , ben] = doc.tracks.map((t) => t.id);
  doc = setActor(doc, ana, { record: "Character.Ana", name: "Ana Example", rig: "base\\rigs\\woman_base.rig" });
  // Ana has a clip the game can play, so she is in the cast and can speak there.
  doc = addAnimClip(doc, ana, { set: "base\\animations\\made_up\\stand.anims", name: "stand_idle", rig: "base\\rigs\\woman_base.rig", seconds: 4 }, 0).doc;
  return { doc, ana, ben };
}

test("a line lane belongs to one actor and stands right under it", () => {
  const { doc, ana, ben } = scene();
  const a = addLineTrack(doc, ana);
  assert.deepEqual(a.doc.tracks.map((t) => t.kind), ["actor", "line", "weather", "actor"]);
  const lane = lineTrackOf(a.doc, ana)!;
  assert.equal(lane.id, a.id);
  assert.equal(lane.of, ana);
  assert.equal(speakerOf(a.doc, lane)?.name, "Ana");
  // One for each actor; none for another kind of track; none from the Add Track menu.
  assert.throws(() => addLineTrack(a.doc, ana), /has a line lane already/);
  assert.throws(() => addLineTrack(a.doc, a.doc.tracks[2].id), /belongs to an actor/);
  assert.throws(() => addTrack(a.doc, "line"), EditError);
  // The second actor's lane has its own id and place.
  const b = addLineTrack(a.doc, ben);
  assert.deepEqual(b.doc.tracks.map((t) => t.kind), ["actor", "line", "weather", "actor", "line"]);
  assert.notEqual(b.id, a.id);
});

test("the lane moves and goes with its actor, and does not move by itself", () => {
  const { doc, ana, ben } = scene();
  const a = addLineTrack(doc, ana);
  // Ana's track dragged to the end takes its lane along.
  const moved = moveTrack(a.doc, ana, 3);
  assert.deepEqual(moved.tracks.map((t) => t.name), ["Weather", "Ben", "Ana", "Lines"]);
  // Ben dropped between Ana and her lane lands above the pair's lane, not between them.
  const between = moveTrack(a.doc, ben, 1);
  assert.deepEqual(between.tracks.map((t) => t.name), ["Ana", "Lines", "Ben", "Weather"]);
  assert.throws(() => moveTrack(a.doc, a.id, 0), /stays under its actor/);
  // Removing the actor removes the lane; removing the lane leaves the actor.
  assert.deepEqual(removeTrack(a.doc, ana).tracks.map((t) => t.name), ["Weather", "Ben"]);
  assert.deepEqual(removeTrack(a.doc, a.id).tracks.map((t) => t.name), ["Ana", "Weather", "Ben"]);
});

test("a line is a clip as long as its voice; it moves, and is not trimmed, split or made empty", () => {
  const { doc, ana } = scene();
  const lane = addLineTrack(doc, ana);
  const a = addLineClip(lane.doc, lane.id, hello, 2);
  const clip = lineTrackOf(a.doc, ana)!.clips[0];
  assert.deepEqual([clip.kind, clip.start, clip.length], ["line", 2, 1.5]);
  assert.deepEqual(lineOf(clip), hello);
  assert.equal(lineLabel(clip), "Hello there.");
  // A second line at the same time goes after the first.
  const b = addLineClip(a.doc, lane.id, later, 2.5);
  assert.deepEqual(lineTrackOf(b.doc, ana)!.clips.map((c) => c.start), [2, 3.5]);
  assert.equal(lineLabel(lineTrackOf(b.doc, ana)!.clips[1]), "Later.");
  // It moves along the lane.
  assert.equal(lineTrackOf(moveClips(a.doc, [a.id], 1), ana)!.clips[0].start, 3);
  assert.throws(() => trimClip(a.doc, a.id, "end", 3), /as long as its voice/);
  assert.throws(() => splitClip(a.doc, a.id, 2.5), /cannot be split/);
  assert.throws(() => addClip(a.doc, lane.id, { start: 0, length: 1 }), /Add Line/);
  // A line goes on a line lane only, and needs its id, set, clip and length.
  assert.throws(() => addLineClip(a.doc, ana, hello, 0), /goes on a line lane/);
  assert.throws(() => addLineClip(a.doc, lane.id, { ...hello, seconds: 0 }, 0), /missing/);
  assert.throws(() => addLineClip(setTrack(a.doc, lane.id, { lock: true }), lane.id, hello, 0), /locked/);
  // A line with no words is called by its clip.
  const bare = addLineClip(lane.doc, lane.id, { id: "7", set: hello.set, clip: "m_0000000000000007", seconds: 1 }, 0);
  assert.equal(lineLabel(lineTrackOf(bare.doc, ana)!.clips[0]), "m_0000000000000007");
});

test("a scene with lines is written and read again; a lane with no actor's track is refused", () => {
  const { doc, ana } = scene();
  const lane = addLineTrack(doc, ana);
  const made = setVoice(addLineClip(lane.doc, lane.id, hello, 1).doc, lane.id, { tag: "ana", id: "42" });
  const again = parseDoc(formatDoc(made));
  assert.deepEqual(again, made);
  assert.deepEqual(voiceOf(lineTrackOf(again, ana)!), { tag: "ana", id: "42" });
  assert.equal(voiceOf(lineTrackOf(setVoice(again, lane.id, undefined), ana)!), undefined);
  // A file whose lane stands apart from its actor is read with the lane under the actor.
  const apart = { ...made, tracks: [made.tracks[1], made.tracks[2], made.tracks[0], made.tracks[3]] };
  assert.deepEqual(parseDoc(formatDoc(apart)).tracks.map((t) => t.kind), ["weather", "actor", "line", "actor"]);
  const orphan = { ...made, tracks: made.tracks.filter((t) => t.id !== ana) };
  assert.throws(() => parseDoc(formatDoc(orphan)), /line lane with no actor's track/);
});

test("a copied actor track takes its line lane along", () => {
  const { doc, ana } = scene();
  const lane = addLineTrack(doc, ana);
  const made = addLineClip(lane.doc, lane.id, hello, 1).doc;
  const pasted = pasteTrack(made, made.tracks[0], lineTrackOf(made, ana));
  const copy = pasted.doc.tracks[pasted.doc.tracks.length - 2];
  const copyLane = pasted.doc.tracks[pasted.doc.tracks.length - 1];
  assert.equal(copy.id, pasted.id);
  assert.equal(copyLane.kind, "line");
  assert.equal(copyLane.of, copy.id);
  assert.notEqual(copyLane.id, lane.id);
  assert.deepEqual(lineOf(copyLane.clips[0]), hello);
  // Every id in the scene is still its own.
  const ids = pasted.doc.tracks.flatMap((t) => [t.id, ...t.clips.map((c) => c.id)]);
  assert.equal(new Set(ids).size, ids.length);
  assert.doesNotThrow(() => parseDoc(formatDoc(pasted.doc)));
  assert.throws(() => pasteTrack(made, lineTrackOf(made, ana)!), /copied with its actor/);
});

test("the notes: not in the game yet, too soon after the line before, nobody to say it", () => {
  const { doc, ana, ben } = scene();
  const lane = addLineTrack(doc, ana);
  let d = addLineClip(lane.doc, lane.id, hello, 0).doc; // 0 to 1.5
  d = addLineClip(d, lane.id, later, 2).doc; // 2 to 2.8: half a second after the first
  d = addLineClip(d, lane.id, { ...later, id: "1003" }, 2.8 + SceneTail).doc; // far enough
  const [first, second, third] = lineTrackOf(d, ana)!.clips;
  const notes = lineNotes(d);
  assert.deepEqual(notes.map((n) => [n.kind, n.clip]), [["tooSoon", second.id], ["notYet", undefined]]);
  assert.match(notes[0].text, /starts 0\.5 s after the line before it/);
  // Each line's inspector shows its own notes and the lane's.
  const { notes: all } = cuesOf(d);
  const laneNow = lineTrackOf(d, ana)!;
  assert.deepEqual(notesFor(all, laneNow, first).map((n) => n.kind), ["line"]);
  assert.equal(notesFor(all, laneNow, second).length, 2);
  assert.equal(notesFor(all, laneNow, third).length, 1);
  // Ben has no character: his line has nobody to say it. A muted lane says nothing.
  const bens = addLineTrack(d, ben);
  const withBen = addLineClip(bens.doc, bens.id, hello, 0).doc;
  assert.ok(lineNotes(withBen).some((n) => n.kind === "noSpeaker" && n.track === bens.id));
  assert.equal(lineNotes(setTrack(withBen, bens.id, { mute: true })).filter((n) => n.track === bens.id).length, 0);
});

test("the voice offered first for an actor: its name, its first name, or the one voice that holds it", () => {
  const all = [
    { tag: "ana", id: "1" },
    { tag: "ana_example", id: "2" },
    { tag: "old_ben_the_fixer", id: "3" },
    { tag: "cora_one", id: "4" },
    { tag: "cora_two", id: "5" },
  ];
  assert.equal(guessVoice(all, "Ana Éxample")?.id, "2"); // the whole name, accents aside
  assert.equal(guessVoice(all, "Ana Other")?.id, "1"); // the first name
  assert.equal(guessVoice(all, "Ben")?.id, "3"); // one voice has the word
  assert.equal(guessVoice(all, "Cora"), undefined); // two do: no guess
  assert.equal(guessVoice(all, "Dee"), undefined);
  assert.equal(guessVoice(all, undefined), undefined);
});

test("a line spoken in another language reads as its translation, not as the game's markup", () => {
  const raw = '<kiroshi l="jpn" o="made up" t="Good evening, friend." b="" a=""/>';
  assert.equal(plainWords(raw), "Good evening, friend.");
  assert.equal(plainWords('Wait. <kiroshi l="jpn" o="x" t="Not &quot;yet&quot;." /> Go.'), 'Wait. Not "yet". Go.');
  assert.equal(plainWords("Plain  words."), "Plain words.");
  assert.equal(plainWords("<i></i>"), undefined);
  // A clip saved with the markup is shown without it.
  const { doc, ana } = scene();
  const lane = addLineTrack(doc, ana);
  const made = addLineClip(lane.doc, lane.id, { ...hello, text: raw }, 0);
  assert.equal(lineLabel(lineTrackOf(made.doc, ana)!.clips[0]), "Good evening, friend.");
});

test("a line's tooltip has its words in full, its speaker and its time", () => {
  const { doc, ana } = scene();
  const lane = addLineTrack(doc, ana);
  let d = addLineClip(lane.doc, lane.id, hello, 0).doc;
  d = addLineClip(d, lane.id, later, 2).doc;
  const track = lineTrackOf(d, ana)!;
  const tip = clipTip(d, track, track.clips[0], { labelShown: true });
  assert.equal(tip.title, "Line");
  assert.deepEqual(tip.facts, [["Says", "Hello there."], ["Speaker", "Ana Example"], ["When", "0:00.00 to 0:01.50 (1.5 s)"]]);
  assert.deepEqual(tip.warnings, ["In the game: 1 note in the inspector"]);
  const soon = clipTip(d, track, track.clips[1], { labelShown: true });
  assert.ok(soon.warnings.some((w) => /no voice file/.test(w)));
  assert.ok(soon.warnings.some((w) => /Too soon/.test(w)));
});
