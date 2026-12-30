// What a clip's tooltip says when the pointer rests on it in a lane: a quick look at the clip, short
// enough to read at a glance. The inspector has everything; this has when it plays, what it plays,
// and whatever is not as usual (a trim, a speed, loops, a rig that does not fit, a note on the game).
// Pure, so it is unit tested; the page (webview/editor.ts) draws it.
import { clipEnd, playOf, seqOf, transitionOf, unfit, type Clip, type SceneDoc, type Track } from "./doc";
import { cuesOf, notesFor, type MadeClips } from "./cues";
import { lineNotes, lineOf, SceneTail, speakerOf } from "./line";
import { joinOf } from "./pose";
import { CategoryNames, soundOf } from "./sound";
import { aimedAt, aimsAtActor, shotOf } from "./shot";
import { weatherLabel, weatherOf } from "./weather";

export interface ClipTip {
  /** What the clip is, in a few words. */
  title: string;
  /** A label and its value, in the order shown. */
  facts: [label: string, value: string][];
  /** Sentences that want attention: unfit, a missing sound, what the game will not match. */
  warnings: string[];
}

export interface TipOptions {
  /** The clip's name is drawn whole on the clip itself, so the tooltip leaves it out. */
  labelShown?: boolean;
  /** A sequence block's link to the Desk (the page's `links`). */
  link?: string;
  /** A sound file that is not in the scene's folder. */
  soundMissing?: boolean;
  /** In a sequence's own tab the game's notes are left out, as in the inspector. */
  sequence?: boolean;
  /** The scene's made animations that have a game file at hand (the page's `made`). */
  made?: MadeClips;
}

const num = (n: number, digits = 2) => String(Number(n.toFixed(digits)));

/** A time on the timeline, as the ruler writes it: 0:02.50. */
export function clock(t: number): string {
  const m = Math.floor(t / 60);
  return `${m}:${(t - m * 60).toFixed(2).padStart(5, "0")}`;
}

