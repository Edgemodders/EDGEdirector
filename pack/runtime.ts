// A packed mod's runtime (docs/pack.md): the scenes of its own folder, played by EDGEdirector's
// player (director/play.mjs), each with its start. No `rednode` in here: the player, V's place and
// the folder are handed in, so it runs in a unit test and in the stand-in (pack/standin.ts).
import * as fs from "node:fs";
import * as path from "node:path";
import type { PlayerState } from "../director/play.mjs";
import type { PackedScene, Start } from "../src/pack";

/** The player as the runtime uses it: director/play.mjs's Player. */
export interface PlayerLike {
  state(): PlayerState;
  play(request: unknown): Promise<PlayerState>;
  stop(quiet?: boolean): Promise<PlayerState>;
  /** The key of the lines archive the game has: a packed mod's is in the game from its start. */
  swapped?: string;
}

/** What the window draws, and what the service answers. */
export interface PackState {
  app: string;
  name: string;
  version: string;
  scenes: { key: string; name: string; start: Start; notes: string[]; metres?: number }[];
  /** The scene that is in the game, by its key. */
  playing?: string;
  play: PlayerState;
  /** Why nothing can play, when the mod's own files do not read. */
  error?: string;
}

export interface RuntimeDeps {
  /** The package's folder. */
  dir: string;
  id: string;
  name: string;
  version: string;
  player: PlayerLike;
  /** V's place, or null at the main menu. */
  whereV: () => Promise<{ x: number; y: number; z: number } | null>;
  publish: (state: PackState) => void;
  log?: (text: string) => void;
}

const Packed = "packed";
const Active = ["writing", "loading", "spawning", "warming", "playing", "paused"];
const InGame = [...Active, "ended"];

/** Where a scene with a place is: its own place in the world, or its set's origin. */
export function placeOf(scene: PackedScene): { x: number; y: number; z: number } | undefined {
  const anchor = scene.sheet.anchor as { mode?: string; at?: number[] } | undefined;
  const at = anchor?.mode === "world" ? anchor.at : anchor?.mode === "set" ? (scene.stage?.origin as number[] | undefined) : undefined;
  return Array.isArray(at) && at.length >= 3 && at.every((n) => typeof n === "number") ? { x: at[0], y: at[1], z: at[2] } : undefined;
}

export class Runtime {
  readonly scenes: PackedScene[] = [];
  private error?: string;
  private playing?: string;
  /** Scenes that start when V is near, and may: armed again once V has gone twice the radius away. */
  private readonly armed = new Map<string, boolean>();
  /** The scene the near start began, to take it out of the world once V has gone. */
  private byNear?: string;
  private metres: Record<string, number> = {};
  private n = 0;
  private busy = false;

  constructor(private readonly deps: RuntimeDeps) {
    const folder = path.join(deps.dir, "scenes");
    try {
      for (const f of fs.readdirSync(folder).sort()) {
        if (!f.toLowerCase().endsWith(".json")) continue;
        const s = JSON.parse(fs.readFileSync(path.join(folder, f), "utf8")) as PackedScene;
        if (s?.edgedirectorScene !== 1 || !s.sheet || typeof s.key !== "string") throw new Error(`${f} is not a packed scene`);
        this.scenes.push(s);
        if (s.start.kind === "near") this.armed.set(s.key, true);
      }
      if (!this.scenes.length) this.error = "This mod has no scene";
    } catch (e) {
      this.error = `This mod's scenes cannot be read: ${(e as Error).message}`;
    }
    // The mod's lines are in the game from its start: nothing is swapped in at a play.
    deps.player.swapped = Packed;
  }

  state(): PackState {
    const play = this.deps.player.state();
    return {
      app: this.deps.id,
      name: this.deps.name,
      version: this.deps.version,
      scenes: this.scenes.map((s) => ({ key: s.key, name: s.name, start: s.start, notes: s.notes ?? [], ...(s.key in this.metres ? { metres: this.metres[s.key] } : {}) })),
      ...(this.playing && InGame.includes(play.state) ? { playing: this.playing } : {}),
      play,
      ...(this.error ? { error: this.error } : {}),
    };
  }

  publish(): void {
    this.deps.publish(this.state());
  }

  /** Plays a scene by its key or its name, from its start. Throws, in words, for a scene the mod has not. */
  async play(which: string, near = false): Promise<PackState> {
    const want = String(which ?? "").toLowerCase();
    const scene = this.scenes.find((s) => s.key === want) ?? this.scenes.find((s) => s.name.toLowerCase() === want);
    if (!scene) throw new Error(this.error ?? `This mod has no scene "${which}". It has: ${this.scenes.map((s) => s.key).join(", ")}`);
    this.playing = scene.key;
    this.byNear = near ? scene.key : undefined;
    const sounds = Object.fromEntries(Object.entries(scene.sounds ?? {}).map(([file, at]) => [file, path.join(this.deps.dir, ...at.split("/"))]));
    // The answer is the play's first state: the scene goes on by itself, and `state` says how.
    void this.deps.player
      .play({
        id: `${scene.key}-${++this.n}`,
        sheet: scene.sheet,
        ...(scene.stage ? { stage: scene.stage } : {}),
        sounds,
        ...(scene.sheet.lines?.length ? { lines: { key: Packed, archive: "" } } : {}),
      })
      .then(() => this.publish());
    await new Promise((r) => setTimeout(r, 0));
    this.publish();
    return this.state();
  }

  async stop(): Promise<PackState> {
    this.byNear = undefined;
    await this.deps.player.stop();
    this.playing = undefined;
    this.publish();
    return this.state();
  }

  /**
   * Looks where V is, about once a second: a scene that starts when V is near starts when V comes
   * within its distance and nothing of the mod plays; it may start again once V has gone twice that
   * far. A scene the near start began is taken out of the world when it has ended and V has gone.
   */
  async tick(): Promise<void> {
    if (this.busy || this.error) return;
    this.busy = true;
    try {
      const v = await this.deps.whereV().catch(() => null);
      if (!v) return;
      const state = this.deps.player.state().state;
      const idle = !InGame.includes(state);
      let changed = false;
      for (const scene of this.scenes) {
        if (scene.start.kind !== "near") continue;
        const at = placeOf(scene);
        if (!at) continue;
        const d = Math.hypot(v.x - at.x, v.y - at.y, v.z - at.z);
        const shown = Math.round(d);
        if (this.metres[scene.key] !== shown) {
          this.metres[scene.key] = shown;
          changed = true;
        }
        const r = scene.start.radius;
        if (d > r * 2) {
          this.armed.set(scene.key, true);
          if (this.byNear === scene.key && state === "ended") {
            this.deps.log?.(`V has left "${scene.name}": its people are removed`);
            await this.stop();
            return;
          }
        } else if (d <= r && this.armed.get(scene.key) && idle) {
          this.armed.set(scene.key, false);
          this.deps.log?.(`V is within ${r} m of "${scene.name}": it starts`);
          await this.play(scene.key, true);
          return;
        }
      }
      if (changed) this.publish();
    } finally {
      this.busy = false;
    }
  }

  /** A save was loaded: the world the scene was in is gone. Every near start may start again. */
  async loaded(): Promise<void> {
    for (const key of this.armed.keys()) this.armed.set(key, true);
    if (InGame.includes(this.deps.player.state().state)) await this.stop();
  }
}
