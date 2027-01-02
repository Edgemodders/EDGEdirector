// A packed mod against a made-up world, with no game (docs/pack.md, docs/testing.md): the mod's own
// runtime and EDGEdirector's player, with every call to the world printed instead of made.
//   node dist/pack-standin.mjs "<the mod's folder: ...\apps\<id>>" [--body ma] [--line-ms 1500]
// It reads orders on its input, one a line:
//   play <scene key or name>    stop    state    load (a save was loaded)
//   v <x> <y> <z>               puts V there (V starts at 0 0 0); a near start is looked for once a second
// Not in any package.
import * as fs from "node:fs";
import * as path from "node:path";
import * as readline from "node:readline";
import { Player } from "../director/play.mjs";
import { Runtime, type PlayerLike } from "./runtime";

const folder = process.argv[2];
if (!folder || folder.startsWith("--")) throw new Error("Give the packed mod's folder: the one with rednode-app.json");
const arg = (name: string) => {
  const i = process.argv.indexOf(name);
  return i < 0 ? undefined : process.argv[i + 1];
};
const lineMs = Number(arg("--line-ms") ?? 1500);
const manifest = JSON.parse(fs.readFileSync(path.join(folder, "rednode-app.json"), "utf8")) as { id: string; name: string; version: string };

let n = 0;
const said = (name: string, ...args: unknown[]) => console.log(`${new Date().toISOString().slice(11, 23)}  ${name} ${args.map((a) => JSON.stringify(a)).join(" ")}`);
const call = async <T>(name: string, args: unknown[], answer: T, ms = 10): Promise<T> => {
  said(name, ...args);
  await new Promise((r) => setTimeout(r, ms));
  return answer;
};
type Id = { hash: string };
const who = (id: Id | "player") => (id === "player" ? id : id.hash);
let v = { x: 0, y: 0, z: 0, fx: 0, fy: 1 };
const world = {
  writeWorkspot: (name: string, o: { rig: string; clips: { name: string; set?: string; anim?: string }[]; swap: boolean }) =>
    call("write", [name, { rig: o.rig, clips: o.clips.map((c) => `${c.name} = ${c.set ?? "?"} : ${c.anim ?? "?"}`), swap: o.swap }], { path: `standin\\${name}.workspot` }, 100),
  spawn: (o: unknown) => call("spawn", [o], { id: { hash: `standin${++n}` } }),
  useWorkspot: (id: Id | "player", o: unknown) => (id === "player" ? call("use-player", [o], { id, started: true }) : call("use", [id.hash, o], { id, started: true })),
  jumpWorkspot: (id: Id | "player", to: string) => call("jump", [who(id), to], true, 2),
  stopWorkspot: (id: Id | "player", o?: unknown) => call("free", [who(id), ...(o ? [o] : [])], true, 2),
  remove: (id: Id) => call("remove", [id.hash], true, 2),
  move: (id: Id, position: unknown, _o: unknown, yaw: number) => call("move", [id.hash, position, yaw], true, 2),
  setWeather: (state: string, o: unknown) => call("weather", [state, o], { applied: true, changed: true, state }, 2),
  resetWeather: () => call("weather-back", [], { held: false }, 2),
  load: (scene: { objects: { id: string }[] }, o: unknown) => call("load", [scene.objects.map((x) => x.id), o], { skipped: [], notes: [] }),
  unload: (name: string) => call("unload", [name], 1, 2),
};

let runtime: Runtime | undefined;
const player = new Player({
  world,
  player: async () => v,
  body: async () => arg("--body") ?? "wa",
  teleport: async (to: { x: number; y: number; z: number; yaw: number }) => {
    said("teleport", to);
    v = { ...v, x: to.x, y: to.y, z: to.z };
  },
  audio: {
    // A sound file must be in the mod's own folder: the print says whether it is.
    play: (file: string, o: unknown) => call("sound", [path.relative(folder, file).replace(/\\/g, "/"), fs.existsSync(file) ? "there" : "MISSING", o], { stop: (so?: unknown) => call("sound-stop", [path.basename(file), so], undefined, 1) }, 2),
    event: (name: string) => call("game-sound", [name], { stop: () => call("game-sound-stop", [name], undefined, 1) }, 2),
  },
  soundFile: async (file: string) => file,
  // A packed mod swaps nothing in: a swap printed here is a fault.
  archives: { reload: (files: string[]) => call("SWAP (a packed mod should make none)", [files], { reloaded: files, failed: [] }, 2) },
  scenes: {
    play: async (fact: string, o: { people: Id[] }) => {
      await call("line", [fact, o.people.map((p) => p.hash)], undefined, lineMs);
      said("line-end", fact);
      return { ended: true, ms: lineMs };
    },
  },
  cameras: {
    make: (name: string, position: unknown) => call("camera", [name, position], { name }, 2),
    aim: (cam: { name: string }, position: unknown, yaw: number, pitch: number, fov: number) => call("shot", [cam.name, position, { yaw, pitch, fov }], undefined, 2),
    put: () => new Promise<void>((r) => setTimeout(r, 15)),
    lens: () => new Promise<void>((r) => setTimeout(r, 1)),
    on: (cam: { name: string }, blend: number) => call("camera-on", [cam.name, blend], undefined, 2),
    toV: (blend: number) => call("view-back", [blend], undefined, 2),
    off: (cam: { name: string }) => call("camera-off", [cam.name], undefined, 1),
    remove: (cam: { name: string }) => call("camera-remove", [cam.name], true, 1),
  },
  log: (text: string) => said("log", text),
  report: (state: { state: string; text: string }) => {
    said("state", state.state, state.text);
    runtime?.publish();
  },
}) as unknown as PlayerLike;

runtime = new Runtime({ dir: folder, id: manifest.id, name: manifest.name, version: manifest.version, player, whereV: async () => v, publish: () => undefined, log: (text) => said("log", text) });
const mine = runtime;
said("ready", manifest.id, manifest.version, mine.state().scenes.map((s) => [s.key, s.start]), mine.state().error ?? "");
setInterval(() => void mine.tick(), 1000);

readline.createInterface({ input: process.stdin }).on("line", (text) => {
  const [order, ...rest] = text.trim().split(/\s+/);
  void (async () => {
    try {
      if (order === "play") said("answer", (await mine.play(rest.join(" "))).play.state);
      else if (order === "stop") said("answer", (await mine.stop()).play.state);
      else if (order === "state") said("answer", mine.state());
      else if (order === "load") await mine.loaded();
      else if (order === "v" && rest.length === 3) {
        v = { ...v, x: Number(rest[0]), y: Number(rest[1]), z: Number(rest[2]) };
        said("v", v.x, v.y, v.z);
      } else if (order === "quit") process.exit(0);
      else if (order) said("unknown", text);
    } catch (e) {
      said("refused", (e as Error).message);
    }
  })();
});
