// EDGEdirector's service: what EDGEdirector in VS Code calls through REDnode's editor channel
// (REDnode 0.70.0, after the player's Allow in the game), and what another package may call. It
// runs in this package's Node mod, after mod.mjs, which keeps the calls themselves
// (director/calls.ts) on globalThis. docs/play-through-rednode.md.
import { service } from "rednode";

const calls = () => {
  const c = globalThis.edgedirectorCalls;
  if (!c) throw new Error("EDGEdirector has not started yet");
  return c;
};

/**
 * Says which app this is and its version.
 * @readonly
 * @returns {object} `{ app: "edgedirector", version }`.
 */
export function hello() {
  return calls().hello();
}

/**
 * Plays a scene from its start: writes each actor's workspot, spawns the cast and runs the cues.
 * Answers at once with the play's first state; ask `state` for how it goes on.
 * @param {object} request `{ id, sheet, stage?, sounds?, file? }`: EDGEdirector's cue sheet (cues: 1), the set it plays on, where its sound files are, and the scene's file.
 * @returns {object} The play's state: `id`, `state`, `text`.
 */
export function play(request) {
  return calls().play(request, service.caller());
}

/**
 * Stops the play and removes the cast and the set.
 * @returns {object} The play's state.
 */
export function stop() {
  return calls().stop(service.caller());
}

/**
 * What the play is doing: idle, writing, loading, spawning, warming, playing, paused, ended, stopped or failed.
 * @readonly
 * @returns {object} The play's state: `id`, `state`, `text`, `startedAt`, `length`, `late`.
 */
export function state() {
  return calls().state();
}
