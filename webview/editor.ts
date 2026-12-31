// The scene editor's page: the lanes, the transport and the inspector. Every change is made with
// src/doc.ts's pure edits and posted back as a whole new document, which the host writes into the
// .edgedir text, so VS Code's undo and redo cover it. The canvas setup, the ruler and the way of
// working are EDGEwave's (webview/editor.ts at f39a787), copied; the lanes are EDGEdirector's own:
// many clips a track, edge trim, snap, zoom.
import {
  EditError,
  TrackKindNames,
  TrackKinds,
  addClip,
  addTrack,
  clipEdges,
  clipEnd,
  findClip,
  findTrack,
  frame,
  moveClips,
  moveTrack,
  pasteClips,
  pasteTrack,
  type Held,
  removeClips,
  removeTrack,
  renameClip,
  sceneLength,
  setTrack,
  snap,
  splitClip,
  toFrame,
  trimClip,
  playOf,
  setPlay,
  seqOf,
  unpackSeq,
  addTransition,
  setTransition,
  transitionOf,
  markOf,
  setMark,
  setPlace,
  setView,
  viewOf,
  unfit,
  type Actor,
  type Clip,
  type SceneDoc,
  type Track,
  type TrackKind,
} from "../src/doc";
import { cuesOf, notesFor, type MadeClips } from "../src/cues";
import { fromOf, type Stage } from "../src/set";
import { frameOf as placeFrame, markAtPin, markFrom, markPin, pinsOf, placeAtPin, placePin, unlinkPins } from "../src/pins";
import { joinOf, transitionNote } from "../src/pose";
import { addShotClip, aimedAt, aimsAtActor, bakeAlong, cameraAt, changeKey, ownKeys, setAlong, shotFrom, shotFromClip, type ClipCam, DefaultHeight, FovRange, keyAt, keyShot, removeKey, setShot, shotLabel, shotOf } from "../src/shot";
import { DefaultBlend, setWeather, weatherLabel, weatherOf } from "../src/weather";
import { Categories, CategoryNames, MaxVolume, setSound, soundLabel, soundOf } from "../src/sound";
import { addLineTrack, lineLabel, lineOf, lineTrackOf, SceneTail, speakerOf, voiceOf } from "../src/line";
import { clipTip } from "../src/tip";
import { mountPreview } from "./preview";
import { mountSound } from "./sound";

interface ViewState {
  scratch?: { base: string; doc: string };
  view?: { start: number; spp: number; preview: number; snap: boolean; loop: boolean };
  clipboard?: Held;
}
declare function acquireVsCodeApi(): { postMessage(m: unknown): void; getState(): ViewState | undefined; setState(s: ViewState): void };

const vscode = acquireVsCodeApi();
const send = (m: unknown) => vscode.postMessage(m);
const $ = <T extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id) as T;

// ---- state ---------------------------------------------------------------------------------------

let doc: SceneDoc | null = null;
/** The selected clips, and the selected track (the lane new clips go to). */
let sel = new Set<string>();
let selTrack = "";
let playhead = 0;
/** The file is a sequence (D4b): one actor lane, a stand-in body, and no tracks to add. */
let seqMode = false;
/** How each linked sequence stands, by its id: linked, missing from the Desk, or newer there than the block's copy. */
let links: Record<string, string> = {};
/** The scene's made animations that have a game file at hand: the In the game notes go by them. */
let made: MadeClips = {};
/** Moving shots: the camera keyed in REDcode on a made animation, by its id, for Shot from the Clip. */
let madeCameras: Record<string, ClipCam> = {};
/** How the scene stands to its set (D5a); undefined when it has none. */
let stage: Stage | undefined;
/** D6a: the game's weather presets, when the host has read them. */
let weathers: string[] = [];
/** D6b: where each of the scene's sound files is fetched from; a file that is not in the scene's folder has no entry. */
let soundUrls: Record<string, string> = {};
let playing = false;
let playFrom = 0;
let lastTick = 0;

const saved = vscode.getState()?.view;
/** The time at the canvas's left edge, and seconds a pixel. */
let viewStart = saved?.start ?? 0;
let spp = saved?.spp ?? 1 / 80;
let snapOn = saved?.snap ?? true;
let looping = saved?.loop ?? false;
let fitted = !!saved;

const Ruler = 22;
const Lane = 40;
const Grip = 6;

const canvas = $<HTMLCanvasElement>("canvas");
const wrap = $("canvasWrap");
const width = () => wrap.clientWidth || 600;
const x = (t: number) => (t - viewStart) / spp;
const timeAt = (px: number) => viewStart + px * spp;

function keepView() {
  vscode.setState({ ...(vscode.getState() ?? {}), view: { start: viewStart, spp, preview: $("viewport").offsetHeight, snap: snapOn, loop: looping } });
}

// The 3D preview above the timeline (D3). It follows the document, the playhead and the selection.
const preview = mountPreview($("stage"), $("previewNote"), send);
$("frame").addEventListener("click", () => preview.frame());
// D6c: Through the Camera. The button is shown while the scene has a camera track (render()).
$("through").addEventListener("click", () => setThrough(!preview.through()));
function setThrough(on: boolean) {
  const now = preview.through(on);
  $("through").classList.toggle("on", now);
  $("through").setAttribute("aria-pressed", String(now));
  $<HTMLButtonElement>("frame").disabled = now;
}
// The view moved by hand with Through the Camera on: it becomes the selected shot's, when that
// shot is the one under the playhead and the view has arrived at it. Else the view goes back.
preview.moved((view) => {
  const one = doc && sel.size === 1 ? findClip(doc, [...sel][0]) : undefined;
  const shot = one && shotOf(one.clip);
  const now = doc ? cameraAt(doc, playhead) : undefined;
  // A shot is changed only at a key: at its start (the shot's own place) or at a later key. At any
  // other moment of the selected shot the view stays where it was put, for Key from View to key it
  // there (or Shot from View to make it the shot's own). Outside the selected shot it goes back.
  // A shot that travels a path is not changed by the view: its place and keys are the path's.
  const mine = one && shot && !shot.along && !shotFrom(one.clip)?.follows && now?.clip === one.clip.id && now.gliding === undefined && !one.track.lock;
  const at = mine ? keyAt(shot!, playhead - one!.clip.start, doc ? frame(doc) / 2 : undefined) : undefined;
  if (mine && at !== undefined) {
    const look = aimsAtActor(shot!.aim) ? {} : { aim: { yaw: view.yaw, pitch: view.pitch } };
    change((x) => (at < 0 ? setShot(x, one!.clip.id, { at: view.at, ...look }) : changeKey(x, one!.clip.id, at, { at: view.at, ...look })));
    return;
  }
  if (mine) return "keep";
  draw();
});
(window as unknown as { edgedirectorPreview: unknown }).edgedirectorPreview = preview;
// The scene's sound files (D6b): their waveforms on the lanes, and heard when the preview plays.
const sound = mountSound((m) => vscode.postMessage(m));
(window as unknown as { edgedirectorSound: unknown }).edgedirectorSound = sound;

// ---- messages from the host ----------------------------------------------------------------------

/** The first document since the page loaded: where unsaved edits lost to a window reload are put back. */
let firstDoc = true;

/** Keeps the unsaved document in the tab's state; the saved one becomes the base. */
function keepScratch(text: string, dirty: boolean) {
  const s = vscode.getState() ?? {};
  vscode.setState({ ...s, scratch: dirty ? { base: s.scratch?.base ?? text, doc: text } : { base: text, doc: text } });
}

let pendingSelect = "";
function applyPendingSelect() {
  if (!pendingSelect || !doc) return;
  const found = findClip(doc, pendingSelect);
  if (!found) return;
  sel = new Set([pendingSelect]);
  selTrack = found.track.id;
  pendingSelect = "";
  render();
}

// A button says it was pressed, at once, for a tenth of a second: buttons.css's .hit, for a script's click too.
document.addEventListener("click", (e) => {
  const b = (e.target as Element | null)?.closest?.("button");
  if (!b || b.disabled) return;
  b.classList.add("hit");
  // The tenth of a second counts from the next frame: a click whose own work takes longer than that
  // (Play starts the preview) would else be over before the button was ever drawn pressed.
  requestAnimationFrame(() => setTimeout(() => b.classList.remove("hit"), 100));
}, true); // In the capture phase: some of the page's buttons stop their clicks, and those would never be heard.

window.addEventListener("message", (e) => {
  const m = e.data;
  if (m.type === "invalid") {
    doc = null;
    stopPlay();
    preview.sync(null, 0, "");
    $("invalidText").textContent = m.text;
    $("invalid").hidden = false;
    $("work").hidden = true;
    $("title").textContent = "Not a scene";
    $("meta").textContent = "";
    return;
  }
  if (m.type === "select") {
    // The host put a clip on a track (Add to Track): show it as picked. The document with the clip
    // may come a moment after this message, so the choice is kept until it does.
    pendingSelect = String(m.clip);
    applyPendingSelect();
    return;
  }
  if (m.type === "clipboard") {
    // Another scene's tab copied something: Paste here takes it.
    vscode.setState({ ...(vscode.getState() ?? {}), clipboard: m.held });
    heldFiles = !!m.files;
    return;
  }
  if (m.type === "paste") return void (m.held && pasteHeld(m.held));
  if (m.type === "got") return preview.got(m);
  if (m.type === "focus") return takeKeys();
  if (m.type === "game") return onGame(m);
  if (m.type === "measure") {
    // The host asks how long a sound file is, for a clip it is about to add.
    sound.measure(String(m.url)).then(
      (seconds) => send({ type: "measured", key: m.key, seconds }),
      (e) => send({ type: "measured", key: m.key, error: e instanceof Error ? e.message : String(e) }),
    );
    return;
  }
  if (m.type !== "doc") return;
  const text = JSON.stringify(m.doc);
  if (firstDoc) {
    firstDoc = false;
    const scratch = vscode.getState()?.scratch;
    // The file as saved, while this tab had unsaved edits on top of it: a reload lost them. Back as unsaved edits.
    if (!m.dirty && scratch && scratch.base === text && scratch.doc !== text) {
      try {
        send({ type: "edit", doc: JSON.parse(scratch.doc) });
        send({ type: "restored" });
        return;
      } catch {
        // Not a document any more: drop it.
      }
    }
  }
  keepScratch(text, !!m.dirty);
  $("invalid").hidden = true;
  $("work").hidden = false;
  const before = doc;
  // What the page draws by, besides the document: a change in any of it draws the page again.
  const modeNow = () => `${seqMode}|${JSON.stringify(links)}|${JSON.stringify(stage)}|${weathers.length}|${Object.keys(soundUrls).join("|")}|${JSON.stringify(made)}`;
  const mode = modeNow();
  soundUrls = (m.sounds as Record<string, string> | undefined) ?? {};
  // A file that has been read shows its waveform, and one that could not be read says why.
  sound.sync(soundUrls, () => {
    draw();
    drawInspector();
  });
  seqMode = !!m.sequence;
  links = (m.links as Record<string, string> | undefined) ?? {};
  made = (m.made as MadeClips | undefined) ?? {};
  madeCameras = (m.cameras as Record<string, ClipCam> | undefined) ?? {};
  stage = m.stage as Stage | undefined;
  weathers = (m.weathers as string[] | undefined) ?? weathers;
  document.body.classList.toggle("sequence", seqMode);
  doc = m.doc as SceneDoc;
  // What undo or a text edit took away is no longer selected; a clip that is new (redo, paste in the text) is not either.
  sel = new Set([...sel].filter((id) => findClip(doc!, id)));
  if (!findTrack(doc, selTrack)) selTrack = doc.tracks[0]?.id ?? "";
  if (!fitted && sceneLength(doc) > 0) fit();
  if (!before || JSON.stringify(before) !== text || mode !== modeNow()) render();
  // A change that came from outside the page while it plays (undo, the host's Add Sound) is heard from here on.
  if (playing && before && JSON.stringify(before) !== text) sound.play(doc, playhead);
  applyPendingSelect();
  // A scene just opened takes the keys, so Ctrl+V and Space work before the first click.
  if (!before) takeKeys();
  // Moving shots: a shot that travels a path of the set is worked out again when the set's path has
  // changed since (as the set's sync is, this is an edit: the scene shows as unsaved).
  if (!seqMode) {
    const baked = bakeAlong(doc, setPaths());
    if (baked !== doc) commit(baked);
  }
});

