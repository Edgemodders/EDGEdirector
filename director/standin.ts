// A stand-in for EDGEdirector with no game running, for hand tests and rounds by script
// (docs/testing.md). It runs the Director's own steps (play.mjs, stage.ts, floor.ts, inbox.mjs)
// against a made-up world that prints every call instead of making it, and serves the window's
// page to a browser on this PC only (127.0.0.1), with a small stand-in for REDnode's `channel`.
//   node dist/director-standin.mjs                 plays whatever EDGEdirector or the page sends
//   node dist/director-standin.mjs --fail spawn    the named call fails (write, spawn, use, jump, load)
//   node dist/director-standin.mjs --write-ms 3000 the first workspot takes that long to write
//   node dist/director-standin.mjs --port 4173     the page's port (0 for no page)
//   node dist/director-standin.mjs --kit <file>    REDnode's UI kit (its packages/ui/src/rednode-ui.js), so the page looks as in the game
//   node dist/director-standin.mjs --channel       also stands in for REDnode's editor channel, which Play in Game in VS Code calls:
//                                                  it writes %LOCALAPPDATA%\REDnode\editor.json (never over a running REDnode's) and
//                                                  answers /editor/info and /editor/service.call on 127.0.0.1, with the file's token
//     --deny            the player says Deny in the game: every call is a 403
//     --allow-ms 4000   the player takes that long to click Allow, the first time a tool calls
//     --unlinked        REDnode runs and the game is not linked: a 409
//     --no-app          REDnode runs and the game app is not switched on: a 404
// It uses %LOCALAPPDATA%\EDGEdirector\play and the Desk, as the real one does: set LOCALAPPDATA to try it apart.
import * as crypto from "node:crypto";
import * as fs from "node:fs";
import * as os from "node:os";
import * as http from "node:http";
import * as path from "node:path";
import { fileURLToPath } from "node:url";
import { deskDir } from "../src/desk";
import { callsOf, type Caller } from "./calls";
import { heartbeat, playDir, put } from "./inbox.mjs";
import { Player } from "./play.mjs";
import type { PageMessage, PlayNow, Snapshot } from "./protocol";
import { fetchSound } from "./sounds";
import { Stage, type PlayerLike } from "./stage";

declare const __VERSION__: string;
const version = __VERSION__;
const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? undefined : process.argv[i + 1];
};
const fail = arg("--fail");
const writeMs = Number(arg("--write-ms") ?? 300);
const port = Number(arg("--port") ?? 4173);
const lineMs = Number(arg("--line-ms") ?? 1500);
const kit = arg("--kit");

let n = 0;
const said = (name: string, ...args: unknown[]) => console.log(`${new Date().toISOString().slice(11, 23)}  ${name} ${args.map((a) => JSON.stringify(a)).join(" ")}`);
const call = async <T>(name: string, args: unknown[], answer: T, ms = 20): Promise<T> => {
  said(name, ...args);
  await new Promise((r) => setTimeout(r, ms));
  if (fail === name) throw new Error(`the stand-in was told to fail ${name}`);
  return answer;
};
type Id = { hash: string };
const world = {
  // Each clip is printed with its set and its animation, so a made clip's own set can be read here.
  writeWorkspot: (name: string, o: { rig: string; clips: { name: string; set?: string; anim?: string }[]; swap: boolean }) => call("write", [name, { rig: o.rig, clips: o.clips.map((c) => `${c.name} = ${c.set ?? "?"} : ${c.anim ?? "?"}`), swap: o.swap }], { path: `standin\\${name}.workspot` }, writeMs),
  spawn: (o: unknown) => call("spawn", [o], { id: { hash: `standin${++n}` } }),
  // V as an actor: V's id is the word "player"; --fail use-player stands in for a V the game does not give.
  useWorkspot: (id: Id | "player", o: unknown) => (id === "player" ? call("use-player", [o], { id, started: true }) : call("use", [id.hash, o], { id, started: true })),
  jumpWorkspot: (id: Id | "player", to: string) => call("jump", [id === "player" ? id : id.hash, to], true, 5),
  stopWorkspot: (id: Id | "player", o?: unknown) => call("free", [id === "player" ? id : id.hash, ...(o ? [o] : [])], true, 5),
  remove: (id: Id) => call("remove", [id.hash], true, 5),
  move: (id: Id, position: unknown, _orientation: unknown, yaw: number) => call("move", [id.hash, position, yaw], true, 5),
  setWeather: (state: string, o: unknown) => call("weather", [state, o], { applied: true, changed: true, state }, 5),
  resetWeather: () => call("weather-back", [], { held: false }, 5),
  load: (scene: { objects: { id: string }[] }, o: unknown) => call("load", [scene.objects.map((x) => x.id), o], { skipped: [], notes: [] }),
  unload: (name: string) => call("unload", [name], 1, 5),
};
// V stands at the world's middle, facing north, until Go There moves them.
let v = { x: 0, y: 0, z: 0, fx: 0, fy: 1 };

