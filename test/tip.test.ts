// A clip's tooltip (src/tip.ts): what it says for each kind of clip, and what it leaves out.
// Made-up names; nothing here is read from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import { addAnimClip, addTrack, addTransition, findClip, newDoc, renameClip, setActor, setPlay, setTrack, type Clip, type SceneDoc, type Track } from "../src/doc";
import { clipTip, clock } from "../src/tip";

const W = "base\\made_up\\woman.rig";
const M = "base\\made_up\\man.rig";
const SET = "base\\made_up\\moves.anims";
const anim = (name: string, seconds: number, rig = W) => ({ set: SET, name, rig, seconds });
const ana = { record: "Character.Ana", name: "Ana", appearance: "street", entity: "a.ent", rig: W };

/** Ana on t1 with walk (0 to 2) and sit (2 to 5). */
function scene(): SceneDoc {
  let doc = setActor(addTrack(newDoc("Alley"), "actor"), "t1", ana);
  doc = addAnimClip(doc, "t1", anim("walk", 2), 0).doc;
  return addAnimClip(doc, "t1", anim("sit", 3), 2).doc;
}
const tipOf = (doc: SceneDoc, id: string, options = {}) => {
  const f = findClip(doc, id)!;
  return clipTip(doc, f.track, f.clip, options);
};

test("the ruler's clock", () => {
  assert.equal(clock(2.5), "0:02.50");
  assert.equal(clock(75), "1:15.00");
});

test("an animation as it was added: when and where from, and its name only when the clip does not show it", () => {
  const doc = scene();
  assert.deepEqual(tipOf(doc, "c1", { labelShown: true }), {
    title: "Animation",
    facts: [
      ["When", "0:00.00 to 0:02.00 (2 s)"],
      ["From", "moves.anims"],
    ],
    warnings: [],
  });
  assert.deepEqual(tipOf(doc, "c1").facts[0], ["Animation", "walk"]);
});

test("a trim, a speed and loops are said only when they are not as made", () => {
  const doc = setPlay(scene(), "c2", { in: 0.5, out: 2.5, speed: 2, loops: 3 });
  const facts = tipOf(doc, "c2", { labelShown: true }).facts;
  assert.deepEqual(facts.slice(2), [
    ["Plays", "0.5 to 2.5 s of 3 s"],
    ["Speed", "2"],
    ["Loops", "3"],
  ]);
});

test("a clip with a name of its own says its animation too", () => {
  const doc = renameClip(scene(), "c1", "Enter");
  assert.deepEqual(tipOf(doc, "c1", { labelShown: true }).facts[0], ["Animation", "walk"]);
  assert.deepEqual(tipOf(doc, "c1").facts.slice(0, 2), [
    ["Name", "Enter"],
    ["Animation", "walk"],
  ]);
});

test("an unfit clip and a locked track are warned of", () => {
  let doc = addAnimClip(scene(), "t1", anim("lift", 1, M), 5).doc;
  doc = setTrack(doc, "t1", { lock: true });
  const said = tipOf(doc, "c3", { labelShown: true }).warnings;
  assert.ok(said[0].startsWith("Unfit: This animation is made for the rig man"));
  assert.ok(said.includes("The track is locked"));
});

test("a transition names its method, its ease and the clips it joins", () => {
  const made = addTransition(scene(), "t1", 2);
  const said = tipOf(made.doc, made.id);
  assert.equal(said.title, "Transition: Blend, smooth");
  assert.deepEqual(said.facts[1], ["Joins", "walk to sit"]);
});

test("the game's notes are counted, not written out", () => {
  // A trimmed start has no route into the game: the cue sheet says so on the clip.
  const doc = setPlay(scene(), "c2", { in: 1 });
  const said = tipOf(doc, "c2", { labelShown: true }).warnings;
  assert.ok(said.some((w) => /^In the game: \d+ notes? in the inspector$/.test(w)), said.join(" | "));
});

test("weather and sound clips", () => {
  const track = (kind: Track["kind"], clip: Clip): [SceneDoc, Track] => {
    const t: Track = { id: "t9", kind, name: "x", clips: [clip] };
    return [{ ...newDoc("S"), tracks: [t] }, t];
  };
  const rain: Clip = { id: "c1", kind: "weather", start: 1, length: 4, weather: { state: "WeatherPresets.Heavy_Rain", blend: 5 } };
  const [d1, t1] = track("weather", rain);
  const w = clipTip(d1, t1, rain);
  assert.equal(w.title, "Weather");
  assert.deepEqual(w.facts, [
    ["Weather", "Heavy rain"],
    ["When", "0:01.00 to 0:05.00 (4 s)"],
    ["Blend", "5 s"],
  ]);

  const song: Clip = { id: "c1", kind: "audio", start: 0, length: 3, sound: { file: "audio/song.ogg", seconds: 10, in: 2, volume: 0.5, fadeIn: 1, fadeOut: 0, category: "music" } };
  const [d2, t2] = track("audio", song);
  const s = clipTip(d2, t2, song, { labelShown: true, soundMissing: true });
  assert.equal(s.title, "Sound");
  assert.deepEqual(s.facts.slice(1), [
    ["Plays", "2 to 5 s of 10 s"],
    ["How", "volume 0.5, fade in 1 s"],
    ["Follows", "Music volume"],
  ]);
  assert.ok(s.warnings[0].startsWith("The file is not in the scene's folder"));

  const horn: Clip = { id: "c1", kind: "audio", start: 0, length: 1, sound: { event: "made_up_horn" } };
  const [d3, t3] = track("audio", horn);
  assert.equal(clipTip(d3, t3, horn).title, "Game sound");
  assert.deepEqual(clipTip(d3, t3, horn).facts[0], ["Sound", "made_up_horn"]);
});