/** Puts the keyboard on the timeline, unless a box of the page has it. */
function takeKeys() {
  const at = document.activeElement;
  if (at && at !== document.body && at !== canvas) return;
  window.focus();
  canvas.focus({ preventScroll: true });
}

// ---- changes -------------------------------------------------------------------------------------

let statusTimer = 0;
function say(text: string, bad = false) {
  const s = $("status");
  s.textContent = text;
  s.classList.toggle("bad", bad);
  clearTimeout(statusTimer);
  statusTimer = window.setTimeout(() => (s.textContent = ""), 4000);
}

/**
 * The set's paths as they are known now: its list, empty when the set has none (so a shot whose
 * path is gone is told so), or undefined while the set is not read (a missing file, no set): then
 * nothing is worked out again.
 */
const setPaths = () => (stage?.state === "linked" ? (stage.paths ?? []) : undefined);

/** The document after an edit: kept, drawn and sent to the host. */
function commit(next: SceneDoc) {
  if (next === doc) return;
  // Moving shots: a shot that travels a path keeps to it after any edit (its clip made longer, its lens changed).
  doc = bakeAlong(next, setPaths());
  // A refusal's red line does not outstay the next change that is taken.
  if ($("status").classList.contains("bad")) $("status").textContent = "";
  send({ type: "edit", doc });
  if (playing) sound.play(doc, playhead);
  render();
}

/** Runs an edit; what the document's rules refuse is said in the status line. */
function attempt<T>(edit: (d: SceneDoc) => T): T | undefined {
  if (!doc) return undefined;
  try {
    return edit(doc);
  } catch (e) {
    if (!(e instanceof EditError)) throw e;
    say(e.message, true);
    return undefined;
  }
}

function change(edit: (d: SceneDoc) => SceneDoc) {
  const next = attempt(edit);
  if (next) commit(next);
  // Refused: the inspector's box goes back to what the scene has, not what was typed.
  else drawInspector();
}

// ---- drawing -------------------------------------------------------------------------------------

function colours() {
  const s = getComputedStyle(document.body);
  const v = (name: string, fallback: string) => s.getPropertyValue(name).trim() || fallback;
  return {
    accent: v("--accent", "#fcee0a"),
    cyan: v("--cyan", "#19f3ff"),
    line: v("--line", "#262c3d"),
    dim: v("--dim", "#8a93a8"),
    fg: v("--vscode-foreground", "#d0d4e0"),
    bg: v("--vscode-editor-background", "#08090d"),
    font: v("--mono", "monospace"),
    kinds: Object.fromEntries(TrackKinds.map((k) => [k, v(`--kind-${k}`, "#fcee0a")])) as Record<TrackKind, string>,
  };
}

/** A canvas sized for sharp drawing at the screen's pixel ratio. */
function setup(c: HTMLCanvasElement, h: number): CanvasRenderingContext2D {
  const dpr = window.devicePixelRatio || 1;
  const w = width();
  c.style.height = `${h}px`;
  if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) {
    c.width = Math.round(w * dpr);
    c.height = Math.round(h * dpr);
  }
  const g = c.getContext("2d")!;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  return g;
}

function niceStep(s: number) {
  for (const n of [1 / 30, 0.1, 0.2, 0.5, 1, 2, 5, 10, 15, 30, 60, 120, 300]) if (n >= s) return n;
  return 600;
}

function fmt(t: number, digits = 3) {
  const m = Math.floor(t / 60);
  const s = t - m * 60;
  return `${m}:${s.toFixed(digits).padStart(digits ? 3 + digits : 2, "0")}`;
}

function drawRuler(g: CanvasRenderingContext2D, w: number, k: ReturnType<typeof colours>) {
  g.fillStyle = k.dim;
  g.strokeStyle = k.line;
  g.font = `10px ${k.font}`;
  const step = niceStep(spp * 90);
  const framesShown = step < 0.1;
  for (let t = Math.max(0, Math.floor(viewStart / step) * step); x(t) < w; t += step) {
    const px = Math.round(x(t)) + 0.5;
    g.beginPath();
    g.moveTo(px, Ruler - 7);
    g.lineTo(px, Ruler);
    g.stroke();
    g.fillText(framesShown ? `${Math.round(t * (doc?.fps ?? 30))}f` : fmt(t, step >= 1 ? 0 : 1), px + 3, 11);
  }
  g.beginPath();
  g.moveTo(0, Ruler + 0.5);
  g.lineTo(w, Ruler + 0.5);
  g.stroke();
}

const laneTop = (i: number) => Ruler + i * Lane;
/** The colour of a clip that does not fit its actor's rig. */
const Unfit = "#ff5a5a";

const clipLabel = (c: Clip, t?: Track) => (c.kind === "camera" && t ? shotLabel(t, c) : undefined) ?? c.name ??(c.anim as { name?: string } | undefined)?.name ?? (weatherOf(c) ? weatherLabel(weatherOf(c)!.state) : undefined) ?? soundLabel(c) ?? lineLabel(c) ??(c.kind === "sequence" ? `▸ ${seqOf(c)?.name || "sequence"}` : c.kind === "transition" ? "transition" : c.kind);

/** A clip's box in the lane: a transition is a thin band along the top, over the join, clear of the clips' names. */
function box(c: Clip, lane: number) {
  const top = laneTop(lane);
  return c.kind === "transition" ? { x: x(c.start), y: top + 3, w: c.length / spp, h: 9 } : { x: x(c.start), y: top + 10, w: c.length / spp, h: Lane - 14 };
}

function draw() {
  // The preview shows the scene as a drag would leave it, at the playhead.
  const shownDoc = drag?.preview ?? doc;
  preview.sync(shownDoc, playhead, selTrack, stage?.props, postsOf(shownDoc), shownDoc && !seqMode && shownDoc.anchor.mode === "player" ? viewOf(shownDoc) : undefined, stage?.paths);
  const k = colours();
  const w = width();
  const tracks = shown();
  const h = Math.max(Ruler + tracks.length * Lane + 8, wrap.parentElement!.clientHeight - 2);
  const g = setup(canvas, h);
  drawRuler(g, w, k);
  // Before 0 there is no scene.
  if (x(0) > 0) {
    g.fillStyle = k.line;
    g.globalAlpha = 0.35;
    g.fillRect(0, Ruler + 1, x(0), h);
    g.globalAlpha = 1;
  }
  tracks.forEach((t, i) => {
    const top = laneTop(i);
    if (t.id === selTrack) {
      g.fillStyle = k.fg;
      g.globalAlpha = 0.05;
      g.fillRect(0, top + 1, w, Lane - 1);
      g.globalAlpha = 1;
    }
    g.strokeStyle = k.line;
    g.beginPath();
    g.moveTo(0, top + Lane + 0.5);
    g.lineTo(w, top + Lane + 0.5);
    g.stroke();
    const colour = k.kinds[t.kind];
    // Transitions last, so they lie over the clips they join.
    const ordered = [...t.clips].sort((a, b) => Number(a.kind === "transition") - Number(b.kind === "transition"));
    for (const c of ordered) {
      const b = box(c, i);
      if (b.x + b.w < 0 || b.x > w) continue;
      const picked = sel.has(c.id);
      g.globalAlpha = t.mute ? 0.35 : 1;
      if (c.kind === "transition") {
        g.fillStyle = k.bg;
        g.fillRect(b.x, b.y, b.w, b.h);
        const tn = t.actor ? transitionNote(t, c) : undefined;
        // One that joins nothing is dimmed; one the game will not match carries a yellow mark at its start.
        const faint = tn && !tn.joins ? 0.4 : 1;
        g.fillStyle = k.cyan;
        g.globalAlpha *= 0.3 * faint;
        g.fillRect(b.x, b.y, b.w, b.h);
        g.globalAlpha = (t.mute ? 0.35 : 1) * faint;
        if (tn?.mark) {
          g.fillStyle = k.accent;
          g.fillRect(b.x, b.y, 3, b.h);
        }
        g.strokeStyle = k.cyan;
        g.setLineDash([3, 2]);
      } else {
        const bad = !!unfit(t, c);
        const paint = bad ? Unfit : colour;
        g.fillStyle = paint;
        g.globalAlpha *= picked ? 0.45 : 0.22;
        g.fillRect(b.x, b.y, b.w, b.h);
        g.globalAlpha = t.mute ? 0.35 : 1;
        g.strokeStyle = paint;
        g.save();
        g.beginPath();
        g.rect(b.x, b.y, b.w, b.h);
        g.clip();
        if (bad) {
          // Hatched: the animation is made for another rig than the actor's.
          g.globalAlpha *= 0.55;
          g.beginPath();
          for (let hx = b.x - b.h; hx < b.x + b.w; hx += 7) {
            g.moveTo(hx, b.y + b.h);
            g.lineTo(hx + b.h, b.y);
          }
          g.stroke();
        }
        // D6b: a sound file's clip shows the part of the file it plays, as a waveform; a game sound is hatched lightly, since the preview's play does not sound it.
        const snd = soundOf(c);
        if (snd?.file && b.w > 4) {
          const bars = Math.max(1, Math.floor(b.w / 2));
          const peaks = sound.peaks(snd.file, snd.in, snd.in + c.length, bars);
          if (peaks) {
            const mid = b.y + b.h / 2;
            const half = b.h / 2 - 2;
            g.globalAlpha = (t.mute ? 0.35 : 1) * 0.55;
            g.fillStyle = paint;
            peaks.forEach((v, n) => {
              const hgt = Math.max(1, v * half * Math.min(1, snd.volume));
              g.fillRect(b.x + n * 2, mid - hgt, 1, hgt * 2);
            });
            g.globalAlpha = t.mute ? 0.35 : 1;
          }
        } else if (snd?.event) {
          g.globalAlpha *= 0.3;
          g.beginPath();
          for (let hx = b.x - b.h; hx < b.x + b.w; hx += 10) {
            g.moveTo(hx, b.y + b.h);
            g.lineTo(hx + b.h, b.y);
          }
          g.stroke();
          g.globalAlpha = t.mute ? 0.35 : 1;
        }
        // D6c: a shot's glide is a ramp at the clip's start, rising over the time the view takes to arrive.
        const glide = shotOf(c)?.glide ?? 0;
        if (glide > 0) {
          const gw = Math.min(b.w, glide / spp);
          g.globalAlpha = (t.mute ? 0.35 : 1) * 0.4;
          g.fillStyle = paint;
          g.beginPath();
          g.moveTo(b.x, b.y + b.h);
          g.lineTo(b.x + gw, b.y);
          g.lineTo(b.x + gw, b.y + b.h);
          g.closePath();
          g.fill();
          g.globalAlpha = t.mute ? 0.35 : 1;
        }
        // Moving shots: a small diamond at each later key.
        // A shot that travels a path has a key every fifth of a second, worked out: none is drawn.
        // A shot that follows its clip's camera has one at each of the clip's own keys.
        for (const key of shotOf(c)?.along ? [] : shotFrom(c)?.follows ? (shotFrom(c)!.keys ?? []).map((t) => ({ t })) : (shotOf(c)?.keys ?? [])) {
          const kx = b.x + key.t / spp;
          const ky = b.y + b.h - 7;
          g.globalAlpha = t.mute ? 0.35 : 1;
          g.fillStyle = paint;
          g.beginPath();
          g.moveTo(kx, ky - 4);
          g.lineTo(kx + 4, ky);
          g.lineTo(kx, ky + 4);
          g.lineTo(kx - 4, ky);
          g.closePath();
          g.fill();
        }
        const p = playOf(c);
        if (p && p.loops > 1) {
          // A tick where each loop starts again.
          g.globalAlpha = (t.mute ? 0.35 : 1) * 0.7;
          g.beginPath();
          for (let n = 1; n < p.loops; n++) {
            const lx = Math.round(b.x + (b.w * n) / p.loops) + 0.5;
            g.moveTo(lx, b.y + b.h - 7);
            g.lineTo(lx, b.y + b.h);
          }
          g.stroke();
        }
        g.restore();
        g.globalAlpha = t.mute ? 0.35 : 1;
      }
      g.lineWidth = picked ? 2 : 1;
      g.strokeRect(Math.round(b.x) + 0.5, b.y + 0.5, Math.max(1, Math.round(b.w) - 1), b.h - 1);
      g.setLineDash([]);
      g.lineWidth = 1;
      if (b.w > 24 && c.kind !== "transition") {
        g.save();
        g.beginPath();
        g.rect(b.x + 2, b.y, b.w - 4, b.h);
        g.clip();
        g.fillStyle = k.fg;
        g.font = `11px ${k.font}`;
        g.fillText(clipLabel(c, t), Math.max(b.x, 0) + 6, b.y + 11);
        g.fillStyle = k.dim;
        g.font = `10px ${k.font}`;
        g.fillText(`${c.length.toFixed(2)} s${soundOf(c)?.event ? "  ·  game sound" : ""}${shotOf(c)?.glide ? `  ·  glides in ${shotOf(c)!.glide} s` : ""}${shotOf(c)?.along ? `  ·  travels ${stage?.paths?.find((p) => p.id === shotOf(c)!.along!.path)?.name ?? "a path"}` : ""}`,Math.max(b.x, 0) + 6, b.y + 22);
        g.restore();
      }
      g.globalAlpha = 1;
    }
  });
  // The scene's end.
  const end = doc ? sceneLength(doc) : 0;
  if (end > 0 && x(end) < w) {
    g.strokeStyle = k.dim;
    g.setLineDash([2, 3]);
    g.beginPath();
    g.moveTo(Math.round(x(end)) + 0.5, Ruler);
    g.lineTo(Math.round(x(end)) + 0.5, h);
    g.stroke();
    g.setLineDash([]);
  }
  // A snap line while dragging.
  if (drag?.snapLine !== undefined) {
    g.strokeStyle = k.cyan;
    g.beginPath();
    g.moveTo(Math.round(x(drag.snapLine)) + 0.5, Ruler);
    g.lineTo(Math.round(x(drag.snapLine)) + 0.5, h);
    g.stroke();
  }
  const px = Math.round(x(playhead)) + 0.5;
  if (px >= 0 && px <= w) {
    g.strokeStyle = k.accent;
    g.fillStyle = k.accent;
    g.beginPath();
    g.moveTo(px, 0);
    g.lineTo(px, h);
    g.stroke();
    g.beginPath();
    g.moveTo(px - 5, 0);
    g.lineTo(px + 5, 0);
    g.lineTo(px, 7);
    g.fill();
  }
  $("time").textContent = `${fmt(playhead)}  ·  ${Math.round(playhead * (doc?.fps ?? 30))}f`;
}

