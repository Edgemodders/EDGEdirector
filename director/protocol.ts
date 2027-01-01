// What EDGEdirector's window and its Node mod say to each other over REDnode's `channel`. The
// page asks; the mod answers with the whole state each time, so a page that opens late, or again,
// shows the same as one that was there from the start.
import type { SceneRow, SceneView } from "./floor";

/** The player's word on the play (director/play.mjs). */
export interface PlayNow {
  id?: string;
  state: "idle" | "writing" | "loading" | "spawning" | "warming" | "playing" | "paused" | "ended" | "stopped" | "failed";
  text: string;
  /** When the scene's time 0 was, on this PC's clock, in milliseconds. */
  startedAt?: number;
  /** Where a paused scene stands, in seconds. */
  pausedAt?: number;
  length?: number;
  loop?: boolean;
  late?: { t: number; track: string; jump: string; ms: number; ok: boolean; error?: string }[];
  /** Moving shots: each one that reached its last key in this play: its start, how many steps its camera took, and how far apart they were. */
  moves?: { t: number; steps: number; avgMs: number; worstMs: number }[];
  notes?: string[];
  /** V as an actor: true while the scene holds V in V's clips (no walking, no weapon). */
  holdsV?: boolean;
}

/** An actor in the game now. */
export interface CastNow {
  track: string;
  name: string;
  /** Metres from V, when V was found. */
  distance?: number;
}

export interface Snapshot {
  /** The Director's version. */
  version: string;
  scenes: SceneRow[];
  /** The open scene. */
  view?: SceneView;
  /** The file of the scene that is in the game, when one is. */
  playing?: string;
  /** Who sent the scene that is in the game: this window, EDGEdirector in VS Code, or another mod (named in `fromName`). */
  from?: "director" | "editor" | "mod";
  fromName?: string;
  play: PlayNow;
  cast: CastNow[];
  /** The actor that is chosen: the one Adjust works on, marked in the world with a pin while in the game. */
  chosen?: string;
  /** Metres from V to each of the open scene's pins, by title, when V was found. */
  pinDistances?: Record<string, number>;
  /** The last thing that went wrong, in words. Gone with the next thing that goes right. */
  error?: string;
}

export type PageMessage =
  | { type: "hello" }
  | { type: "scenes" }
  | { type: "open"; file: string }
  | { type: "close" }
  | { type: "play"; from?: number; loop?: boolean }
  | { type: "seek"; t: number }
  | { type: "loop"; on: boolean }
  | { type: "pause" }
  | { type: "resume" }
  | { type: "stop" }
  | { type: "choose"; track?: string }
  | { type: "goTo"; track: string }
  // DR2 Adjust. Each one is a change to the scene's file.
  | { type: "moveToV"; track: string }
  | { type: "nudge"; track: string; right?: number; forward?: number; turn?: number }
  | { type: "mark"; track: string; x?: number; y?: number; yaw?: number }
  | { type: "here" }
  | { type: "front" }
  // DR3 Pins. A drop writes the scene's own pin file; the others change the scene's file.
  | { type: "drop"; title: string }
  | { type: "removePin"; title: string }
  | { type: "markAtPin"; track: string; title: string }
  | { type: "placeAtPin"; title: string }
  | { type: "goToPin"; title: string };

export type ModMessage = { type: "state"; state: Snapshot };

/** The states in which a scene is in the game: its cast is there, or is on its way. */
export const Active = ["writing", "loading", "spawning", "warming", "playing", "paused", "ended"];
