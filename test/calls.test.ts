// Play in Game through REDnode (docs/play-through-rednode.md): what the game app's service offers
// (director/calls.ts) against a made-up world, and the extension's check and calls (src/play.ts)
// through a small stand-in for REDnode's editor channel. Made-up names; no REDnode and no game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as http from "node:http";
import * as os from "node:os";
import * as path from "node:path";
import { callsOf, type Calls } from "../director/calls";
import { heartbeat } from "../director/inbox.mjs";
import { Player } from "../director/play.mjs";
import type { Snapshot } from "../director/protocol";
import { Stage, type PlayerLike } from "../director/stage";
import { ChannelError } from "../src/channel";
import type { CueSheet } from "../src/cues";
import { newScene } from "../src/desk";
import { alive, askState, DirectorVersion, playId, ready, sendPlay, sendStop } from "../src/play";

const sheet: CueSheet = {
  cues: 1,
  scene: "Alley talk",
  length: 0.2,
  anchor: { mode: "player", distance: 3 } as CueSheet["anchor"],
  cast: [{ track: "t1", name: "Ana", record: "Character.Ana", rig: "w.rig", at: { x: 0, y: 0, yaw: 0 }, clips: [{ name: "c1", set: "a.anims", anim: "stand" }] }],
  timeline: [{ t: 0, track: "t1", jump: "c1" }],
};

/** The game app's own parts over a made-up world, in a scratch folder. */
function app(root: string, version = DirectorVersion) {
  let n = 0;
  const done: string[] = [];
  const note = async <T>(text: string, answer: T): Promise<T> => (done.push(text), answer);
  const world = {
    writeWorkspot: (name: string) => note("write", { path: `ws\\${name}.workspot` }),
    spawn: () => note("spawn", { id: { hash: `e${++n}` } }),
    useWorkspot: (id: { hash: string }) => note("use", { id, started: true }),
    jumpWorkspot: () => note("jump", true),
    remove: () => note("remove", true),
    move: () => note("move", true),
    load: () => note("load", {}),
    unload: () => note("unload", 1),
  };
  const player = new Player({ world, player: async () => ({ x: 0, y: 0, z: 0, fx: 0, fy: 1 }), warmMs: 2, leadMs: 2 }) as unknown as PlayerLike;
  const states: Snapshot[] = [];
  const desk = path.join(root, "desk");
  const stage = new Stage({ player, version, desk, playDir: path.join(root, "play"), publish: (s) => states.push(s), whereV: async () => ({ x: 0, y: 0, z: 0, fx: 0, fy: 1 }), teleport: async () => undefined, pin: async () => 1, unpin: async () => undefined });
  return { calls: callsOf(stage, player, version), states, done, desk, player };
}