const listeners = new Set<http.ServerResponse>();
let lastState: Snapshot | undefined;
let stage: Stage | undefined;
const player = new Player({
  world,
  player: async () => v,
  // V as an actor: the stand-in's V has the feminine body, or the one named with --body; V's
  // workspot calls are printed as the cast's are, with "player" for the id.
  body: async () => (process.argv.includes("--body") ? process.argv[process.argv.indexOf("--body") + 1] : "wa"),
  teleport: async (to: { x: number; y: number; z: number; yaw: number }) => {
    said("teleport", to);
    const r = (to.yaw * Math.PI) / 180;
    v = { x: to.x, y: to.y, z: to.z, fx: -Math.sin(r), fy: Math.cos(r) };
  },
  // D6b: the sounds are printed, not heard. A file is still copied, into the play folder, as the real one copies it into its data folder.
  audio: {
    play: (file: string, o: unknown) => call("sound", [path.basename(file), o], { stop: (so?: { fadeOut?: number }) => call("sound-stop", [path.basename(file), so], undefined, 1) }, 5),
    event: (name: string) => call("game-sound", [name], { stop: () => call("game-sound-stop", [name], undefined, 1) }, 5),
  },
  soundFile: async (from: string) => fetchSound(from, path.join(playDir(), "standin-data")),
  freeze: (id: Id, on: boolean) => call(on ? "hold" : "release", [id.hash], undefined, 5),
  // D6c: the scene's cameras are printed: made, put in place with a lens, switched on (with the
  // glide's seconds, 0 for a cut), the view given back to V, switched off, removed.
  cameras: {
    make: (name: string, position: unknown) => call("camera", [name, position], { name }, 5),
    aim: (cam: { name: string }, position: unknown, yaw: number, pitch: number, fov: number) => call("shot", [cam.name, position, { yaw, pitch, fov }], undefined, 5),
    // Moving shots: the steps are not printed one by one (they come about every 16 ms here, one timer tick: the lens goes with the move); the line `moved` sums a shot up.
    put: () => new Promise<void>((r) => setTimeout(r, 15)),
    lens: () => new Promise<void>((r) => setTimeout(r, 1)),
    on: (cam: { name: string }, blend: number) => call("camera-on", [cam.name, blend], undefined, 2),
    toV: (blend: number) => call("view-back", [blend], undefined, 2),
    off: (cam: { name: string }) => call("camera-off", [cam.name], undefined, 1),
    remove: (cam: { name: string }) => call("camera-remove", [cam.name], true, 1),
  },
  // Lines (LN4): the swap and each line's scene are printed. A line's scene ends after --line-ms
  // (1500 by default), as REDnode's scenes.play answers at the scene's end; --no-lines stands in for
  // a REDnode from before 0.92.3, which has neither call.
  ...(process.argv.includes("--no-lines")
    ? {}
    : {
        archives: { reload: (files: string[], o: unknown) => call("swap", [files.map((f) => path.basename(f)), o], { reloaded: files, failed: [], via: "standin", ms: 1 }, 5) },
        scenes: {
          play: async (fact: string, o: { people: Id[] }) => {
            await call("line", [fact, o.people.map((p) => p.hash)], undefined, lineMs);
            said("line-end", fact);
            return { ended: true, ms: lineMs };
          },
        },
      }),
  log: (text: string) => said("moved", text),
  report: (state: PlayNow) => {
    put(playDir(), "state.json", { ...state, version });
    said("state", state.state, state.text);
    stage?.publish();
  },
}) as unknown as PlayerLike;
stage = new Stage({
  player,
  version,
  desk: deskDir(),
  playDir: playDir(),
  publish: (state) => {
    lastState = state;
    for (const res of listeners) res.write(`data: ${JSON.stringify({ type: "state", state })}\n\n`);
  },
  whereV: async () => v,
  teleport: async (to) => {
    said("teleport", to);
    const r = (to.yaw * Math.PI) / 180;
    v = { x: to.x, y: to.y, z: to.z, fx: -Math.sin(r), fy: Math.cos(r) };
  },
  pin: (at, title) => call("pin", [title, at], ++n, 5),
  unpin: (id) => call("unpin", [id], true, 5),
});
const floor = stage;
heartbeat(version);
const calls = callsOf(floor, player, version);
setInterval(() => {
  void (async () => {
    floor.refresh();
    await floor.measure();
    if (JSON.stringify(floor.snapshot()) !== JSON.stringify(lastState)) floor.publish();
  })();
}, 2000);