const fileName = (path: string) => path.replace(/\//g, "\\").split("\\").pop() ?? path;
const Methods: Record<string, string> = { blend: "Blend", inertial: "Inertial", ai: "AI" };
const Eases: Record<string, string> = { smooth: "smooth", linear: "linear", in: "ease in", out: "ease out" };
const LinkWords: Record<string, string> = {
  missing: "The sequence is not on the Desk: the block plays the scene's copy",
  blocked: "The sequence has changed and no longer fits here: the block plays its older copy",
  newer: "The sequence has changed since this copy was taken",
};

export function clipTip(doc: SceneDoc, track: Track, clip: Clip, options: TipOptions = {}): ClipTip {
  const facts: [string, string][] = [];
  const warnings: string[] = [];
  const named = !!clip.name && !options.labelShown;
  let title = "Clip";
  const when: [string, string] = ["When", `${clock(clip.start)} to ${clock(clipEnd(clip))} (${num(clip.length)} s)`];

  const play = playOf(clip);
  const seq = seqOf(clip);
  const weather = weatherOf(clip);
  const sound = soundOf(clip);
  if (clip.kind === "transition") {
    const now = transitionOf(clip);
    title = `Transition: ${Methods[now.method] ?? now.method}, ${Eases[now.ease] ?? now.ease}`;
    facts.push(when);
    const { a, b } = joinOf(track, clip);
    const label = (c: Clip) => c.name ?? playOf(c)?.anim.name ?? seqOf(c)?.name ?? c.kind;
    if (a && b) facts.push(["Joins", `${label(a)} to ${label(b)}`]);
    else warnings.push("It joins no two clips yet");
  } else if (play) {
    title = "Animation";
    // The animation's own name is the clip's label unless the clip was given another.
    if (clip.name ? clip.name !== play.anim.name || named : !options.labelShown) facts.push(["Animation", play.anim.name]);
    if (named && clip.name !== play.anim.name) facts.unshift(["Name", clip.name!]);
    facts.push(when);
    facts.push(["From", play.anim.set ? fileName(play.anim.set) : "A made animation"]);
    const trimmed = play.in > 0.0005 || play.out < play.anim.seconds - 0.0005;
    if (trimmed) facts.push(["Plays", `${num(play.in)} to ${num(play.out)} s of ${num(play.anim.seconds)} s`]);
    // Each under its own name, as the inspector's boxes are called, so a value just set is easy to find.
    if (play.speed !== 1) facts.push(["Speed", num(play.speed)]);
    if (play.loops > 1) facts.push(["Loops", String(play.loops)]);
  } else if (seq) {
    title = "Sequence block";
    if (!options.labelShown) facts.push(["Sequence", seq.name || "No name"]);
    facts.push(when);
    const clips = seq.clips.filter((c) => c.kind !== "transition").length;
    facts.push(["Holds", `${clips} ${clips === 1 ? "clip" : "clips"}`]);
    const said = options.link ? LinkWords[options.link] : undefined;
    if (said) warnings.push(said);
  } else if (clip.kind === "weather") {
    title = "Weather";
    if (named) facts.push(["Name", clip.name!]);
    if (weather && (clip.name || !options.labelShown)) facts.push(["Weather", weatherLabel(weather.state)]);
    facts.push(when);
    if (weather) facts.push(["Blend", `${num(weather.blend)} s`]);
    else warnings.push("No weather chosen yet");
  } else if (clip.kind === "audio") {
    title = sound?.event ? "Game sound" : "Sound";
    if (named) facts.push(["Name", clip.name!]);
    if (sound?.file && (clip.name || !options.labelShown)) facts.push(["File", fileName(sound.file)]);
    if (sound?.event && (clip.name || !options.labelShown)) facts.push(["Sound", sound.event]);
    facts.push(when);
    if (sound?.file) {
      if (sound.seconds && (sound.in > 0.0005 || sound.in + clip.length < sound.seconds - 0.0005)) facts.push(["Plays", `${num(sound.in)} to ${num(sound.in + clip.length)} s of ${num(sound.seconds)} s`]);
      const how = [sound.volume !== 1 ? `volume ${num(sound.volume)}` : "", sound.fadeIn ? `fade in ${num(sound.fadeIn)} s` : "", sound.fadeOut ? `fade out ${num(sound.fadeOut)} s` : ""].filter(Boolean).join(", ");
      if (how) facts.push(["How", how]);
      if (sound.category !== "sfx") facts.push(["Follows", `${CategoryNames[sound.category]} volume`]);
      if (options.soundMissing) warnings.push("The file is not in the scene's folder: silent, and left out of the game");
    } else if (!sound) warnings.push("No sound chosen yet");
  } else if (clip.kind === "line") {
    const line = lineOf(clip);
    title = "Line";
    if (named) facts.push(["Name", clip.name!]);
    // The words in full: the lane cuts them short.
    if (line?.text) facts.push(["Says", line.text]);
    const who = speakerOf(doc, track);
    if (who) facts.push(["Speaker", who.actor?.name ?? who.name]);
    facts.push(when);
    if (!line) warnings.push("No line chosen yet");
    else if (!line.voice) warnings.push("The game has no voice file for this line");
    const soon = lineNotes(doc).find((n) => n.clip === clip.id && n.kind === "tooSoon");
    if (soon) warnings.push(`Too soon after the line before it: the game needs about ${SceneTail} s between an actor's lines`);
  } else if (clip.kind === "camera") {
    const shot = shotOf(clip);
    title = "Shot";
    if (named) facts.push(["Name", clip.name!]);
    facts.push(when);
    if (shot) {
      const who = aimedAt(doc, shot);
      facts.push(["Lens", `${num(shot.fov)}°`]);
      facts.push(["From", `${num(shot.at.x)} right, ${num(shot.at.y)} forward, ${num(shot.at.z)} up`]);
      if (aimsAtActor(shot.aim)) facts.push(["Aims at", who ? (who.actor?.name ?? who.name) : "An actor who is gone"]);
      facts.push(["Arrives", shot.glide > 0 ? `Glides in over ${num(shot.glide)} s` : "A cut"]);
    } else warnings.push("No shot yet: use Shot from View");
  } else {
    title = clip.kind === "anim" ? "Animation" : `${clip.kind.charAt(0).toUpperCase()}${clip.kind.slice(1)} clip`;
    if (named) facts.push(["Name", clip.name!]);
    facts.push(when);
    if (clip.kind === "anim") warnings.push("No animation yet");
  }

  const why = unfit(track, clip);
  if (why) warnings.push(`Unfit: ${why}`);
  if (track.lock) warnings.push("The track is locked");
  // What the game will not play as the preview shows: counted here, read in the inspector.
  if (track.kind === "actor" || track.kind === "weather" || track.kind === "audio" || track.kind === "line" || track.kind === "camera") {
    const said = notesFor(cuesOf(doc, options.made).notes, track, clip).filter((n) => n.kind !== "cut" && !(options.sequence && n.kind === "standIn"));
    if (said.length) warnings.push(`In the game: ${said.length} ${said.length === 1 ? "note" : "notes"} in the inspector`);
  }
  return { title, facts, warnings };
}
