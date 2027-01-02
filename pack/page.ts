// A packed mod's window (docs/pack.md): its scenes, each with Play or Stop, and the play's line.
// It draws the state the Node mod posts over REDnode's `channel` and keeps nothing of its own.
import { channel } from "rednode";
import type { PackState } from "./runtime";

const $ = (id: string) => document.getElementById(id) as HTMLElement;
const el = (tag: string, cls = "", text = "") => {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text) e.textContent = text;
  return e;
};
const Active = ["writing", "loading", "spawning", "warming", "playing", "paused", "ended"];

function draw(s: PackState): void {
  $("win").setAttribute("title", s.name);
  const inGame = !!s.playing && Active.includes(s.play.state);
  const late = (s.play.late ?? []).filter((c) => !c.ok).length;
  const line = s.error ?? (s.play.state === "failed" ? `Not played: ${s.play.text}` : s.play.state === "idle" ? "Ready" : s.play.text + (s.play.holdsV && inGame ? ". The scene holds V: Stop gives V back" : ""));
  $("status").textContent = line || "Ready";
  $("status").classList.toggle("bad", !!s.error || s.play.state === "failed" || late > 0);
  $("list").replaceChildren(
    ...s.scenes.map((scene) => {
      const on = inGame && s.playing === scene.key;
      const row = el("div", on ? "row on" : "row");
      const what = el("div", "what");
      what.append(el("div", "name", scene.name));
      const how = scene.start.kind === "near" ? `Starts when you are within ${scene.start.radius} m${scene.metres === undefined ? "" : ` (${scene.metres} m away)`}` : "Played from here, where you stand";
      what.append(el("div", "how", how));
      const button = el("rn-button", "", on ? "Stop" : "Play");
      if (on) button.setAttribute("variant", "danger");
      // One scene of the mod at a time.
      if (!on && inGame) button.setAttribute("disabled", "");
      button.addEventListener("click", () => !button.hasAttribute("disabled") && channel.post(on ? { type: "stop" } : { type: "play", key: scene.key }));
      row.append(what, button);
      return row;
    }),
  );
  const playing = s.scenes.find((x) => x.key === s.playing);
  const notes = [...(inGame ? (s.play.notes ?? []) : []), ...(playing?.notes ?? [])];
  $("notes").replaceChildren(...notes.map((n) => el("div", "note", n)));
  $("foot").textContent = `${s.name} ${s.version}`;
}

channel.on<{ type: string; state?: PackState }>((m) => m?.type === "state" && m.state && draw(m.state));
channel.post({ type: "hello" });