// ---- the window's page, for a browser on this PC ---------------------------------------------

/** REDnode's `channel` for the page: what it posts goes to this process, and the state comes back as server-sent events. */
const Stub = `export const channel = {
  post: (data) => void fetch("/post", { method: "POST", body: JSON.stringify(data) }),
  on: (handler) => { const s = new EventSource("/events"); s.onmessage = (e) => handler(JSON.parse(e.data)); return () => s.close(); },
};`;
const here = path.dirname(fileURLToPath(import.meta.url));
const pageDir = path.join(here, "director");
const types: Record<string, string> = { ".html": "text/html; charset=utf-8", ".js": "text/javascript; charset=utf-8" };

if (port) {
  http
    .createServer((req, res) => {
      const url = (req.url ?? "/").split("?")[0];
      // Only pages this stand-in served may post to it: a page of another site is refused by its Origin.
      const origin = req.headers.origin;
      if (origin && origin !== `http://127.0.0.1:${port}`) return void res.writeHead(403).end();
      if (req.method === "POST" && url === "/post") {
        let body = "";
        req.on("data", (c) => (body += c));
        req.on("end", () => {
          try {
            const m = JSON.parse(body) as PageMessage;
            said("page", m);
            void floor.handle(m);
            res.writeHead(204).end();
          } catch {
            res.writeHead(400).end();
          }
        });
        return;
      }
      if (url === "/events") {
        res.writeHead(200, { "Content-Type": "text/event-stream", "Cache-Control": "no-cache" });
        listeners.add(res);
        // A page that connects after its hello was answered still gets the state.
        res.write(`data: ${JSON.stringify({ type: "state", state: floor.snapshot() })}

`);
        req.on("close", () => listeners.delete(res));
        return;
      }
      if (kit && url === "/rednode-ui.js") return void res.writeHead(200, { "Content-Type": types[".js"] }).end(fs.readFileSync(kit));
      if (url === "/rednode-stub.js") return void res.writeHead(200, { "Content-Type": types[".js"] }).end(Stub);
      // A browser asks for an icon by itself: there is none, and that is no fault.
      if (url === "/favicon.ico") return void res.writeHead(204).end();
      const name = url === "/" ? "index.html" : path.basename(url);
      const file = path.join(pageDir, name);
      if (!types[path.extname(name)] || !fs.existsSync(file)) return void res.writeHead(404).end();
      let text = fs.readFileSync(file, "utf8");
      // The browser has no rednode:// addresses: the kit is left out, and `rednode` is the stub.
      if (name === "index.html") text = text.replace('<script src="rednode://ui/rednode-ui.js"></script>', kit ? '<script src="/rednode-ui.js"></script>' : "").replace("rednode://sdk/index.js", "/rednode-stub.js").replace("background: transparent;", "background: #08090d;");
      res.writeHead(200, { "Content-Type": types[path.extname(name)], "Cache-Control": "no-store" }).end(text);
    })
    .listen(port, "127.0.0.1", () => console.log(`The window's page: http://127.0.0.1:${port}/ (this PC only)`));
}
// ---- REDnode's editor channel, for Play in Game in VS Code -----------------------------------

/** True when a process with this id runs. */
const runs = (pid: unknown) => {
  if (typeof pid !== "number") return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
};