/** The tracks as drawn: the document's, or the drag's preview of them. */
const shown = (): Track[] => (drag?.preview ?? doc)?.tracks ?? [];

// ---- lane heads ----------------------------------------------------------------------------------

/** Who an actor is, in a few words. */
function actorLabel(a: Actor): string {
  if (a.player) return a.player === "wa" ? "V, feminine body" : "V, masculine body";
  return a.name ?? a.record ?? "";
}

/** A rig's short name: `woman_base` for `...\woman_base.rig`. */
function rigName(rig: string): string {
  return (rig.replace(/\//g, "\\").split("\\").pop() ?? "").replace(/\.rig$/i, "");
}

let told = "";
/** Tells the host the selected track and the playhead, when either changed. */
function tellCursor() {
  const now = `${selTrack}@${playhead.toFixed(4)}`;
  if (!doc || now === told) return;
  told = now;
  vscode.postMessage({ type: "cursor", track: selTrack, playhead });
}
setInterval(tellCursor, 250);

function drawHeads() {
  const list = $("headList");
  list.textContent = "";
  for (const t of doc?.tracks ?? []) {
    const row = document.createElement("div");
    row.className = `head kind-${t.kind}${t.id === selTrack ? " sel" : ""}${t.mute ? " muted" : ""}`;
    row.dataset.id = t.id;
    const speaker = t.kind === "line" ? speakerOf(doc!, t) : undefined;
    row.title = t.kind === "line" ? `Line lane of "${speaker?.name ?? "nobody"}". It stays under its actor's track` : `${TrackKindNames[t.kind]} track. Drag up or down to reorder`;
    const tag = document.createElement("span");
    tag.className = "tag";
    // An actor track says who acts on it; a line lane says who speaks.
    tag.textContent =
      t.kind === "actor" ? `${TrackKindNames[t.kind]} · ${t.actor ? actorLabel(t.actor) : "nobody yet"}` : t.kind === "line" ? `${TrackKindNames[t.kind]} · ${speaker?.actor ? actorLabel(speaker.actor) : (speaker?.name ?? "nobody")}` : TrackKindNames[t.kind];
    const name = document.createElement("span");
    name.className = "tname";
    name.textContent = t.name;
    const mute = flag("M", !!t.mute, t.mute ? "Muted: left out of play. Click to put it back" : "Mute: leave this track out of play", () => change((d) => setTrack(d, t.id, { mute: !t.mute })));
    const lock = flag("L", !!t.lock, t.lock ? "Locked: its clips cannot change. Click to unlock" : "Lock: keep this track's clips from changing", () => change((d) => setTrack(d, t.id, { lock: !t.lock })));
    const text = document.createElement("span");
    text.className = "text";
    text.append(name, tag);
    // A sequence's one lane has no mute or lock: the file keeps only its clips.
    if (seqMode) row.append(text);
    else row.append(text, mute, lock);
    list.append(row);
  }
}

function flag(label: string, on: boolean, title: string, click: () => void) {
  const b = document.createElement("button");
  b.className = `flag${on ? " on" : ""}`;
  b.textContent = label;
  b.title = title;
  b.addEventListener("click", (e) => {
    e.stopPropagation();
    click();
  });
  return b;
}

// Reorder lanes by dragging a head up or down; a click selects the track.
$("headList").addEventListener("mousedown", (ev) => {
  const row = (ev.target as HTMLElement).closest<HTMLElement>(".head");
  if (!row || (ev.target as HTMLElement).closest("button") || !doc) return;
  const id = row.dataset.id!;
  selectTrack(id);
  const list = $("headList");
  const line = $("dropLine");
  const startY = ev.clientY;
  let to = -1;
  const move = (e: MouseEvent) => {
    if (Math.abs(e.clientY - startY) < 4 && to < 0) return;
    const top = list.getBoundingClientRect().top;
    to = Math.max(0, Math.min(doc!.tracks.length, Math.round((e.clientY - top) / Lane)));
    line.hidden = false;
    line.style.top = `${Ruler + to * Lane}px`;
  };
  const up = () => {
    window.removeEventListener("mousemove", move);
    window.removeEventListener("mouseup", up);
    line.hidden = true;
    if (to < 0 || !doc) return;
    const from = doc.tracks.findIndex((t) => t.id === id);
    // Dropped below itself: its own leaving moves the rest up one.
    const index = to > from ? to - 1 : to;
    if (index !== from) change((d) => moveTrack(d, id, index));
  };
  window.addEventListener("mousemove", move);
  window.addEventListener("mouseup", up);
});

$("headList").addEventListener("dblclick", (ev) => {
  if ((ev.target as HTMLElement).closest(".head")) $<HTMLInputElement>("f-name")?.select();
});

// ---- inspector -----------------------------------------------------------------------------------

function field(label: string, input: HTMLElement) {
  const l = document.createElement("label");
  l.className = "field";
  const s = document.createElement("span");
  s.textContent = label;
  l.append(s, input);
  return l;
}

function textInput(id: string, value: string, done: (v: string) => void) {
  const i = document.createElement("input");
  i.type = "text";
  i.id = id;
  i.value = value;
  i.spellcheck = false;
  i.addEventListener("change", () => done(i.value));
  i.addEventListener("keydown", (e) => {
    if (e.key === "Enter") i.blur();
    if (e.key === "Escape") {
      i.value = value;
      i.blur();
    }
    e.stopPropagation();
  });
  return i;
}

function numberInput(id: string, value: number, step: number, done: (v: number) => void) {
  const i = document.createElement("input");
  i.type = "number";
  i.id = id;
  i.value = String(Number(value.toFixed(3)));
  // Any number is valid: a frame's step (1/30 s) made the browser call a typed 1 invalid in a tooltip.
  // The arrow keys step by `step` here instead.
  i.step = "any";
  i.min = "0";
  i.addEventListener("change", () => {
    const v = Number(i.value);
    if (i.value.trim() && Number.isFinite(v)) done(v);
    else i.value = String(value);
  });
  i.addEventListener("keydown", (e) => {
    if (e.key === "Enter") i.blur();
    if (e.key === "ArrowUp" || e.key === "ArrowDown") {
      e.preventDefault();
      const v = Number(i.value);
      if (Number.isFinite(v)) {
        // To the next whole step, so a frame's third of a tenth does not drift: 1, 1.033, 1.067.
        const next = Math.round((v + (e.key === "ArrowUp" ? step : -step)) / step) * step;
        // A mark has no least value (its `min` is taken off); everything else stops at 0.
        i.value = String(Number((i.min ? Math.max(0, next) : next).toFixed(3)));
        i.dispatchEvent(new Event("change"));
      }
    }
    e.stopPropagation();
  });
  return i;
}

function fact(label: string, value: string, title?: string) {
  const p = document.createElement("p");
  p.className = "fact";
  if (title) p.title = title;
  const s = document.createElement("span");
  s.textContent = label;
  p.append(s, value);
  return p;
}

function heading(text: string) {
  const h = document.createElement("h2");
  h.textContent = text;
  return h;
}

function action(label: string, title: string, click: () => void) {
  const b = document.createElement("button");
  b.textContent = label;
  b.title = title;
  b.addEventListener("click", click);
  return b;
}

/** The scene's pins as the preview draws them: from the scene's origin, when the scene has a place, and no further than a street away. */
function postsOf(d: SceneDoc | null | undefined) {
  const link = d ? pinsOf(d) : undefined;
  const frame = d ? placeFrame(d) : undefined;
  if (!link || !frame) return [];
  return link.pins.map((p) => ({ title: p.title, ...markFrom(frame, p.at) })).filter((p) => Math.hypot(p.x, p.y) <= 150);
}

function drawInspector() {
  const box = $("inspector");
  // Typing in a field is not thrown away by a redraw the field's own change caused.
  const focus = document.activeElement?.id;
  box.textContent = "";
  if (!doc) return;
  // During a drag the fields follow the clip as it would land.
  const d = drag?.preview ?? doc;
  const fps = d.fps;
  if (sel.size === 1) {
    const found = findClip(d, [...sel][0]);
    if (!found) return;
    const { clip, track } = found;
    const play = playOf(clip);
    box.append(
      heading(clip.kind === "transition" ? "Transition" : clip.kind === "sequence" ? "Sequence block" : "Clip"),
      field("Name", textInput("f-name", clip.name ?? "", (v) => change((x) => renameClip(x, clip.id, v)))),
      field("Start (s)", numberInput("f-start", clip.start, frame(d), (v) => change((x) => moveClips(x, [clip.id], toFrame(x, v) - clip.start)))),
      ...(play
        ? [
            fact("Length", `${Number(clip.length.toFixed(3))} s`),
            field("In (s)", numberInput("f-in", play.in, frame(d), (v) => change((x) => setPlay(x, clip.id, { in: v })))),
            field("Out (s)", numberInput("f-out", play.out, frame(d), (v) => change((x) => setPlay(x, clip.id, { out: v })))),
            field("Speed", numberInput("f-speed", play.speed, 0.05, (v) => change((x) => setPlay(x, clip.id, { speed: v })))),
            field("Loops", numberInput("f-loops", play.loops, 1, (v) => change((x) => setPlay(x, clip.id, { loops: Math.round(v) })))),
          ]
        : clip.kind === "sequence" || clip.kind === "line"
          ? [fact("Length", `${Number(clip.length.toFixed(3))} s`)]
          : [field("Length (s)", numberInput("f-length", clip.length, frame(d), (v) => change((x) => trimClip(x, clip.id, "end", toFrame(x, clip.start + v)))))]),
      fact("Frames", `${Math.round(clip.start * fps)} to ${Math.round(clipEnd(clip) * fps)} (${Math.round(clip.length * fps)})`),
      fact("Track", `${track.name}${track.lock ? " (locked)" : ""}`),
    );
    if (play) {
      box.append(
        fact("Animation", play.anim.name),
        fact("From", play.anim.set ? (play.anim.set.split("\\").pop() ?? play.anim.set) : "A made animation", play.anim.set),
        fact("Its length", `${Number(play.anim.seconds.toFixed(3))} s`),
        fact("Its rig", play.anim.rig ? rigName(play.anim.rig) : "Not known"),
      );
      const why = unfit(track, clip);
      if (why) box.append(note(`Unfit: ${why}. It stays on the track, and will not play on this actor.`));
      // Moving shots: a made clip with a camera keyed on its own timeline in REDcode gives the scene a shot.
      const cam = play.anim.id ? madeCameras[play.anim.id] : undefined;
      if (cam && !seqMode)
        box.append(
          action("Shot from the Clip", "Make a shot on the camera track from the camera keyed on this clip in REDcode, over the clip's time. The shot is the scene's own from then on; press again to make it anew", () => {
            const got = attempt((x) => shotFromClip(x, clip.id, cam));
            if (!got) return;
            sel = new Set([got.id]);
            selTrack = got.doc.tracks.find((t) => t.kind === "camera")?.id ?? selTrack;
            commit(got.doc);
          }),
          note(`This clip has a camera of its own, keyed in REDcode (${cam.keys.length} ${cam.keys.length === 1 ? "key" : "keys"}).`),
        );
    } else if (clip.kind === "anim") box.append(note("A named block with no animation yet. Add one from the Animations view with Add to Track."));
    // D6a: a weather clip holds a weather in the game for as long as it lasts.
    if (clip.kind === "weather") {
      const w = weatherOf(clip);
      const state = w?.state ?? "";
      const known = weathers.includes(state);
      box.append(
        field(
          "Weather",
          weathers.length
            ? choice("f-weather", state, [...(state ? [] : [["", "Choose a weather", true] as [string, string, boolean]]), ...(state && !known ? [[state, weatherLabel(state)] as [string, string]] : []), ...weathers.map((s): [string, string] => [s, weatherLabel(s)])], (v) => change((x) => setWeather(x, clip.id, { state: v })))
            : textInput("f-weather", state, (v) => change((x) => setWeather(x, clip.id, { state: v }))),
        ),
        field("Blend (s)", numberInput("f-blend", w?.blend ?? DefaultBlend, 0.5, (v) => change((x) => setWeather(x, clip.id, { blend: v })))),
      );
      if (!weathers.length) box.append(note("The game's weathers are not read yet (it needs the game's files): type a preset such as WeatherPresets.Rain, or a weather state's own name."));
      if (!w) box.append(note("No weather yet: the clip does nothing in the game until it has one."));
      else box.append(note("The clip's length is how long the weather is held. The preview names it and tints the view; it draws no rain or fog."));
    }
    // D6c: a camera clip is a shot: where the camera stands, where it looks, its lens, and how the view arrives.
    if (clip.kind === "camera") {
      const s = shotOf(clip);
      const fromView = () => {
        const v = preview.shotNow();
        change((x) => setShot(x, clip.id, { at: v.at, aim: { yaw: v.yaw, pitch: v.pitch }, ...(s ? {} : { fov: Math.min(FovRange[1], Math.max(FovRange[0], v.fov)) }) }));
      };
      if (!s) box.append(note("No shot yet: the clip does nothing in the game until it has one."), action("Shot from View", "Make this clip a shot from the preview's view as it stands: its place, the way it looks and its lens", fromView));
      else {
        const free = (id: string, value: number, step: number, done: (v: number) => void) => {
          const i = numberInput(id, value, step, done);
          i.removeAttribute("min");
          return i;
        };
        const actors = d.tracks.filter((t) => t.kind === "actor");
        const at = aimsAtActor(s.aim) ? s.aim.track : "";
        const gone = !!at && !aimedAt(d, s);
        // Moving shots: a shot may travel one of the set's paths; its place and its keys then come from the path.
        const paths = stage?.paths ?? [];
        const along = s.along;
        // A shot made from a clip follows the clip's camera until it is keyed by hand.
        const follows = !!shotFrom(clip)?.follows;
        // Worked out from a path or from a clip's camera: the place and the keys are not typed or made by hand.
        const worked = !!along || follows;
        if (follows)
          box.append(
            note("This shot follows the camera keyed on its clip in REDcode, a key every tenth of a second, so its place and keys are not made here. To change the camera, change it in REDcode and press Shot from the Clip on the clip again; or key it by hand."),
            action("Key It by Hand", "Keep only the keys at the clip's own keys' times, eased smoothly between them, and key the shot by hand from then on. Between keys the look is then not quite the clip's camera", () => change((x) => ownKeys(x, clip.id))),
          );
        if ((paths.length || along) && !follows) {
          const known = along && paths.some((p) => p.id === along.path);
          box.append(
            field(
              "Travels",
              choice("f-shotpath", along?.path ?? "", [["", "No path"], ...paths.map((p): [string, string] => [p.id, `${p.name} (${p.length} m)`]), ...(along && !known ? [[along.path, "A path that is gone", true] as [string, string, boolean]] : [])], (v) =>
                change((x) => setAlong(x, clip.id, v ? { path: v } : null, paths)),
              ),
            ),
          );
          if (along) {
            const pct = (id: string, value: number, key: "from" | "to") => numberInput(id, Math.round(value * 1000) / 10, 5, (v) => change((x) => setAlong(x, clip.id, { [key]: v / 100 }, paths)));
            box.append(
              field("From (%)", pct("f-shotfrom", along.from, "from")),
              field("To (%)", pct("f-shotto", along.to, "to")),
              field("Ease", choice("f-shotalongease", along.ease, [["smooth", "Smooth: slow out and slow in"], ["linear", "Linear: an even speed"]], (v) => change((x) => setAlong(x, clip.id, { ease: v as "smooth" | "linear" }, paths)))),
            );
            if (!aimsAtActor(s.aim)) box.append(field("Looks", choice("f-shotlook", along.look, [["points", "As the path's points face"], ["ahead", "Along the path"]], (v) => change((x) => setAlong(x, clip.id, { look: v as "points" | "ahead" }, paths)))));
            box.append(note("The camera travels the path over the clip's length, from From to To of the path's length (To below From travels it backwards). Its place and its keys are worked out from the path, so they are not typed here. Between two points with a facing the look turns evenly from one to the other, past any point that has none; a path with no facing at all looks along the path."));
          }
        }
        box.append(
          ...(worked
            ? []
            : [
                field("Right (m)", free("f-shotx", s.at.x, 0.1, (v) => change((x) => setShot(x, clip.id, { at: { x: v } })))),
                field("Forward (m)", free("f-shoty", s.at.y, 0.1, (v) => change((x) => setShot(x, clip.id, { at: { y: v } })))),
                field("Height (m)", free("f-shotz", s.at.z, 0.1, (v) => change((x) => setShot(x, clip.id, { at: { z: v } })))),
              ]),
        );
        // A shot that follows its clip's camera looks where that camera looks: no other aim is offered until it is keyed by hand.
        if (!follows || aimsAtActor(s.aim)) box.append(
          field(
            "Aims",
            choice("f-shotaim", at, [["", "By its own angles"], ...actors.map((t): [string, string] => [t.id, `At ${t.actor?.name ?? t.name}`]), ...(gone ? [[at, "At an actor who is gone", true] as [string, string, boolean]] : [])], (v) =>
              change((x) => setShot(x, clip.id, { aim: v ? { track: v } : { yaw: undefined } })),
            ),
          ),
        );
        if (aimsAtActor(s.aim)) {
          const height = s.aim.height;
          box.append(field("At height (m)", free("f-shotheight", height, 0.1, (v) => change((x) => setShot(x, clip.id, { aim: { height: v } })))), note(`The camera looks at the actor's mark, ${height === DefaultHeight ? "at a standing person's face" : `${height} m up`}, and follows the mark when it is moved.`));
        } else if (!worked)
          box.append(
            field("Turn (°)", free("f-shotyaw", s.aim.yaw, 5, (v) => change((x) => setShot(x, clip.id, { aim: { yaw: v } })))),
            field("Pitch (°)", free("f-shotpitch", s.aim.pitch, 5, (v) => change((x) => setShot(x, clip.id, { aim: { pitch: v } })))),
          );
        box.append(
          // A shot that follows its clip's camera has the clip's lens at every key.
          ...(follows ? [fact("Lens", "The clip's own, at each key")] : [field("Lens (°)", numberInput("f-shotfov", s.fov, 5, (v) => change((x) => setShot(x, clip.id, { fov: v }))))]),
          field("Glide in (s)", numberInput("f-shotglide", s.glide, 0.5, (v) => change((x) => setShot(x, clip.id, { glide: v })))),
        );
        // A shot that travels a path, or follows its clip's camera, has its place and keys from there: none are made by hand.
        if (!worked) {
        box.append(
          action("Shot from View", "Put this shot where the preview's view is now, looking the way it looks. Its lens stays. On a moving shot this is its first key", fromView),
          // Moving shots: later keys, each where the camera is at a moment of the shot.
          heading("Keys"),
          action("Key from View", "Key the preview's view at the playhead: the camera will be there, looking that way with that lens, at this moment of the shot. A key within a frame of the playhead is replaced; at the clip's start it changes the shot itself", () =>
            change((x) => keyShot(x, clip.id, playhead - clip.start, preview.shotNow(), frame(x) / 2)),
          ),
        );
        (s.keys ?? []).forEach((k, n) => {
          const past = k.t > clip.length + 1e-3;
          box.append(
            field(`Key ${n + 2} at (s)`, numberInput(`f-keyt${n}`, k.t, 0.1, (v) => change((x) => changeKey(x, clip.id, n, { t: v })))),
            field(`Key ${n + 2} lens (°)`, numberInput(`f-keyfov${n}`, k.fov, 5, (v) => change((x) => changeKey(x, clip.id, n, { fov: v })))),
            action(`Go to Key ${n + 2}`, "Put the playhead on this key. With Through the Camera on, moving the view then changes the key", () => setPlayhead(clip.start + k.t)),
            action(`Remove Key ${n + 2}`, "Take this key out of the shot", () => change((x) => removeKey(x, clip.id, n))),
          );
          if (past) box.append(note(`Key ${n + 2} is past the clip's end and is never reached.`));
        });
        if (s.keys) box.append(field("Ease", choice("f-shotease", s.ease ?? "smooth", [["smooth", "Smooth: slow out and slow in"], ["linear", "Linear: an even speed"]], (v) => change((x) => setShot(x, clip.id, { ease: v as "smooth" | "linear" })))));
        box.append(note(s.keys ? "The camera travels from the shot's own place (key 1, the fields above) to each key in turn, and holds the last. To change a key's place or look, go to it and move the view with Through the Camera on, or press Key from View there." : "A shot with keys moves while it is held: put the playhead later in the shot, move the view to where the camera should be by then, and press Key from View. The shot's own place stays as it is."));
        }
        box.append(
          note(`The clip's length is how long the shot is held. A glide of 0 is a cut; above 0 the view takes that long to arrive from the shot before it, or from V's view.${follows ? " Moving the view does not change a shot that follows its clip's camera." : along ? " Moving the view does not change a shot that travels a path." : " With Through the Camera on and this clip selected, moving the view with the playhead at the clip's start changes the shot's own place; later in the clip the view waits for Key from View or Shot from View."}`),
        );
      }
    }
    // D6b: an audio clip is a sound file kept with the scene, or one of the game's sounds by name.
    if (clip.kind === "audio") {
      const s = soundOf(clip);
      const ask = (what: "file" | "event") => () => vscode.postMessage({ type: "sound", do: what, track: track.id, at: clip.start });
      if (!s)
        box.append(
          note("No sound yet: the clip does nothing until it has one. Add a sound file or a game sound to the track; this empty clip can then be deleted."),
          action("Add Sound File...", "A WAV, OGG, MP3 or FLAC, copied into the scene's folder, as a new clip", ask("file")),
          action("Add Game Sound...", "One of the game's own sounds, by its name, as a new clip", ask("event")),
        );
      else if (s.file) {
        const found = s.file in soundUrls;
        const why = sound.failed(s.file);
        const f = fact("File", s.file, s.file);
        f.id = "f-soundfile";
        f.dataset.state = !found ? "missing" : why ? "unread" : "found";
        box.append(f);
        if (s.seconds) box.append(fact("Its length", `${Number(s.seconds.toFixed(3))} s`), fact("Plays", `${Number(s.in.toFixed(3))} to ${Number((s.in + clip.length).toFixed(3))} s of it`));
        const fade = (id: string, key: "fadeIn" | "fadeOut") => numberInput(id, s[key], 0.1, (v) => change((x) => setSound(x, clip.id, { [key]: v })));
        box.append(
          field("Volume", numberInput("f-volume", s.volume, 0.1, (v) => change((x) => setSound(x, clip.id, { volume: v })))),
          field("Fade in (s)", fade("f-fadein", "fadeIn")),
          field("Fade out (s)", fade("f-fadeout", "fadeOut")),
          field("Follows", choice("f-category", s.category, Categories.map((c): [string, string] => [c, `${CategoryNames[c]} volume`]), (v) => change((x) => setSound(x, clip.id, { category: v })))),
        );
        if (!found) box.append(note(`The file is not in the scene's folder (${s.file}): the clip is silent here and left out of the game. Put the file back, or delete the clip and add the sound again.`));
        else if (why) box.append(note(`The file could not be read here: ${why}. It is silent in the preview.`));
        else box.append(note(`Drag an edge to play less of the file: the clip stops at the file's ends. Volume is from 0 to ${MaxVolume}; 1 is as recorded. The preview plays it with the playhead; dragging the playhead is silent.`));
      } else {
        const e = fact("Game sound", s.event ?? "", s.event);
        e.id = "f-soundevent";
        box.append(
          e,
          action("Hear", "Play one recording of this sound in VS Code, through EDGEwave", () => vscode.postMessage({ type: "sound", do: "hear", event: s.event })),
          action("Change Game Sound...", "Pick another of the game's sounds for this clip", () => vscode.postMessage({ type: "sound", do: "pick", clip: clip.id })),
          note("The clip's length is yours to set: the sound is posted at its start and stopped at its end. When the preview plays, it is heard through EDGEwave, if EDGEwave is installed: one recording from its start, when play reaches the clip's start, one game sound at a time, at its own volume. Without EDGEwave it is silent here."),
        );
      }
    }
    // Lines: a line clip is one spoken line of the game's, as long as its voice.
    if (clip.kind === "line") {
      const l = lineOf(clip);
      const who = speakerOf(d, track);
      if (!l) box.append(note("No line yet: this clip says nothing. Add a line to the lane with Add Line; this empty clip can then be deleted."));
      else {
        const says = fact("Says", l.text ?? "No words in this language", l.text);
        says.id = "f-linetext";
        box.append(
          says,
          fact("Speaker", who?.actor ? actorLabel(who.actor) : (who?.name ?? "Nobody")),
          fact("Line id", l.id),
          fact("Voice file", l.voice ? (l.voice.split("\\").pop() ?? l.voice) : "None", l.voice),
          fact("Lip sync", `${l.clip} in ${l.set.split("\\").pop() ?? l.set}`, l.set),
          note(`A line is as long as its voice: it moves, and cannot be trimmed or split. In the game each line is a small scene of its own, so leave about ${SceneTail} s after a line before the same actor speaks again.`),
        );
      }
    }
    const seq = seqOf(clip);
    if (clip.kind === "sequence" && seq) {
      const state = links[clip.id] ?? "linked";
      box.append(
        fact("Sequence", seq.name || "No name"),
        fact("Clips", String(seq.clips.filter((c) => c.kind !== "transition").length)),
        fact("Its rig", seq.rig ? rigName(seq.rig) : "Not known"),
        note(
          state === "missing"
            ? "The sequence is not on this PC's Desk. The block plays the copy the scene keeps."
            : state === "blocked"
              ? "The sequence on the Desk has changed, and its new length does not fit here. The block plays its older copy. Make room, then open the scene again."
              : state === "newer"
                ? "The sequence on the Desk has changed since this copy was taken. The block plays its older copy until the scene is opened again or the sequence is saved."
              : "Linked to the sequence on the Desk: a change saved there shows here. The scene keeps a copy, so it opens without it.",
        ),
      );
      const why = unfit(track, clip);
      if (why) box.append(note(`Unfit: ${why}. It stays on the track, and will not play on this actor.`));
      box.append(
        action("Open Sequence", "Open the sequence in its own tab (or double-click the block)", () => vscode.postMessage({ type: "openSeq", id: seq.id })),
        action("Unpack", "Turn the block into its clips and transitions on this lane, with no link to the sequence", () => {
          const made = attempt((x) => unpackSeq(x, clip.id));
          if (!made) return;
          sel = new Set(made.ids);
          commit(made.doc);
        }),
      );
    }
    if (clip.kind === "transition") {
      const now = transitionOf(clip);
      const { a, b } = joinOf(track, clip);
      const said = transitionNote(track, clip);
      box.append(
        field(
          "Method",
          choice("f-method", now.method, [["blend", "Blend"], ["inertial", "Inertial"], ["ai", "AI (no provider yet)", true]], (v) => change((x) => setTransition(x, clip.id, { method: v }))),
        ),
        field(
          "Ease",
          choice("f-ease", now.ease, [["smooth", "Smooth"], ["linear", "Linear"], ["in", "Ease in"], ["out", "Ease out"]], (v) => change((x) => setTransition(x, clip.id, { ease: v }))),
        ),
      );
      if (a && b) box.append(fact("Joins", `${clipLabel(a)} to ${clipLabel(b)}`));
      box.append(
        note(now.method === "inertial" ? "Inertial: the second clip plays whole from its start, and the difference from the first clip's pose fades away." : now.method === "blend" ? "Blend: both clips play, mixed from the first to the second." : ""),
        note(said.text),
      );
    } else if (track.kind === "actor" && play && bareJoin(track, clip)) box.append(note("No transition leads into this clip: the preview cuts here. The game will blend it briefly by itself."));
    // D5b: what the game will not play as the preview shows it. The cut at a bare join is said above.
    // D6a: a weather clip says what the game does with it.
    // D6b: so does a sound clip.
    if (track.kind === "actor" || track.kind === "weather" || track.kind === "audio" || track.kind === "line" || track.kind === "camera") {
      // In a sequence's own tab every clip would say the same thing (it plays on an actor, in a scene): left out there.
      const said = notesFor(cuesOf(d, made).notes, track, clip).filter((n) => n.kind !== "cut" && !(seqMode && n.kind === "standIn"));
      if (said.length) {
        // Near the top, under Name and Start: below the clip's other fields it was out of view in a short inspector.
        const before = box.children[3] ?? null;
        box.insertBefore(heading("In the game"), before);
        for (const n of said) {
          const p = note(n.text);
          p.classList.add("game");
          p.dataset.kind = n.kind;
          box.insertBefore(p, before);
        }
      }
    }
  } else if (sel.size > 1) {
    box.append(heading(`${sel.size} clips`), note("Drag them together, or copy, cut and delete them."));
  } else {
    const track = findTrack(d, selTrack);
    if (track) {
      if (seqMode) {
        const rig = track.actor?.rig;
        box.append(
          heading("Sequence"),
          fact("Clips", String(track.clips.filter((c) => c.kind !== "transition").length)),
          fact("Rig", rig ? rigName(rig) : "Not known"),
          note("A run of clips and transitions for one rig. The body is the game's base body for the rig. Add to Track on the Desk puts the sequence on an actor's track in a scene, as one block."),
        );
      } else
        box.append(
          heading(`${TrackKindNames[track.kind]} track`),
          field("Name", textInput("f-name", track.name, (v) => change((x) => setTrack(x, track.id, { name: v })))),
          fact("Clips", String(track.clips.length)),
        );
      if (track.kind === "actor" && !seqMode) {
        const a = track.actor;
        if (a) {
          box.append(fact("Actor", actorLabel(a)));
          if (a.record) box.append(fact("Record", a.record));
          if (a.record) box.append(fact("Appearance", a.appearance ?? "Any: the game picks"));
          box.append(fact("Rig", a.rig ? rigName(a.rig) : "Not read yet"));
          if (a.player) box.append(note("In the game this is your own V. The preview shows the game's base body, without a head."));
          // The mark: where the actor stands in the scene, and which way it faces.
          const mark = markOf(d, track.id);
          const markInput = (id: string, key: "x" | "y" | "yaw", step: number) => {
            const i = numberInput(id, mark[key], step, (v) => change((x) => setMark(x, track.id, { [key]: v })));
            i.removeAttribute("min");
            return i;
          };
          // D5a: a person of the set stands where the set has them.
          const placed = !!stage && fromOf(track) !== undefined;
          if (placed)
            box.append(
              fact("Right (m)", String(mark.x)),
              fact("Forward (m)", String(mark.y)),
              fact("Turn (°)", String(mark.yaw)),
              note(
                stage!.gone.includes(track.id)
                  ? `This person is no longer in the set "${stage!.name}". The track keeps its clips and its place.`
                  : `Placed by the set "${stage!.name}". Move the person in EDGEbuilder; the scene follows when it is opened again.`,
              ),
            );
          else
            box.append(
              field("Right (m)", markInput("f-markx", "x", 0.1)),
              field("Forward (m)", markInput("f-marky", "y", 0.1)),
              field("Turn (°)", markInput("f-markyaw", "yaw", 15)),
            );
          // DR3: the mark can follow one of the scene's pins.
          const pins = pinsOf(d);
          if (pins && !placed) {
            const at = markPin(track) ?? "";
            const gone = at && !pins.pins.some((p) => p.title === at);
            box.append(
              field(
                "At pin",
                choice("f-markpin", at, [["", "None"], ...pins.pins.map((p): [string, string] => [p.title, p.title]), ...(gone ? [[at, `${at} (gone)`, true] as [string, string, boolean]] : [])], (v) =>
                  change((x) => (v ? markAtPin(x, track.id, v) : setMark(x, track.id, {}))),
                ),
              ),
            );
            if (at) box.append(note("The actor stands at this pin and moves with it. Typing a number above lets go of the pin."));
          }
        } else box.append(note("Nobody acts on this track yet."));
        box.append(action(a ? "Change Actor..." : "Choose Actor...", "Pick one of the game's characters, or V, for this track. Its clips stay", () => vscode.postMessage({ type: "chooseActor", track: track.id })));
        // Lines: an actor's spoken lines go on a lane of their own, under this one.
        if (!lineTrackOf(d, track.id))
          box.append(
            action("Add Line Lane", "A lane under this track for the actor's spoken lines: a line runs beside the body's clips", () => {
              const made = attempt((x) => addLineTrack(x, track.id));
              if (!made) return;
              sel = new Set();
              selTrack = made.id;
              commit(made.doc);
            }),
          );
      }
      // Lines: a line lane takes the game's own lines of its actor's voice.
      if (track.kind === "line") {
        const who = speakerOf(d, track);
        const voice = voiceOf(track);
        box.append(
          fact("Speaker", who?.actor ? actorLabel(who.actor) : (who?.name ?? "Nobody")),
          fact("Voice", voice?.tag ?? "Not chosen yet"),
          note("Spoken lines of this actor, beside the body's clips. A line is one of the game's own lines, picked from a voice's scenes; it goes at the playhead."),
          action("Add Line...", "Pick one of the game's lines for this actor, as a new clip at the playhead. It needs the game's files", () => vscode.postMessage({ type: "line", do: "add", track: track.id, at: playhead })),
          action(voice ? "Change Voice..." : "Choose Voice...", "Whose lines this lane picks from: a voice of the game", () => vscode.postMessage({ type: "line", do: "voice", track: track.id })),
          action("Remove Line Lane", "Take this lane and its lines out of the scene. Undo brings it back", () => {
            sel = new Set();
            change((x) => removeTrack(x, track.id));
          }),
        );
      }
      if (!seqMode && track.kind !== "line") box.append(
        action("Copy Track", "Copy this track with its actor, its place and its clips (Ctrl+C with no clip selected). Ctrl+V pastes it as a new track, here or in another scene's tab", () => void copyTrack()),
        action("Remove Track","Take this track and its clips out of the scene. Undo brings it back", () => {
          sel = new Set();
          change((x) => removeTrack(x, track.id));
        }),
      );
      if (track.kind === "ai") box.append(note("What an AI track does is not decided yet. It holds named blocks for now."));
      // D6c: the camera track takes shots, each made from the preview's view.
      if (track.kind === "camera")
        box.append(
          note("Each clip is a shot: the game's view cuts or glides to it at its start, and where no shot is the view is V's own. Move the preview's view to where the camera should be, then press Shot from View. V can still walk and look around during a shot."),
          action("Shot from View", "A new shot at the playhead, from the preview's view as it stands: its place, the way it looks and its lens", () => newClip(track.id, playhead)),
        );
      // D6b: an audio track takes sound files and the game's own sounds.
      if (track.kind === "audio")
        box.append(
          note("Sounds go here at the playhead: a sound file, copied into the scene's folder, or one of the game's own sounds by name. In the game every sound is heard flat, as if at V."),
          action("Add Sound File...", "A WAV, OGG, MP3 or FLAC, copied into the scene's folder, as a new clip at the playhead", () => vscode.postMessage({ type: "sound", do: "file", track: track.id, at: playhead })),
          action("Add Game Sound...", "One of the game's own sounds, by its name, as a new clip at the playhead", () => vscode.postMessage({ type: "sound", do: "event", track: track.id, at: playhead })),
        );
    }
    box.append(
      heading(seqMode ? "The file" : "Scene"),
      // A sequence is named by its item on the Desk: Rename there.
      seqMode ? fact("Name", d.name) : field("Name", textInput("f-scene", d.name, (v) => commit({ ...d, name: v.trim() }))),
      fact("Length", `${fmt(sceneLength(d))}  ·  ${Math.round(sceneLength(d) * fps)} frames`),
      fact("Frame rate", `${fps} a second`),
    );
    // D5a: the set, an EDGEbuilder scene the scene plays on.
    if (!seqMode) {
      const ask = (what: "choose" | "remove" | "add") => () => vscode.postMessage({ type: "set", do: what });
      box.append(heading("Set"));
      if (!stage) box.append(note(`No set: the scene plays ${(d.anchor as { mode: string }).mode === "world" ? "at its own place in the world" : "in front of V"}. A set is an EDGEbuilder scene, the stage with its props and people.`), action("Choose Set...", "Pick an EDGEbuilder scene from the Library or the open project for this scene to play on", ask("choose")));
      else {
        const p = fact("Set", stage.name || "No name");
        p.id = "f-set";
        p.dataset.state = stage.state;
        box.append(p);
        if (stage.state === "missing") box.append(note(`${stage.why ?? "The set was not found"}. The scene keeps the places it last read.`));
        else {
          box.append(fact("On it", `${count(stage.people, "person", "people")}, ${count(stage.props.length, "prop")}${stage.vehicles ? `, ${count(stage.vehicles, "vehicle")}` : ""}`), note("The scene plays where the set is in the world: it has no place of its own, no viewpoint, and the set's people stand where the set has them. Remove Set frees the scene to play in front of V or at a pin. Props show as plain boxes."));
          if (stage.vehicles) box.append(note("Vehicles have no track yet."));
          // The set's paths (EDGEbuilder's): places, as pins are. Each is drawn in the preview as a line.
          if (stage.paths?.length) {
            box.append(heading("Paths"));
            for (const p of stage.paths) {
              const row = fact(p.name, `${Number(p.length.toFixed(1))} m, ${count(p.points.length, "point")}${p.closed ? ", closed" : ""}`);
              row.classList.add("path");
              row.dataset.path = p.id;
              box.append(row);
            }
            box.append(note("Made in EDGEbuilder, as part of the set. Shown here and in the preview as a cyan line; a shot on the camera track can travel one (Travels, in the shot's inspector)."));
          }
          if (stage.fresh) box.append(action(`Add ${count(stage.fresh, "Person", "People")} from the Set`, "Add an actor track for each person of the set that has none", ask("add")));
        }
        box.append(action("Choose Set...", "Pick another EDGEbuilder scene for this scene to play on", ask("choose")), action("Remove Set", "The scene plays in front of V again. Its tracks and their places stay", ask("remove")));
      }
    }
    // The viewpoint: where V stands and looks when the scene starts in front of V.
    if (!seqMode && d.anchor.mode === "player") {
      const view = viewOf(d);
      const viewInput = (id: string, key: "x" | "y" | "yaw", step: number) => {
        const i = numberInput(id, view[key], step, (v) => change((x) => setView(x, { [key]: v })));
        i.removeAttribute("min");
        return i;
      };
      box.append(
        heading("Viewpoint"),
        note("Where V stands and looks when the scene starts. In the game the scene is put so that V's place and view match this: an actor behind the viewpoint starts behind V. The pink mark in the preview."),
        field("Right (m)", viewInput("f-viewx", "x", 0.1)),
        field("Forward (m)", viewInput("f-viewy", "y", 0.1)),
        field("Turn (°)", viewInput("f-viewyaw", "yaw", 15)),
        action("Look from Viewpoint", "Put the preview's view at the viewpoint, at eye height. The game's own view is wider", () => preview.look()),
        action("Viewpoint from View", "Put the viewpoint where the preview's view is now, looking the way it looks", () => {
          const now = preview.viewNow();
          if (now) change((x) => setView(x, now));
        }),
      );
    }
    // DR3: the scene's pins, named places in the world from a pin file.
    if (!seqMode) {
      const pins = pinsOf(d);
      const askPins = () => vscode.postMessage({ type: "pins", do: "choose" });
      box.append(heading("Pins"));
      if (!pins) box.append(note("No pins. A pin is a named place in the world, dropped in the game with EDGEdirector or REDnode's Pins window. An actor or the scene itself can stand at one."), action("Choose Pins...", "Pick a pin file for this scene: the scene's own, one of yours from the game, or one in the open project", askPins));
      else {
        const f = fact("Pins", `${pins.name || "No name"}, ${count(pins.pins.length, "pin")}`, pins.path);
        f.id = "f-pins";
        box.append(f);
        const place = placePin(d) ?? "";
        const world = (d.anchor as { mode: string }).mode === "world";
        // A place that follows a pin the chosen pins no longer have: it keeps its numbers, and says so.
        const placeGone = !!place && !pins.pins.some((p) => p.title === place);
        if (d.set) box.append(note("The scene's place is its set's: the scene plays where the set is, so it cannot be put at a pin. Actors can still stand at pins."));
        else
          box.append(
            field(
              "The scene's place",
              choice("f-placepin", placeGone ? "\u0000place" : place || (world ? "\u0000place" : ""), [["", "In front of V"], ...(world && (!place || placeGone) ? [["\u0000place", placeGone ? `The pin ${place} (gone)` : "A place in the world", true] as [string, string, boolean]] : []), ...pins.pins.map((p): [string, string] => [p.title, `The pin ${p.title}`])], (v) =>
                change((x) => (v ? placeAtPin(x, v) : setPlace(x, undefined))),
              ),
            ),
          );
        const frame = placeFrame(d);
        for (const p of pins.pins) {
          const who = [place === p.title ? "the scene" : "", ...d.tracks.filter((t) => markPin(t) === p.title).map((t) => t.actor?.name ?? t.name)].filter(Boolean);
          const from = frame ? markFrom(frame, p.at) : undefined;
          box.append(fact(p.title, `${from ? `Right ${from.x}, Forward ${from.y}` : p.at.map((n) => Math.round(n * 10) / 10).join(", ")}${who.length ? `  ·  ${who.join(", ")}` : ""}`));
        }
        if (!frame) box.append(note("The scene plays in front of V, wherever V is, so its pins are not in the preview and no actor can stand at one. Give the scene a place: one of its pins above, or The Scene Is Here in EDGEdirector."));
        box.append(action("Choose Pins...", "Pick another pin file for this scene", askPins), action("Remove Pins", "The scene forgets its pins. Actors and the scene keep their places and follow nothing", () => change((x) => unlinkPins(x))));
      }
    }
  }
  if (focus) document.getElementById(focus)?.focus();
}

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Whether a clip follows another with no transition over its start. */
function bareJoin(track: Track, clip: Clip): boolean {
  if (!track.clips.some((c) => c.kind === "anim" && c.start < clip.start - 1e-6)) return false;
  return !track.clips.some((c) => c.kind === "transition" && joinOf(track, c).b?.id === clip.id);
}

/** A drop-down list; an entry marked off cannot be chosen. */
function choice(id: string, value: string, options: [value: string, label: string, off?: boolean][], done: (v: string) => void) {
  const s = document.createElement("select");
  s.id = id;
  for (const [v, label, off] of options) {
    const o = document.createElement("option");
    o.value = v;
    o.textContent = label;
    o.disabled = !!off;
    o.selected = v === value;
    s.append(o);
  }
  s.addEventListener("change", () => done(s.value));
  s.addEventListener("keydown", (e) => e.stopPropagation());
  return s;
}

function note(text: string) {
  const p = document.createElement("p");
  p.className = "dim note";
  p.textContent = text;
  return p;
}

function render() {
  if (!doc) return;
  $("title").textContent = doc.name || "Scene";
  const clips = doc.tracks.reduce((n, t) => n + t.clips.length, 0);
  $("meta").textContent = `${doc.tracks.length} track${doc.tracks.length === 1 ? "" : "s"}  ·  ${clips} clip${clips === 1 ? "" : "s"}  ·  ${fmt(sceneLength(doc), 2)}`;
  const track = findTrack(doc, selTrack);
  const one = sel.size === 1 ? findClip(doc, [...sel][0]) : undefined;
  $<HTMLButtonElement>("addClip").disabled = !track;
  // D6c: on the camera track Add Clip makes a shot from the view. Through the Camera is there while the scene has a camera track.
  $("addClip").textContent = track?.kind === "camera" ? "Shot from View" : "Add Clip";
  const filmed = !seqMode && doc.tracks.some((t) => t.kind === "camera");
  $("through").hidden = !filmed;
  if (!filmed && preview.through()) setThrough(false);
  $("addTransition").hidden = track?.kind !== "actor";
  // D6b: on an audio track the two ways to add a sound stand in for Add Clip, which would make an empty one.
  $("addSound").hidden = track?.kind !== "audio";
  $("addGameSound").hidden = track?.kind !== "audio";
  // Lines: on a line lane Add Line stands in for Add Clip.
  $("addLine").hidden = track?.kind !== "line";
  $("addClip").hidden = track?.kind === "audio" || track?.kind === "line";
  $<HTMLButtonElement>("split").disabled = !one || one.clip.kind === "transition" || one.clip.kind === "sequence" || one.clip.kind === "line";
  $("addTrack").hidden = seqMode;
  $("gamePlay").hidden = seqMode;
  $("saveSeq").hidden = seqMode || track?.kind !== "actor";
  $<HTMLButtonElement>("saveSeq").disabled = ![...sel].some((id) => findClip(doc!, id)?.clip.kind === "anim");
  $<HTMLButtonElement>("remove").disabled = !sel.size;
  $("snap").classList.toggle("on", snapOn);
  $("loop").classList.toggle("on", looping);
  $("play").classList.toggle("on", playing);
  drawHeads();
  drawInspector();
  draw();
}

function selectTrack(id: string) {
  if (selTrack === id && !sel.size) return;
  selTrack = id;
  sel = new Set();
  render();
}

// ---- the view ------------------------------------------------------------------------------------

const MinSpp = 1 / 30 / 40; // a frame is 40 px wide at most
const MaxSpp = 2;

function clampView() {
  spp = Math.min(Math.max(spp, MinSpp), MaxSpp);
  viewStart = Math.max(-20 * spp, viewStart);
}

function fit() {
  const length = Math.max(doc ? sceneLength(doc) : 0, 5);
  spp = (length * 1.1) / width();
  viewStart = -20 * spp;
  fitted = true;
  clampView();
  keepView();
  draw();
}

function zoom(factor: number, atPx = width() / 2) {
  const t = timeAt(atPx);
  spp *= factor;
  clampView();
  viewStart = t - atPx * spp;
  clampView();
  keepView();
  draw();
}

wrap.addEventListener(
  "wheel",
  (ev) => {
    if (ev.ctrlKey || ev.metaKey) {
      ev.preventDefault();
      zoom(ev.deltaY > 0 ? 1.2 : 1 / 1.2, ev.offsetX);
    } else if (ev.shiftKey || Math.abs(ev.deltaX) > Math.abs(ev.deltaY)) {
      ev.preventDefault();
      viewStart += (ev.shiftKey ? ev.deltaY : ev.deltaX) * spp;
      clampView();
      keepView();
      draw();
    }
    // A plain wheel scrolls the lanes up and down, as the browser does.
  },
  { passive: false },
);

$("zoomIn").addEventListener("click", () => zoom(1 / 1.4));
$("zoomOut").addEventListener("click", () => zoom(1.4));
$("fit").addEventListener("click", fit);
$("snap").addEventListener("click", () => {
  snapOn = !snapOn;
  keepView();
  render();
});
new ResizeObserver(() => draw()).observe(wrap);

// The preview's height: the splitter between it and the timeline.
const viewport = $("viewport");
if (saved?.preview) viewport.style.height = `${saved.preview}px`;
$("splitter").addEventListener("mousedown", (ev) => {
  ev.preventDefault();
  const startY = ev.clientY;
  const startH = viewport.offsetHeight;
  const move = (e: MouseEvent) => {
    viewport.style.height = `${Math.max(28, Math.min(window.innerHeight - 130, startH + e.clientY - startY))}px`;
    draw();
  };
  const up = () => {
    window.removeEventListener("mousemove", move);
    window.removeEventListener("mouseup", up);
    keepView();
  };
  window.addEventListener("mousemove", move);
  window.addEventListener("mouseup", up);
});

// ---- the mouse in the lanes ----------------------------------------------------------------------

interface Hit {
  track: Track;
  lane: number;
  clip?: Clip;
  edge?: "start" | "end";
}

function hit(px: number, py: number): Hit | undefined {
  if (!doc || py < Ruler) return undefined;
  const lane = Math.floor((py - Ruler) / Lane);
  const track = doc.tracks[lane];
  if (!track) return undefined;
  // Transitions are on top, so they are found first.
  const ordered = [...track.clips].sort((a, b) => Number(b.kind === "transition") - Number(a.kind === "transition"));
  for (const clip of ordered) {
    const b = box(clip, lane);
    if (px < b.x - 2 || px > b.x + b.w + 2 || py < b.y || py > b.y + b.h) continue;
    const grip = Math.min(Grip, b.w / 3);
    const edge = px <= b.x + grip ? "start" : px >= b.x + b.w - grip ? "end" : undefined;
    return { track, lane, clip, edge };
  }
  return { track, lane };
}

interface Drag {
  kind: "scrub" | "move" | "trim";
  base: SceneDoc;
  /** The document as it would be if the mouse were let go now. */
  preview?: SceneDoc;
  snapLine?: number;
}
let drag: Drag | null = null;

/** The pointer's position in the canvas. */
function at(ev: MouseEvent) {
  const r = canvas.getBoundingClientRect();
  return { px: ev.clientX - r.left, py: ev.clientY - r.top };
}

// ---- a clip's tooltip ----------------------------------------------------------------------------
// A quick look at the clip the pointer rests on (src/tip.ts says what). It comes after a short wait,
// stays where it came while the pointer is on that clip, and goes with a press, a scroll or a key.

const tip = $("tip");
const TipWait = 450;
let tipTimer = 0;
let tipClip = "";

function hideTip() {
  clearTimeout(tipTimer);
  tipTimer = 0;
  tipClip = "";
  tip.hidden = true;
  delete tip.dataset.clip;
}

/** True when the clip's name is drawn whole on the clip, so the tooltip need not repeat it. */
function labelShown(c: Clip, lane: number): boolean {
  if (c.kind === "transition") return false;
  const b = box(c, lane);
  if (b.w <= 24) return false;
  const g = canvas.getContext("2d");
  if (!g) return false;
  g.font = `11px ${colours().font}`;
  const from = Math.max(b.x, 0) + 6;
  return from + g.measureText(clipLabel(c)).width <= Math.min(b.x + b.w - 2, width());
}

function showTip(h: Hit, ev: MouseEvent) {
  if (!doc || !h.clip) return;
  const c = h.clip;
  const s = soundOf(c);
  const said = clipTip(doc, h.track, c, { labelShown: labelShown(c, h.lane), link: links[c.id], soundMissing: !!s?.file && !(s.file in soundUrls), sequence: seqMode, made });
  tip.textContent = "";
  const head = document.createElement("h3");
  head.textContent = said.title;
  tip.append(head);
  if (said.facts.length) {
    const list = document.createElement("dl");
    for (const [label, value] of said.facts) {
      const dt = document.createElement("dt");
      dt.textContent = label;
      const dd = document.createElement("dd");
      dd.textContent = value;
      list.append(dt, dd);
    }
    tip.append(list);
  }
  for (const w of said.warnings) {
    const p = document.createElement("p");
    p.textContent = w;
    tip.append(p);
  }
  tip.dataset.clip = c.id;
  tip.hidden = false;
  // Below and right of the pointer, kept inside the window.
  const r = tip.getBoundingClientRect();
  const left = Math.min(ev.clientX + 14, window.innerWidth - r.width - 6);
  const below = ev.clientY + 18;
  tip.style.left = `${Math.max(6, left)}px`;
  tip.style.top = `${below + r.height > window.innerHeight - 6 ? Math.max(6, ev.clientY - r.height - 10) : below}px`;
}

canvas.addEventListener("mousemove", (ev) => {
  if (drag) return hideTip();
  const { px, py } = at(ev);
  const h = hit(px, py);
  canvas.style.cursor = py < Ruler ? "col-resize" : h?.clip ? (h.track.lock ? "not-allowed" : h.edge ? "ew-resize" : "grab") : "default";
  const id = h?.clip?.id ?? "";
  if (!id) return hideTip();
  if (id === tipClip) {
    // Still on the clip: a tooltip that is up stays; one that waits starts its wait again, so it comes when the pointer rests.
    if (!tip.hidden) return;
  } else {
    // From one clip straight to the next, the tooltip follows at once.
    const was = !tip.hidden;
    hideTip();
    tipClip = id;
    if (was) return showTip(h!, ev);
  }
  clearTimeout(tipTimer);
  tipTimer = window.setTimeout(() => showTip(h!, ev), TipWait);
});
canvas.addEventListener("mouseleave", hideTip);
wrap.addEventListener("wheel", hideTip, { passive: true });
window.addEventListener("keydown", hideTip, true);
window.addEventListener("blur", hideTip);

canvas.addEventListener("mousedown", (ev) => {
  hideTip();
  if (!doc || ev.button !== 0) return;
  canvas.focus();
  const { px, py } = at(ev);
  if (py < Ruler) return scrub(ev);
  const h = hit(px, py);
  if (!h) {
    sel = new Set();
    return render();
  }
  if (!h.clip) {
    selTrack = h.track.id;
    sel = new Set();
    render();
    return scrub(ev);
  }
  const id = h.clip.id;
  if (ev.ctrlKey || ev.metaKey || ev.shiftKey) {
    if (sel.has(id)) sel.delete(id);
    else sel.add(id);
    selTrack = h.track.id;
    return render();
  }
  if (!sel.has(id)) sel = new Set([id]);
  selTrack = h.track.id;
  render();
  if (h.track.lock) return say(`The track "${h.track.name}" is locked`, true);
  if (h.edge && sel.size === 1) trimDrag(ev, h.clip, h.edge);
  else moveDrag(ev, h.clip);
});

canvas.addEventListener("dblclick", (ev) => {
  if (!doc) return;
  const { px, py } = at(ev);
  const h = hit(px, py);
  if (!h) return;
  const block = h.clip && seqOf(h.clip);
  if (block) return vscode.postMessage({ type: "openSeq", id: block.id });
  if (h.clip) return $<HTMLInputElement>("f-name")?.select();
  // D6b: on an audio lane, a sound file is asked for.
  if (h.track.kind === "audio") return send({ type: "sound", do: "file", track: h.track.id, at: Math.max(0, timeAt(px)) });
  // Lines: on a line lane, a line is asked for.
  if (h.track.kind === "line") return send({ type: "line", do: "add", track: h.track.id, at: Math.max(0, timeAt(px)) });
  // An empty place in a lane: a new clip there, a second long.
  newClip(h.track.id, timeAt(px));
});

function setPlayhead(t: number) {
  playhead = Math.max(0, doc ? toFrame(doc, t) : t);
  // A key that moves the playhead while the preview plays: the sounds go on from there. A drag is silent until it ends.
  if (playing && doc && !drag) sound.play(doc, playhead);
  draw();
}

function scrub(ev: MouseEvent) {
  drag = { kind: "scrub", base: doc! };
  // Scrubbing is silent; play that was on is heard again from where the playhead is let go.
  if (playing) sound.stop();
  const move = (e: MouseEvent) => {
    const t = timeAt(at(e).px);
    setPlayhead(snapOn && !e.altKey ? snap(doc!, t, clipEdges(doc!), 6 * spp) : t);
  };
  move(ev);
  during(move, () => {
    if (playing && doc) sound.play(doc, playhead);
  });
}

/** Follows the mouse until it is let go, then commits the drag's preview. */
function during(move: (e: MouseEvent) => void, done: () => void) {
  const up = () => {
    window.removeEventListener("mousemove", move);
    window.removeEventListener("mouseup", up);
    const result = drag?.preview;
    drag = null;
    done();
    if (result) commit(result);
    else render();
  };
  window.addEventListener("mousemove", move);
  window.addEventListener("mouseup", up);
}

/** The edges a dragged clip snaps to: the other clips' and the playhead. */
function snapEdges(base: SceneDoc, moving: Iterable<string>) {
  return [...clipEdges(base, moving), playhead];
}

function moveDrag(ev: MouseEvent, grabbed: Clip) {
  const base = doc!;
  const ids = [...sel];
  const start = at(ev);
  const edges = snapEdges(base, ids);
  const from = findClip(base, grabbed.id)!.track;
  const oneTrack = ids.every((id) => findClip(base, id)?.track.id === from.id);
  let moved = false;
  drag = { kind: "move", base };
  canvas.style.cursor = "grabbing";
  const move = (e: MouseEvent) => {
    const p = at(e);
    if (!moved && Math.abs(p.px - start.px) < 3 && Math.abs(p.py - start.py) < 3) return;
    moved = true;
    let to = grabbed.start + (p.px - start.px) * spp;
    let line: number | undefined;
    if (snapOn && !e.altKey) {
      // The start edge first, then the end edge: whichever is nearer an edge wins.
      const reach = 8 * spp;
      const s = snap(base, to, edges, reach);
      const en = snap(base, to + grabbed.length, edges, reach);
      const sNear = edges.includes(s) ? Math.abs(s - to) : Infinity;
      const eNear = edges.includes(en) ? Math.abs(en - (to + grabbed.length)) : Infinity;
      if (sNear <= eNear && sNear < Infinity) [to, line] = [s, s];
      else if (eNear < Infinity) [to, line] = [en - grabbed.length, en];
      else to = toFrame(base, to);
    } else to = toFrame(base, to);
    const first = Math.min(...ids.map((id) => findClip(base, id)!.clip.start));
    const delta = Math.max(to - grabbed.start, -first);
    const lane = Math.floor((p.py - Ruler) / Lane);
    const over = base.tracks[lane];
    const target = oneTrack && over && over.id !== from.id && over.kind === from.kind && !over.lock ? over.id : undefined;
    try {
      drag!.preview = moveClips(base, ids, delta, target);
      drag!.snapLine = line;
    } catch (err) {
      if (!(err instanceof EditError)) throw err;
      // In the way: the clips stay where they last fitted.
      drag!.snapLine = undefined;
    }
    draw();
    drawInspector();
  };
  during(move, () => (canvas.style.cursor = "default"));
}

function trimDrag(ev: MouseEvent, clip: Clip, edge: "start" | "end") {
  const base = doc!;
  const edges = snapEdges(base, [clip.id]);
  drag = { kind: "trim", base };
  const move = (e: MouseEvent) => {
    const raw = timeAt(at(e).px);
    const t = snapOn && !e.altKey ? snap(base, raw, edges, 8 * spp) : toFrame(base, raw);
    try {
      drag!.preview = trimClip(base, clip.id, edge, t);
      drag!.snapLine = edges.includes(t) ? t : undefined;
    } catch (err) {
      if (!(err instanceof EditError)) throw err;
      // Refused (a looping clip's start, say): the clip stays, and the reason shows.
      drag!.snapLine = undefined;
      say(err.message, true);
    }
    draw();
    drawInspector();
  };
  during(move, () => {});
}

// ---- commands ------------------------------------------------------------------------------------

function newClip(trackId: string, at: number, kind?: "transition") {
  // D6c: on the camera track a new clip is a shot from the preview's view.
  const camera = doc && findTrack(doc, trackId)?.kind === "camera";
  const made = attempt((d) => (camera ? addShotClip(d, trackId, { start: toFrame(d, Math.max(0, at)), view: preview.shotNow() }) : addClip(d, trackId, { start: Math.max(0, at), length: kind ? 0.4 : 1, kind })));
  if (!made) return;
  sel = new Set([made.id]);
  selTrack = trackId;
  commit(made.doc);
}

$("addClip").addEventListener("click", () => selTrack && newClip(selTrack, playhead));
$("addSound").addEventListener("click", () => selTrack && send({ type: "sound", do: "file", track: selTrack, at: playhead }));
$("addGameSound").addEventListener("click", () => selTrack && send({ type: "sound", do: "event", track: selTrack, at: playhead }));
$("addLine").addEventListener("click", () => selTrack && send({ type: "line", do: "add", track: selTrack, at: playhead }));
$("saveSeq").addEventListener("click", () => sel.size && vscode.postMessage({ type: "saveSeq", clips: [...sel] }));
$("addTransition").addEventListener("click", () => {
  if (!selTrack) return;
  const made = attempt((d) => addTransition(d, selTrack, playhead));
  if (!made) return;
  sel = new Set([made.id]);
  commit(made.doc);
});

function splitSelected() {
  if (sel.size !== 1) return;
  const made = attempt((d) => splitClip(d, [...sel][0], playhead));
  if (made) commit(made.doc);
}
$("split").addEventListener("click", splitSelected);

function removeSelected() {
  if (!sel.size) return;
  const ids = [...sel];
  const next = attempt((d) => removeClips(d, ids));
  if (!next) return;
  sel = new Set();
  commit(next);
}
$("remove").addEventListener("click", removeSelected);

/** What Copy holds is of another scene and has sound files: Paste asks the host, which copies the files over first. */
let heldFiles = false;

/** Keeps what was copied, here and, through the host, in every other scene's tab. */
function hold(held: Held) {
  vscode.setState({ ...(vscode.getState() ?? {}), clipboard: held });
  heldFiles = false;
  send({ type: "copy", held });
}

/** The selected clips' own copy, or undefined with a line said when they cannot be copied together. */
function selectedClips(): Held | undefined {
  if (!doc || !sel.size) return undefined;
  const found = [...sel].map((id) => findClip(doc!, id)!).filter(Boolean);
  if (!found.length) return undefined;
  const kinds = new Set(found.map((f) => f.track.kind));
  if (kinds.size > 1) return void say("Clips from tracks of different kinds cannot be copied together", true);
  return { kind: found[0].track.kind, clips: found.map((f) => f.clip) };
}

function copySelected(): boolean {
  const held = selectedClips();
  if (!held || "track" in held) return false;
  hold(held);
  say(`${held.clips.length} clip${held.clips.length === 1 ? "" : "s"} copied. Paste here or in another scene's tab`);
  return true;
}

/** Copies the selected track whole: its actor, its mark and its clips. */
function copyTrack(): boolean {
  const track = doc && findTrack(doc, selTrack);
  if (!track) return false;
  if (track.kind === "line") return say("A line lane is copied with its actor: select the actor's track", true), false;
  // An actor's line lane goes along.
  const lane = track.kind === "actor" ? lineTrackOf(doc!, track.id) : undefined;
  // The actor's place goes along as numbers: a place by the track's order would be another in the scene it lands in.
  hold({ track: track.actor ? { ...track, actor: { ...track.actor, at: { ...(track.actor.at as object | undefined), ...markOf(doc!, track.id) } } } : track, ...(lane ? { line: lane } : {}) });
  say(`The track "${track.name}" is copied with ${count(track.clips.length, "clip")}${lane ? ` and ${count(lane.clips.length, "line")}` : ""}. Paste here or in another scene's tab`);
  return true;
}

function paste() {
  if (!doc || !vscode.getState()?.clipboard) return;
  if (heldFiles) return send({ type: "paste" });
  pasteHeld(vscode.getState()!.clipboard!);
}

function pasteHeld(held: Held) {
  if (!doc) return;
  if ("track" in held) {
    if (seqMode) return say("A sequence has one track: copy the track's clips and paste those", true);
    const made = attempt((d) => pasteTrack(d, held.track, held.line));
    if (!made) return;
    sel = new Set();
    selTrack = made.id;
    return commit(made.doc);
  }
  // Onto the selected track when it is of the clips' kind, else the first track that is.
  const target = findTrack(doc, selTrack)?.kind === held.kind ? findTrack(doc, selTrack) : doc.tracks.find((t) => t.kind === held.kind && !t.lock);
  if (!target) return say(`There is no ${TrackKindNames[held.kind].toLowerCase()} track to paste onto`, true);
  const made = attempt((d) => pasteClips(d, target.id, held.clips, playhead));
  if (!made) return;
  sel = new Set(made.ids);
  selTrack = target.id;
  commit(made.doc);
}

// Add Track: a menu of the kinds.
const menu = $("kindMenu");
for (const kind of TrackKinds) {
  // A line lane is added from its actor's track, not from this menu.
  if (kind === "line") continue;
  const b = document.createElement("button");
  b.textContent = TrackKindNames[kind];
  b.className = `kind-${kind}`;
  b.addEventListener("click", () => {
    menu.hidden = true;
    const next = attempt((d) => addTrack(d, kind));
    if (!next) return;
    selTrack = next.tracks[next.tracks.length - 1].id;
    sel = new Set();
    commit(next);
  });
  menu.append(b);
}
$("addTrack").addEventListener("click", (ev) => {
  ev.stopPropagation();
  const r = $("addTrack").getBoundingClientRect();
  menu.style.left = `${r.left}px`;
  menu.style.top = `${r.bottom + 2}px`;
  menu.hidden = !menu.hidden;
});
document.addEventListener("click", () => (menu.hidden = true));
$("openText").addEventListener("click", () => send({ type: "openText" }));

// ---- transport -----------------------------------------------------------------------------------

function tick(now: number) {
  if (!playing || !doc) return;
  const end = sceneLength(doc);
  playhead += (now - lastTick) / 1000;
  lastTick = now;
  if (playhead >= end) {
    if (looping && end > 0) {
      playhead = 0;
      sound.play(doc, 0);
    } else {
      playhead = end;
      playing = false;
      sound.stop();
      render();
      return;
    }
  }
  // Keep the playhead in view.
  if (x(playhead) > width() - 30 || x(playhead) < 0) {
    viewStart = playhead - 40 * spp;
    clampView();
  }
  draw();
  requestAnimationFrame(tick);
}

function play() {
  if (!doc || playing) return;
  if (gameRun) return say("The game is playing this scene: stop it there first", true);
  const end = sceneLength(doc);
  if (end <= 0) return say("The scene has no clips to play yet", true);
  if (playhead >= end - 1e-6) playhead = 0;
  playFrom = playhead;
  playing = true;
  lastTick = performance.now();
  sound.play(doc, playhead);
  render();
  requestAnimationFrame(tick);
}

function stopPlay(back = false) {
  const was = playing;
  playing = false;
  sound.stop();
  if (back) playhead = was ? playFrom : 0;
  if (doc) {
    playhead = toFrame(doc, playhead);
    // A playhead sent back out of a zoomed-in timeline's sight: the timeline goes back with it.
    if (back && (playhead < viewStart || playhead > viewStart + width() * spp)) viewStart = Math.max(0, playhead - 20 * spp);
    render();
  }
}

/** The playhead to the clip edge before or after it. */
function toEdge(dir: -1 | 1) {
  if (!doc) return;
  const edges = clipEdges(doc);
  const next = dir > 0 ? edges.find((e) => e > playhead + 1e-6) : [...edges].reverse().find((e) => e < playhead - 1e-6);
  if (next === undefined) return;
  playhead = next;
  if (playing) sound.play(doc, playhead);
  if (x(playhead) > width() - 10 || x(playhead) < 0) {
    viewStart = playhead - (width() / 2) * spp;
    clampView();
  }
  draw();
}

// ---- play in game (D5d) --------------------------------------------------------------------------

/** A play is on in the game: the button reads Stop in Game. */
let gameOn = false;
/** The scene runs in the game since `startedAt` (this PC's clock): the playhead runs with it. */
let gameRun: { startedAt: number; length: number } | undefined;
let gameTicking = false;

function gameTick() {
  gameTicking = false;
  if (!gameRun || !doc) return;
  const t = (Date.now() - gameRun.startedAt) / 1000;
  playhead = Math.max(0, Math.min(gameRun.length, t));
  if (x(playhead) > width() - 30 || x(playhead) < 0) {
    viewStart = playhead - 40 * spp;
    clampView();
  }
  draw();
  // At the end the playhead stays there: the cast holds its last clips until Stop.
  if (t >= gameRun.length) return;
  gameTicking = true;
  requestAnimationFrame(gameTick);
}

function onGame(m: { text?: string; bad?: boolean; active?: boolean; startedAt?: number; length?: number }) {
  gameOn = !!m.active;
  const b = $("gamePlay");
  b.textContent = gameOn ? "Stop in Game" : "Play in Game";
  b.classList.toggle("on", gameOn);
  const line = $("gameLine");
  line.textContent = m.text ?? "";
  line.classList.toggle("bad", !!m.bad);
  gameRun = gameOn && typeof m.startedAt === "number" ? { startedAt: m.startedAt, length: Number(m.length ?? 0) } : undefined;
  if (gameRun && !gameTicking) {
    stopPlay();
    gameTicking = true;
    requestAnimationFrame(gameTick);
  }
}
$("gamePlay").addEventListener("click", () => send({ type: "game", do: gameOn ? "stop" : "play" }));

$("play").addEventListener("click", () => (playing ? stopPlay() : play()));
$("stop").addEventListener("click", () => stopPlay(true));
$("prev").addEventListener("click", () => toEdge(-1));
$("next").addEventListener("click", () => toEdge(1));
$("loop").addEventListener("click", () => {
  looping = !looping;
  keepView();
  render();
});

// ---- keys ----------------------------------------------------------------------------------------

document.addEventListener("keydown", (ev) => {
  if (!doc || (ev.target instanceof Element && ev.target.closest("input, textarea, select"))) return;
  const mod = ev.ctrlKey || ev.metaKey;
  const key = ev.key.toLowerCase();
  const done = () => ev.preventDefault();
  if (key === " ") return done(), playing ? stopPlay() : play();
  if (key === "delete" || key === "backspace") return done(), removeSelected();
  if (key === "s" && !mod) return done(), splitSelected();
  if (key === "home") return done(), setPlayhead(0);
  if (key === "end") return done(), setPlayhead(sceneLength(doc));
  if (key === "arrowleft" || key === "arrowright") {
    done();
    const step = (ev.shiftKey ? 10 : 1) * frame(doc) * (key === "arrowleft" ? -1 : 1);
    return mod ? toEdge(key === "arrowleft" ? -1 : 1) : setPlayhead(playhead + step);
  }
  if (key === "escape") {
    sel = new Set();
    return render();
  }
  if (mod && key === "a") {
    done();
    sel = new Set(doc.tracks.flatMap((t) => t.clips.map((c) => c.id)));
    return render();
  }
  // Copy takes the selected clips, or the selected track when no clip is.
  if (mod && key === "c") return done(), void (sel.size ? copySelected() : copyTrack());
  if (mod && key === "x") return done(), void (copySelected() && removeSelected());
  if (mod && key === "v") return done(), paste();
  if (mod && key === "d") {
    // Duplicate leaves what Copy holds alone.
    done();
    const own = selectedClips();
    if (own) pasteHeld(own);
    return;
  }
  if (key === "+" || key === "=") return zoom(1 / 1.4);
  if (key === "-") return zoom(1.4);
});

send({ type: "ready" });