/** REDnode's channel over `calls`, as its notes say it answers. `mode` is what the player or the game does. */
async function channel(root: string, calls: Calls | undefined, mode: { deny?: boolean; unlinked?: boolean; rednode?: string } = {}) {
  const server = http.createServer((req, res) => {
    const answer = (status: number, body: unknown) => res.writeHead(status, { "content-type": "application/json" }).end(JSON.stringify(body));
    let text = "";
    req.on("data", (c) => (text += c));
    req.on("end", () => {
      void (async () => {
        if (req.headers.authorization !== "Bearer t") return answer(401, { ok: false, reason: "bad token" });
        if (req.url === "/editor/info") return answer(200, { ok: true, version: mode.rednode ?? "0.80.0", connected: !mode.unlinked });
        const body = JSON.parse(text) as { editor: string; package: string; call: keyof Calls; args?: unknown[] };
        if (!calls || body.package !== "edgedirector") return answer(404, { ok: false, reason: `No package "${body.package}" is running` });
        if (mode.deny) return answer(403, { ok: false, reason: `The player denied ${body.editor}` });
        const fn = calls[body.call] as ((...a: unknown[]) => unknown) | undefined;
        if (typeof fn !== "function") return answer(422, { ok: false, reason: `edgedirector has no function "${body.call}"` });
        try {
          const caller = { editor: body.editor, name: `editor:${body.editor}` };
          answer(200, { ok: true, result: await (body.call === "play" ? calls.play(body.args?.[0], caller) : body.call === "stop" ? calls.stop(caller) : fn()) });
        } catch (e) {
          answer(422, { ok: false, reason: (e as Error).message });
        }
      })();
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const file = path.join(root, `editor-${Math.random().toString(36).slice(2)}.json`);
  fs.writeFileSync(file, JSON.stringify({ port: (server.address() as { port: number }).port, token: "t", pid: process.pid }));
  return {
    file,
    close: async () => {
      server.closeAllConnections();
      await new Promise((r) => server.close(r));
    },
  };
}

const until = async (what: () => boolean | Promise<boolean>, ms = 3000) => {
  const end = Date.now() + ms;
  while (!(await what()) && Date.now() < end) await new Promise((r) => setTimeout(r, 10));
  assert.ok(await what(), "waited too long");
};

test("Play in Game through the channel: the first state at once, the play followed by its id, Stop", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-calls-"));
  const a = app(root);
  const c = await channel(root, a.calls);
  try {
    assert.deepEqual(await ready(DirectorVersion, { file: c.file }), { ok: true, version: DirectorVersion });
    const talk = newScene("Alley talk", a.desk);
    const id = playId();
    const first = await sendPlay({ id, file: talk.file, sheet }, { file: c.file });
    // The answer is this play's own state, whatever was in the game before.
    assert.equal(first.id, id);
    assert.ok(["writing", "spawning", "warming", "playing"].includes(first.state), first.state);
    await until(async () => (await askState({ file: c.file })).state === "playing");
    const now = await askState({ file: c.file });
    assert.deepEqual([now.id, typeof now.startedAt, now.length], [id, "number", 0.2]);
    // The window shows the play as VS Code's.
    const last = a.states[a.states.length - 1];
    assert.deepEqual([last.playing, last.from], [talk.file, "editor"]);
    // A second play takes the first one's place: its id is the news.
    const second = await sendPlay({ id: "p2", sheet }, { file: c.file });
    assert.equal(second.id, "p2");
    const stopped = await sendStop({ file: c.file });
    assert.equal(stopped.state, "stopped");
    assert.ok(a.done.includes("remove"));
    // A request with no cue sheet is refused in words.
    await assert.rejects(sendPlay({ id: "p3" } as never, { file: c.file }), (e: ChannelError) => e.reason === "failed" && /cue sheet/.test(e.message));
  } finally {
    await a.player.stop(true);
    await c.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("a play another mod sends is named in the window", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-calls-"));
  const a = app(root);
  try {
    const talk = newScene("Alley talk", a.desk);
    const s = await a.calls.play({ sheet, file: talk.file }, { id: "my-quest", name: "My Quest" });
    assert.ok(s.id, "a play with no id is given one");
    const last = a.states[a.states.length - 1];
    assert.deepEqual([last.from, last.fromName], ["mod", "My Quest"]);
    assert.deepEqual(a.calls.hello(), { app: "edgedirector", version: DirectorVersion });
  } finally {
    await a.player.stop(true);
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("why the game app cannot be called: each case by its name", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-calls-"));
  const a = app(root);
  const old = app(path.join(root, "old"), "0.7.3");
  // An app from before 0.8.0: a service with no hello.
  const { hello: _hello, ...before } = old.calls;
  const open: { close: () => Promise<void> }[] = [];
  const at = async (...args: Parameters<typeof channel>) => {
    const c = await channel(...args);
    open.push(c);
    return { file: c.file };
  };
  try {
    assert.deepEqual(await ready(DirectorVersion, { file: path.join(root, "none.json") }), { ok: false, why: "noRednode", text: "REDnode is not running" });
    assert.deepEqual(await ready(DirectorVersion, await at(root, a.calls, { rednode: "0.69.9" })), { ok: false, why: "oldRednode", running: "0.69.9" });
    assert.deepEqual(await ready(DirectorVersion, await at(root, a.calls, { unlinked: true })), { ok: false, why: "noGame" });
    assert.equal((await ready(DirectorVersion, await at(root, undefined))).ok, false);
    assert.equal(((await ready(DirectorVersion, await at(root, undefined))) as { why: string }).why, "noApp");
    assert.equal(((await ready(DirectorVersion, await at(root, a.calls, { deny: true }))) as { why: string }).why, "denied");
    assert.deepEqual(await ready("9.0.0", await at(root, a.calls)), { ok: false, why: "olderApp", running: DirectorVersion });
    assert.deepEqual(await ready(DirectorVersion, await at(root, before as Calls)), { ok: false, why: "olderApp" });
  } finally {
    for (const c of open) await c.close();
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the game app says it is alive, and clears a request left by an older extension", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-calls-"));
  try {
    const dir = path.join(root, "play");
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, "request.json"), "{}");
    const stop = heartbeat("0.8.0", dir);
    stop();
    assert.equal(alive(dir), "0.8.0");
    assert.equal(fs.existsSync(path.join(dir, "request.json")), false);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});
