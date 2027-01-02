// V as an actor (docs/v-as-an-actor.md): V's own skeleton as V's rig, and the game app's steps with
// the real V against a stand-in world (director/play.mjs). Made-up names; nothing is read from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import { Player, refusal } from "../director/play.mjs";
import type { CueSheet } from "../src/cues";
import { addAnimClip, addTrack, formatDoc, newDoc, parseDoc, PlayerRigs, setActor, unfit } from "../src/doc";

const soon = (ms: number) => new Promise((r) => setTimeout(r, ms));
const V = { x: 100, y: 200, z: 5, fx: 0, fy: 1 };

/** Ana plays one clip; V plays `v1` from 0.04 to 0.08 and `v2` from 0.12 to 0.16, in a scene 0.2 s long. */
const sheet = (more: Partial<CueSheet> = {}): CueSheet => ({
  cues: 1,
  scene: "Alley talk",
  length: 0.2,
  anchor: { mode: "player", distance: 3 } as CueSheet["anchor"],
  cast: [{ track: "t1", name: "Ana", record: "Character.Ana", rig: "w.rig", at: { x: -1, y: 0, yaw: 180 }, clips: [{ name: "c1", set: "a.anims", anim: "stand" }] }],
  player: { track: "t2", name: "V", body: "wa", rig: PlayerRigs.wa, clips: [{ name: "v1", set: "v.anims", anim: "wave" }, { name: "v2", set: "v.anims", anim: "sit" }], tier: 3 },
  timeline: [
    { t: 0, track: "t1", jump: "c1" },
    { t: 0.04, track: "t2", jump: "v1" },
    { t: 0.12, track: "t2", jump: "v2" },
  ],
  ends: [
    { t: 0.08, track: "t2" },
    { t: 0.16, track: "t2" },
    { t: 0.2, track: "t1" },
  ],
  ...more,
});

/** A stand-in for REDnode's world that notes every call; V's id is the word "player". */
function fakeWorld(answers: { use?: { started: boolean; why?: string } } = {}) {
  const calls: [string, ...unknown[]][] = [];
  let n = 0;
  const who = (id: { hash: string } | string) => (typeof id === "string" ? id : id.hash);
  const note = async <T>(name: string, args: unknown[], answer: T): Promise<T> => {
    calls.push([name, ...args]);
    return answer;
  };
  const world = {
    writeWorkspot: (name: string, o: unknown) => note("write", [name, o], { path: `ws\\${name}.workspot` }),
    spawn: (o: unknown) => note("spawn", [o], { id: { hash: `e${++n}` } }),
    useWorkspot: (id: { hash: string } | string, o: unknown) => note("use", [who(id), o], id === "player" ? (answers.use ?? { started: true }) : { id, started: true }),
    jumpWorkspot: (id: { hash: string } | string, to: string) => note("jump", [who(id), to], true),
    stopWorkspot: (id: { hash: string } | string, o?: unknown) => note("free", [who(id), o], true),
    remove: (id: { hash: string }) => note("remove", [id.hash], true),
  };
  return { world, calls, ofV: () => calls.filter((c) => c[1] === "player").map((c) => [c[0], c[0] === "use" ? (c[2] as { entry: string }).entry : c[2]]) };
}
const make = (world: unknown, more: Record<string, unknown> = {}) => new Player({ world, player: async () => V, body: async () => "wa", warmMs: 5, leadMs: 5, vLeadMs: 0, ...more });
const ended = async (player: Player) => {
  for (let i = 0; i < 150 && player.state().state !== "ended"; i++) await soon(20);
  await soon(30);
};

