// EDGEdirector's app in the game. This is its Node mod: it plays scenes (play.mjs has the
// steps), reads the Desk (floor.ts), and does what the window asks (stage.ts). The window is
// index.html with page/main.ts; the two talk over REDnode's `channel` (protocol.ts).
// EDGEdirector in VS Code reaches it through REDnode's editor channel, which calls service.mjs
// after the player's Allow in the game (REDnode 0.70.0; director/calls.ts has the calls). A folder
// in the player's own Windows profile (inbox.mjs) carries the quiet things: that the app is alive,
// where sets are, which scenes VS Code has unsaved.
import * as rednode from "rednode";
import { api, audio, channel, game, pkg, world } from "rednode";
import * as fs from "node:fs";
import { deskDir } from "../src/desk";
import { callsOf } from "./calls";
import { camerasOf } from "./camera";
import { heartbeat, playDir, put } from "./inbox.mjs";
import { Player } from "./play.mjs";
import type { PageMessage, PlayNow } from "./protocol";
import { fetchSound } from "./sounds";
import { Stage, type PlayerLike } from "./stage";

declare const __VERSION__: string;
const version = __VERSION__;

async function whereV() {
  const v = await api.GetPlayer(game.instance);
  if (!v) return null;
  const p = await v.GetWorldPosition();
  const f = await v.GetWorldForward();
  return { x: p.X, y: p.Y, z: p.Z, fx: f.X, fy: f.Y };
}

let stage: Stage | undefined;
const trial = new Map<string, number>();
const player = new Player({
  world,
  player: whereV,
  // V as an actor: which body the V in the game has ("wa" or "ma"), and the move to V's mark.
  body: async () => (game.player as unknown as { body?: () => Promise<string> }).body?.(),
  teleport: (to: { x: number; y: number; z: number; yaw: number }) => game.player.teleport(to),
  // D6b: a scene's sounds. A file is copied into the package's data folder, the one place outside
  // the package REDnode plays from; a game sound is posted on V.
  audio,
  soundFile: async (from: string) => fetchSound(from, pkg.dataDir),
  // Lines (LN4): REDnode 0.92.3 has `scenes`; an older one has not, and the lines are then left out
  // with a note. Read from the module as a whole, so an older REDnode still loads the app.
  archives: (rednode as { archives?: unknown }).archives,
  scenes: (rednode as { scenes?: unknown }).scenes,
  // D6c: the scene's two cameras, for its shots.
  cameras: camerasOf({ api, game, world }),
  // Moving shots: how each one's steps went, for the log.
  log: (text: string) => console.log(`EDGEdirector: ${text}`),
  // Time stops for one person, or runs again: the game's own slow motion for a single character.
  // (Unverified in the game on a person in a workspot.)
  freeze: async (id: unknown, on: boolean) => {
    const person = await world.entity(id);
    if (!person) throw new Error("the person is not in the world");
    // A trial (2026-11-20): the first person held in a play gets a dilation of exactly 0 and the next
    // 0.0001, turn about, and what the game then reads back is logged. In the owner's first try one
    // person froze and one did not, and the frozen one's hair stretched.
    const key = JSON.stringify(id);
    if (on) {
      if (!trial.has(key)) trial.set(key, trial.size % 2 === 0 ? 0 : 0.01);
      const value = trial.get(key)!;
      // As the game's own scripts call it: no ease in or out ("None"), and no end (-1). Without the
      // curve names the hold came on slowly: a short hold was never seen, and Pause lagged.
      await person.SetIndividualTimeDilation("EDGEdirector", value, -1, "None", "None");
      const reads = await person.GetTimeDilationValue().catch(() => "?");
      const has = await person.HasIndividualTimeDilation("EDGEdirector").catch(() => "?");
      console.log(`EDGEdirector: held ${key} at ${value}; the game reads ${reads}, has its own dilation: ${has}`);
    } else {
      await person.UnsetIndividualTimeDilation("None");
      const reads = await person.GetTimeDilationValue().catch(() => "?");
      console.log(`EDGEdirector: released ${key}; the game reads ${reads}`);
    }
  },
  report: (state: PlayNow) => {
    put(playDir(), "state.json", { ...state, version });
    console.log(`EDGEdirector: ${state.state}${state.text ? `, ${state.text}` : ""}`);
    stage?.publish();
  },
}) as unknown as PlayerLike & { respawned(before: { hash: string }, after: { hash: string }): void };

stage = new Stage({
  player,
  version,
  desk: deskDir(),
  playDir: playDir(),
  publish: (state) => channel.post({ type: "state", state }),
  whereV,
  teleport: (to) => game.player.teleport(to),
  pin: (at, title) => world.pin({ at, title }),
  unpin: (id) => world.unpin(id),
});
const floor = stage;

// service.mjs runs in this mod and reaches the same stage manager and player: EDGEdirector's
// Play in Game and Stop in Game in VS Code come through it.
(globalThis as { edgedirectorCalls?: unknown }).edgedirectorCalls = callsOf(floor, player, version);
world.onRespawn((before, after) => player.respawned(before, after));
channel.on<PageMessage>((m) => void floor.handle(m));
heartbeat(version);

// A save was loaded: the world the scene was in is gone, and its people with it. The play is
// ended here too, so the window and VS Code do not go on saying that a scene is in the game (seen
// in Test O: a scene that had ended stayed "ended" after a load, and VS Code's first press only
// stopped it). The calls that remove people who are gone already answer false, and are passed over.
(game as unknown as { on?: (name: string, handler: () => void) => unknown }).on?.("PlayerPuppet.OnGameAttached", () => {
  const state = player.state().state;
  if (state === "idle" || state === "stopped" || state === "failed") return;
  console.log("EDGEdirector: a save was loaded; the scene that was in the game is ended");
  void player
    .stop()
    .catch(() => undefined)
    .then(() => floor.publish());
});

// The Desk and the open scene's file are looked at again every few seconds, and the cast's
// distances while a scene is in the game: the window then follows what VS Code saves.
let last = "";
setInterval(() => {
  void (async () => {
    floor.refresh();
    await floor.measure();
    const now = JSON.stringify(floor.snapshot());
    if (now !== last) {
      last = now;
      floor.publish();
    }
  })();
}, 2000);

fs.mkdirSync(playDir(), { recursive: true });
console.log(`EDGEdirector ${version} ready; the Desk is ${deskDir()}; VS Code calls its service through REDnode`);
