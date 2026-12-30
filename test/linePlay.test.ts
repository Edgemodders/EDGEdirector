// Lines (LN4): the player's part (director/play.mjs) against stand-ins for REDnode's world,
// `archives` and `scenes`: the swap before a play, a speaker's tag at the spawn, a line's fact at
// its time, a line let end before its speaker is removed, and what is left out when a part is
// missing. And what a play is given of a scene's lines (linesFor). Made-up names; nothing from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { Player } from "../director/play.mjs";
import type { CueSheet } from "../src/cues";
import { addAnimClip, addTrack, newDoc, setActor, type SceneDoc } from "../src/doc";
import { addLineClip, addLineTrack, type Line } from "../src/line";
import { linesFor, writeLines } from "../src/lineFiles";

const sheet = (lines: CueSheet["lines"], length = 0.4): CueSheet => ({
  cues: 1,
  scene: "Alley talk",
  length,
  anchor: { mode: "player", distance: 3 } as CueSheet["anchor"],
  cast: [
    { track: "t1", name: "Ana", record: "Character.Ana", rig: "w.rig", at: { x: 0, y: 0, yaw: 0 }, clips: [{ name: "c1", set: "a.anims", anim: "stand" }], tag: "edgedirector_t1" },
    { track: "t2", name: "Ben", record: "Character.Ben", rig: "m.rig", at: { x: 1, y: 0, yaw: 0 }, clips: [{ name: "c2", set: "b.anims", anim: "stand" }] },
  ],
  timeline: [
    { t: 0, track: "t1", jump: "c1" },
    { t: 0, track: "t2", jump: "c2" },
  ],
  ...(lines ? { lines } : {}),
});

/** A stand-in game: what was called, in order, and line scenes that end after `lineMs`. */
function game(lineMs = 60) {
  const calls: string[] = [];
  let n = 0;
  const note = async <T>(text: string, answer: T): Promise<T> => (calls.push(text), answer);
  return {
    calls,
    world: {
      writeWorkspot: (name: string) => note("write", { path: `ws\\${name}.workspot` }),
      spawn: (o: { tags?: string[] }) => note(`spawn${o.tags ? ` ${o.tags.join(",")}` : ""}`, { id: { hash: `e${++n}` } }),
      useWorkspot: (id: { hash: string }) => note("use", { id, started: true }),
      jumpWorkspot: () => note("jump", true),
      remove: (id: { hash: string }) => note(`remove ${id.hash}`, true),
      load: () => note("load", {}),
      unload: () => note("unload", 1),
    },
    archives: { reload: (files: string[], o: { refresh?: boolean }) => note(`swap ${files.join(",")} refresh:${o.refresh}`, { reloaded: files, failed: [] as { file: string; why: string }[] }) },
    scenes: {
      play: async (fact: string, o: { people: { hash: string }[] }) => {
        calls.push(`line ${fact} ${o.people.map((p) => p.hash).join(",")}`);
        await new Promise((r) => setTimeout(r, lineMs));
        calls.push(`line-end ${fact}`);
        return { ended: true, ms: lineMs };
      },
    },
  };
}
const V = { x: 0, y: 0, z: 0, fx: 0, fy: 1 };
const until = async (what: () => boolean, ms = 3000) => {
  const end = Date.now() + ms;
  while (!what() && Date.now() < end) await new Promise((r) => setTimeout(r, 5));
  assert.ok(what(), "waited too long");
};
const one = [{ t: 0.05, track: "t1", slot: 1, fact: "edgedirector_line_01", seconds: 0.1 }];
const packed = { archive: "D:\\scene\\lines\\packed\\edgedirector_lines.archive", key: "k1" };

test("a scene's lines: the archive is swapped in once, the speaker carries a tag, the line's fact is set at its time", async () => {
  const g = game();
  const p = new Player({ world: g.world, player: async () => V, archives: g.archives, scenes: g.scenes, warmMs: 5, leadMs: 5 });
  const st = await p.play({ id: "a", sheet: sheet(one), lines: packed });
  assert.equal(st.state, "playing");
  // The swap comes before anybody is spawned; only the speaker is spawned with a tag.
  assert.ok(g.calls.indexOf(`swap ${packed.archive} refresh:false`) < g.calls.indexOf("spawn edgedirector_t1"));
  assert.deepEqual(g.calls.filter((c) => c.startsWith("spawn")), ["spawn edgedirector_t1", "spawn"]);
  await until(() => g.calls.includes("line-end edgedirector_line_01"));
  // The line was said by the speaker's own person.
  assert.ok(g.calls.includes("line edgedirector_line_01 e1"));
  assert.ok((p.state().notes ?? []).some((n: string) => /Do not save the game while a line is being said/.test(n)));
  // Played again: the game has this archive already, so it is not swapped a second time.
  await p.play({ id: "b", sheet: sheet(one), lines: packed });
  assert.equal(g.calls.filter((c) => c.startsWith("swap")).length, 1);
  // Another scene's lines are swapped in.
  await p.play({ id: "c", sheet: sheet(one), lines: { archive: "D:\\other.archive", key: "k2" } });
  assert.equal(g.calls.filter((c) => c.startsWith("swap")).length, 2);
  await p.stop();
});