if (process.argv.includes("--channel")) {
  const deny = process.argv.includes("--deny");
  const unlinked = process.argv.includes("--unlinked");
  const noApp = process.argv.includes("--no-app");
  const allowMs = Number(arg("--allow-ms") ?? 0);
  const token = crypto.randomBytes(16).toString("hex");
  const file = path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "REDnode", "editor.json");
  /** Each tool's answer in the Editor request window: asked once, kept until this stand-in ends. */
  const allowed = new Map<string, Promise<boolean>>();
  const answer = (res: http.ServerResponse, status: number, body: unknown) => res.writeHead(status, { "Content-Type": "application/json" }).end(JSON.stringify(body));
  const run = async (body: { editor?: string; package?: string; call?: string; args?: unknown[] }, res: http.ServerResponse) => {
    if (unlinked) return answer(res, 409, { ok: false, reason: "The game is not linked to REDnode" });
    if (typeof body.editor !== "string" || typeof body.call !== "string") return answer(res, 400, { ok: false, reason: "A service call needs editor, package and call" });
    if (body.package !== "edgedirector" || noApp) return answer(res, 404, { ok: false, reason: `No package "${body.package}" is running` });
    const key = `${body.editor}>${body.package}`;
    if (!allowed.has(key)) {
      said("editor-request", body.editor, body.package, deny ? "Deny" : allowMs ? `Allow in ${allowMs} ms` : "Allow");
      allowed.set(key, new Promise((r) => setTimeout(() => r(!deny), deny ? 0 : allowMs)));
    }
    if (!(await allowed.get(key))) return answer(res, 403, { ok: false, reason: `The player denied ${body.editor}` });
    const caller: Caller = { editor: body.editor, name: `editor:${body.editor}` };
    const args = Array.isArray(body.args) ? body.args : [];
    said("service", body.call, body.editor);
    try {
      let result: unknown;
      if (body.call === "hello") result = calls.hello();
      else if (body.call === "play") result = await calls.play(args[0], caller);
      else if (body.call === "stop") result = await calls.stop(caller);
      else if (body.call === "state") result = calls.state();
      else return answer(res, 422, { ok: false, reason: `edgedirector has no function "${body.call}"` });
      answer(res, 200, { ok: true, result });
    } catch (e) {
      answer(res, 422, { ok: false, reason: (e as Error).message });
    }
  };
  let before: { pid?: unknown } | undefined;
  try {
    before = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    // No file: nothing to guard.
  }
  if (before && runs(before.pid)) {
    console.log(`No channel: ${file} belongs to a REDnode (or a stand-in) that is running. Set LOCALAPPDATA to a scratch folder to try the channel apart.`);
  } else {
    const server = http.createServer((req, res) => {
      const url = (req.url ?? "/").split("?")[0];
      // As REDnode: this PC only, no web pages, and the token of this run.
      if (req.headers.origin) return void answer(res, 403, { ok: false, reason: "Requests from web pages are refused" });
      if (req.headers.authorization !== `Bearer ${token}`) return void answer(res, 401, { ok: false, reason: "Not this run's token" });
      if (req.method === "GET" && url === "/editor/info") return void answer(res, 200, { ok: true, version: "0.80.0-standin", connected: !unlinked });
      if (req.method === "POST" && url === "/editor/service.call") {
        let text = "";
        req.on("data", (c) => (text += c));
        req.on("end", () => {
          try {
            void run(JSON.parse(text), res);
          } catch {
            answer(res, 400, { ok: false, reason: "A bad body" });
          }
        });
        return;
      }
      answer(res, 404, { ok: false, reason: "No such call" });
    });
    server.listen(0, "127.0.0.1", () => {
      const at = (server.address() as { port: number }).port;
      fs.mkdirSync(path.dirname(file), { recursive: true });
      fs.writeFileSync(file, JSON.stringify({ port: at, token, pid: process.pid }));
      console.log(`The editor channel's stand-in: 127.0.0.1:${at}, written to ${file}${deny ? "; the player denies" : ""}${unlinked ? "; the game is not linked" : ""}${noApp ? "; the game app is not running" : ""}`);
    });
    const tidy = () => {
      try {
        if (JSON.parse(fs.readFileSync(file, "utf8")).pid === process.pid) fs.rmSync(file, { force: true });
      } catch {
        // Gone already.
      }
    };
    process.on("exit", tidy);
    process.on("SIGINT", () => process.exit(0));
    process.on("SIGTERM", () => process.exit(0));
  }
}
console.log(`EDGEdirector stand-in ${version}; the Desk is ${deskDir()}; its play folder is ${playDir()}. Ctrl+C stops it.`);