test("V's rig is V's own skeleton, and an NPC's animation does not fit it", () => {
  let doc = setActor(addTrack(newDoc("S"), "actor"), "t1", { player: "ma", name: "V", rig: "base\\made_up\\man.rig" });
  assert.equal(doc.tracks[0].actor?.rig, PlayerRigs.ma);
  const npc = addAnimClip(doc, "t1", { set: "a.anims", name: "idle", rig: "base\\made_up\\man.rig", seconds: 2 }, 0);
  assert.match(unfit(npc.doc.tracks[0], npc.doc.tracks[0].clips[0])!, /not for V: V needs one made for V's own skeleton \(player_man_skeleton\)/);
  const own = addAnimClip(doc, "t1", { set: "v.anims", name: "wave", rig: PlayerRigs.ma, seconds: 2 }, 0);
  assert.equal(unfit(own.doc.tracks[0], own.doc.tracks[0].clips[0]), undefined);
  // A scene saved before V as an actor kept the NPC base rig for V: it is read with V's skeleton.
  const old = JSON.parse(formatDoc(doc));
  old.tracks[0].actor.rig = "base\\made_up\\man.rig";
  doc = parseDoc(JSON.stringify(old));
  assert.equal(doc.tracks[0].actor?.rig, PlayerRigs.ma);
});

test("a sheet with V alone may play; V with no clips may not", () => {
  assert.equal(refusal(sheet({ cast: [] })), undefined);
  assert.match(refusal({ ...sheet(), player: { ...sheet().player!, clips: [] } })!, /V's track has no body, rig or clips/);
});

test("V is taken at V's first clip, jumps to the next, and is given back at the end of V's last", async () => {
  const { world, calls, ofV } = fakeWorld();
  const player = make(world);
  const s = await player.play({ id: "p1", sheet: sheet() });
  assert.equal(s.state, "playing");
  // V's workspot is written with the cast's, on V's skeleton, and the swap is with the last one.
  assert.deepEqual(calls.filter((c) => c[0] === "write").map((c) => [c[1], (c[2] as { rig: string; swap: boolean }).rig, (c[2] as { swap: boolean }).swap]), [["alley_talk_t1", "w.rig", false], ["alley_talk_t2", PlayerRigs.wa, true]]);
  // V is not spawned, and not held before V's first clip.
  assert.equal(calls.filter((c) => c[0] === "spawn").length, 1);
  assert.deepEqual(ofV(), []);
  assert.ok(!player.state().holdsV);
  await ended(player);
  assert.deepEqual(ofV(), [["use", "v1"], ["jump", "v2"], ["free", undefined]]);
  const use = calls.find((c) => c[0] === "use" && c[1] === "player")!;
  // With the tier, V's walking is blocked from the call on, by the game's own restriction.
  assert.deepEqual(use[2], { workspot: "ws\\alley_talk_t2.workspot", entry: "v1", tier: 3, restrictions: ["GameplayRestriction.NoMovement"] });
  const end = player.state();
  assert.equal(end.holdsV, false);
  assert.deepEqual(end.late!.filter((c) => c.track === "t2").map((c) => [c.jump, c.ok]), [["v1", true], ["v2", true]]);
  assert.deepEqual(end.notes, []);
});

test("Stop gives V back at once, and a play from the middle takes V into the clip of the moment", async () => {
  const { world, calls, ofV } = fakeWorld();
  const player = make(world);
  // From inside V's second clip: V is taken straight into it.
  await player.play({ id: "p1", sheet: sheet({ length: 5, ends: [{ t: 0.08, track: "t2" }, { t: 4, track: "t2" }] }), from: 0.13 });
  await soon(40);
  assert.deepEqual(ofV(), [["use", "v2"]]);
  assert.equal(player.state().holdsV, true);
  calls.length = 0;
  assert.equal((await player.stop()).state, "stopped");
  assert.deepEqual(calls.map((c) => c[0]), ["free", "remove"]);
  // At Stop V is given back at once (REDnode #84); at the end of V's last clip the softer exit is REDnode's.
  assert.deepEqual(calls[0], ["free", "player", { now: true }]);
  assert.equal(player.state().holdsV, false);
  // After V's last clip: V is not taken at all.
  calls.length = 0;
  await player.play({ id: "p2", sheet: sheet({ length: 5 }), from: 1 });
  await soon(40);
  assert.deepEqual(ofV(), []);
  await player.stop();
});

test("a refused restriction does not cost V the clip: V is taken again without it", async () => {
  const { world, calls } = fakeWorld();
  const w = world as unknown as Record<string, (...a: unknown[]) => unknown>;
  const was = w.useWorkspot;
  w.useWorkspot = (...a: unknown[]) => {
    const o = a[1] as { restrictions?: string[] };
    if (a[0] === "player" && o.restrictions) {
      calls.push(["use", "player", o]);
      return Promise.resolve({ started: false, why: "its restrictions were refused" });
    }
    return was(...a);
  };
  const player = make(world);
  await player.play({ id: "p1", sheet: sheet() });
  await ended(player);
  const uses = calls.filter((c) => c[0] === "use" && c[1] === "player").map((c) => Object.keys(c[2] as object).includes("restrictions"));
  assert.deepEqual(uses, [true, false]);
  assert.deepEqual(player.state().notes, []);
  assert.deepEqual(player.state().late!.filter((c) => c.track === "t2").map((c) => c.ok), [true, true]);
});

test("V is taken a little before V's first clip, and the jumps after it keep their time", async () => {
  // V's clips at 0.3 s and 0.5 s, taken 0.2 s early: the take comes about 0.1 s in, the jump at 0.5 s.
  const { world, calls } = fakeWorld();
  const times: [string, number][] = [];
  const start = Date.now();
  const w = world as unknown as Record<string, (...a: unknown[]) => unknown>;
  for (const name of ["useWorkspot", "jumpWorkspot"]) {
    const was = w[name];
    w[name] = (...a: unknown[]) => {
      if (a[0] === "player") times.push([name, Date.now() - start]);
      return was(...a);
    };
  }
  const player = make(world, { vLeadMs: 200 });
  const late = sheet({
    length: 0.7,
    timeline: [{ t: 0, track: "t1", jump: "c1" }, { t: 0.3, track: "t2", jump: "v1" }, { t: 0.5, track: "t2", jump: "v2" }],
    ends: [{ t: 0.4, track: "t2" }, { t: 0.65, track: "t2" }],
  });
  await player.play({ id: "p1", sheet: late });
  const began = Date.now() - start;
  await ended(player);
  assert.deepEqual(times.map((t) => t[0]), ["useWorkspot", "jumpWorkspot"]);
  const [take, jump] = times.map((t) => t[1] - began);
  // Generous bounds, for a busy PC: the take well before 0.3 s, the jump not before 0.5 s, and 0.3 s or more apart.
  assert.ok(take < 250, `the take came ${take} ms in`);
  assert.ok(jump >= 480, `the jump came ${jump} ms in`);
  assert.ok(jump - take >= 300, `the two were ${jump - take} ms apart`);
  assert.equal(calls.filter((c) => c[0] === "free").length, 1);
});

test("the other body, or a V the game does not give: V's track is left out and the rest plays", async () => {
  // The V in the game has the masculine body.
  let w = fakeWorld();
  let player = make(w.world, { body: async () => "ma" });
  let s = await player.play({ id: "p1", sheet: sheet() });
  assert.equal(s.state, "playing");
  assert.match(s.notes![0], /V's track is left out: its clips are made for V's feminine body, and the V in the game has the masculine one/);
  assert.equal(w.calls.filter((c) => c[0] === "write").length, 1);
  await ended(player);
  assert.deepEqual(w.ofV(), []);
  await player.stop();
  // V alone, and the wrong body: nothing to play, and it says why.
  s = await make(fakeWorld().world, { body: async () => "ma" }).play({ id: "p2", sheet: sheet({ cast: [], timeline: sheet().timeline.filter((c) => c.track === "t2") }) });
  assert.equal(s.state, "failed");
  assert.match(s.text, /V's track is left out/);
  // The game does not start V's workspot: said once, V is not held, and the cast plays on.
  w = fakeWorld({ use: { started: false, why: "V is in a vehicle" } });
  player = make(w.world);
  await player.play({ id: "p3", sheet: sheet() });
  await ended(player);
  const end = player.state();
  assert.equal(end.state, "ended");
  assert.deepEqual(end.notes, ["V did not start playing: V is in a vehicle"]);
  assert.ok(!end.holdsV);
  assert.deepEqual(end.late!.filter((c) => c.track === "t2").map((c) => c.ok), [false, false]);
});

test("a scene with a place moves V to V's mark before it starts", async () => {
  const { world } = fakeWorld();
  const moved: unknown[] = [];
  const player = make(world, { teleport: async (to: unknown) => void moved.push(to) });
  const placed = sheet({ anchor: { mode: "world", at: [10, 20, 3], yaw: 0 } as unknown as CueSheet["anchor"] });
  placed.player!.at = { x: 1, y: 2, yaw: 90 };
  const s = await player.play({ id: "p1", sheet: placed });
  assert.equal(s.state, "playing");
  assert.deepEqual(moved, [{ x: 11, y: 22, z: 3, yaw: 90 }]);
  await player.stop();
  // With no way to move V it is said, and V plays where V stands.
  const s2 = await make(fakeWorld().world).play({ id: "p2", sheet: placed });
  assert.match(s2.notes![0], /V was not moved to V's mark, and plays where V stands/);
});