test("Stop lets a line that has started end before its speaker is removed", async () => {
  const g = game(150);
  const p = new Player({ world: g.world, player: async () => V, archives: g.archives, scenes: g.scenes, warmMs: 5, leadMs: 5 });
  await p.play({ id: "a", sheet: sheet(one, 5), lines: packed });
  await until(() => g.calls.includes("line edgedirector_line_01 e1"));
  const stopping = p.stop();
  await new Promise((r) => setTimeout(r, 30));
  // The line is still running: nobody is removed yet, and the window says why it waits.
  assert.equal(g.calls.some((c) => c.startsWith("remove")), false);
  assert.equal(p.state().text, "Waiting for a line to end");
  await stopping;
  assert.ok(g.calls.indexOf("line-end edgedirector_line_01") < g.calls.indexOf("remove e1"));
  assert.equal(p.state().state, "stopped");
});

test("a line that comes while the same actor's line still runs is left out, with a note", async () => {
  const g = game(200);
  // The line before runs 200 ms; the next one waits 20 ms for it, no longer.
  const p = new Player({ world: g.world, player: async () => V, archives: g.archives, scenes: g.scenes, warmMs: 5, leadMs: 5, lateMs: 20 });
  const two = [...one, { t: 0.1, at: 1.1, track: "t1", slot: 2, fact: "edgedirector_line_02", seconds: 0.1 }];
  await p.play({ id: "a", sheet: sheet(two, 5), lines: packed });
  // The note names the line's own time, not its scene's start.
  await until(() => (p.state().notes ?? []).some((n: string) => /at 1\.1 s was left out: the line before it had not ended/.test(n)));
  assert.equal(g.calls.some((c) => c.startsWith("line edgedirector_line_02")), false);
  await p.stop();
});

test("a line that comes just before the same actor's line has ended waits for it, and is said late", async () => {
  const g = game(200);
  const p = new Player({ world: g.world, player: async () => V, archives: g.archives, scenes: g.scenes, warmMs: 5, leadMs: 5, lateMs: 1000 });
  const two = [...one, { t: 0.1, track: "t1", slot: 2, fact: "edgedirector_line_02", seconds: 0.1 }];
  await p.play({ id: "a", sheet: sheet(two, 5), lines: packed });
  await until(() => g.calls.some((c) => c.startsWith("line edgedirector_line_02")));
  // After the first line's end, never beside it: a person is in one scene at a time.
  assert.ok(g.calls.indexOf("line-end edgedirector_line_01") < g.calls.findIndex((c) => c.startsWith("line edgedirector_line_02")));
  assert.equal((p.state().notes ?? []).some((n: string) => /left out/.test(n)), false);
  await p.stop();
});

test("the lines are left out, and the scene still plays, when a part is missing", async () => {
  const noted = async (deps: object, request: object) => {
    const g = game();
    const p = new Player({ world: g.world, player: async () => V, warmMs: 5, leadMs: 5, ...("with" in deps ? { archives: g.archives, scenes: g.scenes } : {}), ...deps });
    const st = await p.play({ id: "a", sheet: sheet(one), ...request });
    await new Promise((r) => setTimeout(r, 120));
    const out = { state: st.state, notes: p.state().notes as string[], calls: [...g.calls] };
    await p.stop();
    return out;
  };
  // An older REDnode: no scenes.play.
  let r = await noted({}, { lines: packed });
  assert.equal(r.state, "playing");
  assert.ok(r.notes.some((n) => /need REDnode 0\.92\.3 or later/.test(n)));
  assert.deepEqual(r.calls.filter((c) => c.startsWith("spawn")), ["spawn", "spawn"]);
  assert.equal(r.calls.some((c) => c.startsWith("line")), false);
  // The scenes were not written: the reason comes with the request, or none came at all.
  r = await noted({ with: true }, { lines: { why: "The lines are left out: made-up reason." } });
  assert.ok(r.notes.includes("The lines are left out: made-up reason."));
  assert.equal(r.calls.some((c) => c.startsWith("swap") || c.startsWith("line")), false);
  r = await noted({ with: true }, {});
  assert.ok(r.notes.some((n) => /did not come with the scene/.test(n)));
  // REDnode could not swap the archive in.
  r = await noted({ with: true, archives: { reload: async () => ({ reloaded: [], failed: [{ file: "x", why: "the game is at the main menu" }] }) } }, { lines: packed });
  assert.equal(r.state, "playing");
  assert.ok(r.notes.some((n) => /was not swapped into the game: the game is at the main menu/.test(n)));
  assert.equal(r.calls.some((c) => c.startsWith("line")), false);
});

