// A packed mod's service: what another mod, a quest made in EDGEquest or a tool may call. It runs
// in this package's Node mod, after mod.mjs, which keeps the calls on globalThis. Made with
// EDGEdirector (docs/pack.md).
import { service } from "rednode";

const calls = () => {
  const c = globalThis.edgedirectorPack;
  if (!c) throw new Error("This mod has not started yet");
  return c;
};

/**
 * Says which mod this is, its version, and the EDGEdirector it was made with.
 * @readonly
 * @returns {object} `{ app, version, madeWith }`.
 */
export function hello() {
  return calls().hello();
}

/**
 * The mod's scenes.
 * @readonly
 * @returns {object[]} Each `{ key, name, start, notes }`; `start` is how the scene starts by itself, if it does.
 */
export function scenes() {
  return calls().scenes();
}

/**
 * Plays one of the mod's scenes from its start: spawns its people and runs it. Answers at once; ask `state` for how it goes on.
 * @param {string} scene The scene's key or its name, from `scenes`.
 * @returns {object} The mod's state: `playing`, and `play` with `state` and `text`.
 */
export function play(scene) {
  void service.caller();
  return calls().play(scene);
}

/**
 * Stops the scene that plays and removes its people.
 * @returns {object} The mod's state.
 */
export function stop() {
  return calls().stop();
}

/**
 * What the mod is doing: its scenes, which one is in the game, and the play's state (idle, writing, spawning, playing, ended, stopped or failed).
 * @readonly
 * @returns {object} The mod's state.
 */
export function state() {
  return calls().state();
}
