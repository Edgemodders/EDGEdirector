// A packed mod's Node mod (docs/pack.md): EDGEdirector's player with the scenes of this package's
// own folder. Built once into dist/pack-runtime and copied into every packed mod unchanged: the
// mod's name, id and version are read from its own manifest. The window is index.html with
// page.ts; service.mjs is what another mod calls.
import * as rednode from "rednode";
import { api, audio, channel, game, pkg, world } from "rednode";
import * as fs from "node:fs";
import * as path from "node:path";
import { camerasOf } from "../director/camera";
import { Player } from "../director/play.mjs";
import { Runtime, type PackState, type PlayerLike } from "./runtime";

declare const __VERSION__: string;

const manifest = JSON.parse(fs.readFileSync(path.join(pkg.dir, "rednode-app.json"), "utf8")) as { id: string; name: string; version: string };
const say = (text: string) => console.log(`${manifest.name}: ${text}`);

async function whereV() {
  const v = await api.GetPlayer(game.instance);
  if (!v) return null;
  const p = await v.GetWorldPosition();
  const f = await v.GetWorldForward();
  return { x: p.X, y: p.Y, z: p.Z, fx: f.X, fy: f.Y };
}

let runtime: Runtime | undefined;
const player = new Player({
  world,
  player: whereV,
  body: async () => (game.player as unknown as { body?: () => Promise<string> }).body?.(),
  teleport: (to: { x: number; y: number; z: number; yaw: number }) => game.player.teleport(to),
  audio,
  // A packed mod's sound files are in its own folder, which REDnode plays from.
  soundFile: async (file: string) => file,
  archives: (rednode as { archives?: unknown }).archives,
  scenes: (rednode as { scenes?: unknown }).scenes,
  cameras: camerasOf({ api, game, world }),
  log: say,
  report: (state: { state: string; text: string }) => {
    say(`${state.state}${state.text ? `, ${state.text}` : ""}`);
    runtime?.publish();
  },
}) as unknown as PlayerLike & { respawned(before: { hash: string }, after: { hash: string }): void };

runtime = new Runtime({
  dir: pkg.dir,
  id: manifest.id,
  name: manifest.name,
  version: manifest.version,
  player,
  whereV,
  publish: (state: PackState) => channel.post({ type: "state", state }),
  log: say,
});
const mine = runtime;

// service.mjs runs in this mod and reaches the same runtime.
(globalThis as { edgedirectorPack?: unknown }).edgedirectorPack = {
  hello: () => ({ app: manifest.id, version: manifest.version, madeWith: `EDGEdirector ${__VERSION__}` }),
  scenes: () => mine.state().scenes,
  play: (scene: string) => mine.play(scene),
  stop: () => mine.stop(),
  state: () => mine.state(),
};

world.onRespawn((before, after) => player.respawned(before, after));
channel.on<{ type: string; key?: string }>((m) => {
  if (m?.type === "play" && m.key) void mine.play(m.key).catch((e) => say(String((e as Error).message)));
  else if (m?.type === "stop") void mine.stop();
  else mine.publish();
});
// A save was loaded: the world a scene was in is gone, and its people with it.
(game as unknown as { on?: (name: string, handler: () => void) => unknown }).on?.("PlayerPuppet.OnGameAttached", () => void mine.loaded().catch(() => undefined));
setInterval(() => void mine.tick().catch(() => undefined), 1000);

say(`${manifest.version} ready, with ${mine.scenes.length} ${mine.scenes.length === 1 ? "scene" : "scenes"} (made with EDGEdirector ${__VERSION__})`);
