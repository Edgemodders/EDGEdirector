// REDnode's editor channel as the extension calls it (src/channel.ts), against a small server on
// this PC that answers as REDnode's notes say it does. No REDnode and no game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as http from "node:http";
import * as os from "node:os";
import * as path from "node:path";
import { call, ChannelError, info, MaxCall } from "../src/channel";

type Answer = { status: number; body: unknown; wait?: number };
interface Seen {
  method: string;
  url: string;
  auth?: string;
  body?: { editor?: string; package?: string; call?: string; args?: unknown[] };
}

/** A stand-in for REDnode: `answer` decides each reply. Gives the editor.json to read and what was asked. */
async function rednode(answer: (seen: Seen) => Answer): Promise<{ file: string; seen: Seen[]; close: () => Promise<void> }> {
  const seen: Seen[] = [];
  const server = http.createServer((req, res) => {
    let text = "";
    req.on("data", (c) => (text += c));
    req.on("end", () => {
      const s: Seen = { method: req.method ?? "", url: req.url ?? "", auth: req.headers.authorization, body: text ? JSON.parse(text) : undefined };
      seen.push(s);
      const a = s.auth === "Bearer secret" ? answer(s) : { status: 401, body: { ok: false, reason: "bad token" } };
      setTimeout(() => res.writeHead(a.status, { "content-type": "application/json" }).end(JSON.stringify(a.body)), a.wait ?? 0);
    });
  });
  await new Promise<void>((r) => server.listen(0, "127.0.0.1", r));
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-channel-"));
  const file = path.join(dir, "editor.json");
  fs.writeFileSync(file, JSON.stringify({ port: (server.address() as { port: number }).port, token: "secret", pid: process.pid }));
  return {
    file,
    seen,
    close: async () => {
      server.closeAllConnections();
      await new Promise((r) => server.close(r));
      fs.rmSync(dir, { recursive: true, force: true });
    },
  };
}

const refused = async (run: () => Promise<unknown>): Promise<ChannelError> => {
  try {
    await run();
  } catch (e) {
    assert.ok(e instanceof ChannelError, String(e));
    return e;
  }
  throw new Error("The call was not refused");
};

test("a call names the tool, the package and the function, with the token, and answers the result", async () => {
  const r = await rednode((s) => (s.url === "/editor/info" ? { status: 200, body: { ok: true, version: "0.80.0", connected: true } } : { status: 200, body: { ok: true, result: { state: "writing", n: s.body?.args?.[0] } } }));
  try {
    assert.deepEqual(await info({ file: r.file }), { version: "0.80.0", connected: true });
    assert.deepEqual(await call("edgedirector", "play", [7], { file: r.file }), { state: "writing", n: 7 });
    assert.deepEqual(r.seen.map((s) => [s.method, s.url]), [
      ["GET", "/editor/info"],
      ["POST", "/editor/service.call"],
    ]);
    assert.deepEqual(r.seen[1].body, { editor: "EDGEdirector", package: "edgedirector", call: "play", args: [7] });
  } finally {
    await r.close();
  }
});

test("each refusal has its own name, and the app's words are kept", async () => {
  const cases: [number, string, string][] = [
    [409, "noGame", "the game is not linked"],
    [404, "noApp", "no such package"],
    [403, "denied", "the player denied it"],
    // A request window nobody answered is no Deny: REDnode stores nothing, and the next call asks again.
    [403, "noAnswer", "No answer in the game: allow EDGEdirector in the Editor request window"],
    // REDnode 0.105.3 on answers 408 for it.
    [408, "noAnswer", "No answer in the game yet"],
    [422, "failed", "play threw: the scene has nobody"],
    [400, "failed", "a bad body"],
  ];
  for (const [status, reason, words] of cases) {
    const r = await rednode(() => ({ status, body: { ok: false, reason: words } }));
    try {
      const e = await refused(() => call("edgedirector", "play", [], { file: r.file }));
      assert.deepEqual([e.reason, e.message, e.status], [reason, words, status]);
    } finally {
      await r.close();
    }
  }
});

test("no file, a file left from a game that ended, and another run's token all read as REDnode not running", async () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-channel-"));
  try {
    const none = path.join(dir, "none.json");
    assert.equal((await refused(() => info({ file: none }))).reason, "noRednode");
    // A port nothing listens on.
    const closed = await rednode(() => ({ status: 200, body: { ok: true } }));
    const stale = path.join(dir, "stale.json");
    fs.copyFileSync(closed.file, stale);
    await closed.close();
    assert.equal((await refused(() => info({ file: stale }))).reason, "noRednode");
    // A pid that no longer runs: not even asked.
    const r = await rednode(() => ({ status: 200, body: { ok: true, version: "1", connected: true } }));
    try {
      const door = JSON.parse(fs.readFileSync(r.file, "utf8"));
      const dead = path.join(dir, "dead.json");
      fs.writeFileSync(dead, JSON.stringify({ ...door, pid: 2 ** 30 }));
      assert.equal((await refused(() => info({ file: dead }))).reason, "noRednode");
      assert.equal(r.seen.length, 0);
      const wrong = path.join(dir, "wrong.json");
      fs.writeFileSync(wrong, JSON.stringify({ ...door, token: "old" }));
      assert.equal((await refused(() => info({ file: wrong }))).reason, "noRednode");
    } finally {
      await r.close();
    }
  } finally {
    fs.rmSync(dir, { recursive: true, force: true });
  }
});

test("a call that is too large is not sent, and one that gets no answer in time says so", async () => {
  const r = await rednode(() => ({ status: 200, body: { ok: true, result: 1 }, wait: 400 }));
  try {
    const big = await refused(() => call("edgedirector", "play", ["x".repeat(MaxCall)], { file: r.file }));
    assert.equal(big.reason, "failed");
    assert.match(big.message, /too large/);
    assert.equal(r.seen.length, 0);
    const late = await refused(() => call("edgedirector", "state", [], { file: r.file, timeout: 50 }));
    assert.deepEqual([late.reason, late.message], ["failed", "REDnode did not answer in time"]);
  } finally {
    await r.close();
  }
});