test("what a play is given of a scene's lines: the packed archive while it is current, else why not", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-lineplay-"));
  const file = path.join(dir, "Alley.edgedir");
  let doc: SceneDoc = addTrack(newDoc("Alley"), "actor", "Ana");
  const ana = doc.tracks[0].id;
  doc = setActor(doc, ana, { record: "Character.Ana", name: "Ana", rig: "w.rig" });
  doc = addAnimClip(doc, ana, { set: "a.anims", name: "stand", rig: "w.rig", seconds: 9 }, 0).doc;
  const lane = addLineTrack(doc, ana);
  // No lines: nothing to give.
  assert.equal(linesFor(file, lane.doc), undefined);
  const line: Line = { id: "1001", set: "s.anims", clip: "f_00000000000003E9", seconds: 1, scene: "base\\x.scene", voiceTag: "42" };
  const withLine = addLineClip(lane.doc, lane.id, line, 2).doc;
  assert.match((linesFor(file, withLine) as { why: string }).why, /not written yet/);
  await writeLines(
    file,
    withLine,
    async ({ outDir }) => {
      fs.mkdirSync(outDir, { recursive: true });
      const f = path.join(outDir, "x.scene");
      fs.writeFileSync(f, "x");
      return { files: [f], errors: [], warnings: [] };
    },
    async (_from, outDir, name) => {
      const archive = path.join(outDir, `${name}.archive`);
      fs.writeFileSync(archive, "packed");
      return { archive };
    },
  );
  const given = linesFor(file, withLine) as { archive: string; key: string };
  assert.equal(given.archive, path.join(dir, "lines", "packed", "edgedirector_lines.archive"));
  assert.ok(given.key.length > 10);
  // A second line since: what is on disk is older than the scene.
  const changed = addLineClip(withLine, lane.id, { ...line, id: "1002" }, 8).doc;
  assert.match((linesFor(file, changed) as { why: string }).why, /changed since their game scenes were written/);
  fs.rmSync(dir, { recursive: true, force: true });
});

// Made animations in the game (MA3): the scene's own clips archive, swapped in before a workspot names its clips.
test("a scene's made clips: the archive is swapped in before the workspots are written, once for a key", async () => {
  const clips = { archive: "D:\\scene\\clips\\packed\\edgedirector_clips.archive", key: "c1" };
  const g = game();
  const p = new Player({ world: g.world, player: async () => V, archives: g.archives, scenes: g.scenes, warmMs: 5, leadMs: 5 });
  let st = await p.play({ id: "a", sheet: sheet(undefined), clips });
  assert.equal(st.state, "playing");
  const swap = `swap ${clips.archive} refresh:false`;
  assert.ok(g.calls.indexOf(swap) >= 0 && g.calls.indexOf(swap) < g.calls.indexOf("write"));
  await p.stop();
  // Played again: the game has this archive already.
  st = await p.play({ id: "b", sheet: sheet(undefined), clips });
  assert.equal(g.calls.filter((c) => c === swap).length, 1);
  await p.stop();
  // The clip was changed and packed again: a new key, a new swap.
  await p.play({ id: "c", sheet: sheet(undefined), clips: { ...clips, key: "c2" } });
  assert.equal(g.calls.filter((c) => c === swap).length, 2);
  await p.stop();
  // A REDnode with no archives call: the scene plays, and says the made clips may not.
  const old = game();
  const q = new Player({ world: old.world, player: async () => V, warmMs: 5, leadMs: 5 });
  st = await q.play({ id: "d", sheet: sheet(undefined), clips });
  assert.equal(st.state, "playing");
  assert.ok((q.state().notes ?? []).some((n: string) => /made animations may not play/.test(n)));
  await q.stop();
});
