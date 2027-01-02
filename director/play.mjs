// EDGEdirector's player (D5c): plays a cue sheet on people in the game. No `rednode` import in here:
// the world's calls are handed in, so the steps run in a unit test against a stand-in world.
// The cue sheet is src/cues.ts's; the steps are docs/d5-play-in-game.md, "The player (D5c)".

/** A name `world.writeWorkspot` takes: 1 to 64 of a to z, 0 to 9 and _. */
export const slug = (text, max = 40) =>
  String(text)
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, max) || "x";

/** The name the set is loaded under, so Stop can unload it. */
export const SET = "edgedirector-set";

const norm = (deg) => ((deg % 360) + 360) % 360;
/** The turn that faces along a direction: a turn of 0 faces north. */
export const turnOf = (fx, fy) => norm((Math.atan2(-fx, fy) * 180) / Math.PI);

/**
 * The scene's frame in the world: its origin `o`, the way its Forward points `f`, and that way as a turn.
 * On a set: the set's origin, Forward is north. At a place (`anchor.mode: "world"`): the place and its
 * yaw. In front of V (`v`: V's place and the way V faces): put so that V stands at the scene's
 * viewpoint and looks its way (`anchor.view`: metres right and forward of the origin, and a turn from
 * Forward). With no viewpoint: `distance` metres ahead of V, Forward as V faces, so Right and Forward
 * are as V sees them and a Turn of 180 faces V.
 */
export function frameOf(sheet, stage, v) {
  const mode = sheet.anchor?.mode;
  if (mode === "set" && Array.isArray(stage?.origin)) return { mode, o: { x: stage.origin[0], y: stage.origin[1], z: stage.origin[2] }, f: { x: 0, y: 1 }, turn: 0 };
  if (mode === "world" && Array.isArray(sheet.anchor.at)) {
    const turn = norm(Number(sheet.anchor.yaw ?? 0));
    const r = (turn * Math.PI) / 180;
    return { mode, o: { x: sheet.anchor.at[0], y: sheet.anchor.at[1], z: sheet.anchor.at[2] }, f: { x: -Math.sin(r), y: Math.cos(r) }, turn };
  }
  if (!v) throw new Error("V was not found: load a save first");
  const d = Number(sheet.anchor?.distance ?? 3);
  const view = sheet.anchor?.view;
  const num = (n, or) => (typeof n === "number" && Number.isFinite(n) ? n : or);
  const at = { x: num(view?.x, 0), y: num(view?.y, -d), yaw: num(view?.yaw, 0) };
  // V looks along the viewpoint's turn, so the scene's Forward is V's facing turned back by it.
  const turn = norm(turnOf(v.fx, v.fy) - at.yaw);
  const r = (turn * Math.PI) / 180;
  const f = at.yaw ? { x: -Math.sin(r), y: Math.cos(r) } : { x: v.fx, y: v.fy };
  return { mode: "player", o: { x: v.x - at.x * f.y - at.y * f.x, y: v.y + at.x * f.x - at.y * f.y, z: v.z }, f, turn };
}

/** Where a mark is in the world, in a frame: `z` is the height when the set gives one. */
export function placeOf(frame, at, z) {
  const x = Number(at?.x ?? 0);
  const y = Number(at?.y ?? 0);
  const { o, f } = frame;
  return { position: { x: o.x + x * f.y + y * f.x, y: o.y - x * f.x + y * f.y, z: Number(z ?? o.z) }, yaw: norm(Number(at?.yaw ?? 0) + frame.turn) };
}

/** The mark of a place in the world, in a frame: the other way round from `placeOf`. Rounded to millimetres and tenths of a degree. */
export function markAt(frame, position, yaw) {
  const dx = position.x - frame.o.x;
  const dy = position.y - frame.o.y;
  const { f } = frame;
  const r = (n, k) => Math.round(n * k) / k;
  return { x: r(dx * f.y - dy * f.x, 1000), y: r(dx * f.x + dy * f.y, 1000), yaw: r(norm(yaw - frame.turn), 10) % 360 };
}

/** Where each cast member stands in the world, and which way they face. A person of the set stands at the height the set gives them. */
export function placements(sheet, stage, v) {
  const frame = frameOf(sheet, stage, v);
  const out = {};
  for (const m of sheet.cast) {
    const from = frame.mode === "set" ? stage.scene?.objects?.find((ob) => ob.id === stage.from?.[m.track]) : undefined;
    out[m.track] = placeOf(frame, m.at, from?.transform?.position?.[2]);
  }
  return out;
}

/** The set as the game is given it: without the people the cue sheet directs, who are spawned with their workspots. */
export function sceneFor(stage, sheet) {
  const directed = new Set(sheet.cast.map((m) => stage.from?.[m.track]).filter(Boolean));
  // A path is a line for the editor and the camera, never a thing in the game: left out too, so the game is not asked for it.
  return { ...stage.scene, objects: (stage.scene?.objects ?? []).filter((ob) => !directed.has(ob.id) && ob.kind !== "path") };
}

/** What is wrong with a request, in words; undefined when it can be played. */
export function refusal(sheet) {
  if (!sheet || sheet.cues !== 1) return "This is not a cue sheet this player knows (cues: 1). Update EDGEdirector or its player.";
  if (!Array.isArray(sheet.cast) || (!sheet.cast.length && !sheet.player && !sheet.weather?.length && !sheet.sounds?.length && !sheet.shots?.length)) return "The scene has nobody to play: no actor track has a clip the game can play.";
  for (const m of sheet.cast) {
    if (!m.record || !m.rig || !m.clips?.length) return `"${m.name ?? m.track}" has no character, rig or clips.`;
  }
  if (sheet.player && (!sheet.player.track || !sheet.player.rig || !sheet.player.clips?.length || !["wa", "ma"].includes(sheet.player.body))) return "V's track has no body, rig or clips.";
  return undefined;
}

const Abandoned = Symbol("abandoned");
/** V as an actor: the game's restriction that stops V walking (a TweakDB record; it is there in game 2.51, read on 2027-01-01). */
const NoMovement = "GameplayRestriction.NoMovement";

/**
 * Plays cue sheets, one at a time.
 *   deps.world    REDnode's `world` (writeWorkspot, spawn, useWorkspot, jumpWorkspot, remove, load, unload)
 *   deps.player   async () => ({ x, y, z, fx, fy }): V's place and the way V faces, or null
 *   deps.report   (state) => void, called with every change
 *   deps.freeze   optional: async (id, on) stops time for one person, or lets it run again
 *   deps.audio    optional: REDnode's `audio` (play, event), for the scene's sounds (D6b)
 *   deps.soundFile optional: async (path) puts a sound file where REDnode may play it, and answers that path
 *   deps.archives optional: REDnode's `archives` (reload), to swap a scene's lines archive in (LN4) and its made clips (MA3)
 *   deps.scenes   optional: REDnode's `scenes` (play), to start a line's scene by its fact (LN4)
 *   deps.cameras  optional: the scene's cameras (D6c; director/camera.ts): make(name, position) gives a
 *                 camera, aim(cam, position, yaw, pitch, fov) puts it and sets its lens, on(cam, blend)
 *                 gives it the view, toV(blend) gives the view back to V, off(cam), remove(cam)
 *   deps.body     optional: async () => "wa" or "ma", the body of the V in the game (V as an actor);
 *                 without it V's track is left out. V plays through `world.useWorkspot("player", ...)`
 *   deps.teleport optional: async ({ x, y, z, yaw }) moves V, to V's mark in a scene with a place
 *   deps.vLeadMs  how long before V's first clip V is taken, since taking V costs the game about a second (900)
 *   deps.warmMs   how long the cast is given after its first play, for the T pose to pass (1500)
 *   deps.leadMs   from the last step to the scene's start (300)
 */
export class Player {
  constructor(deps) {
    this.deps = { warmMs: 1500, leadMs: 300, now: Date.now, report: () => {}, ...deps };
    /** Workspots written in this run of the package, by name: what they were written from, and their path. */
    this.written = new Map();
    /** Lines: the key of the lines archive last swapped into the game in this run of the package. */
    this.swapped = undefined;
    /** Made animations: the key of the clips archive last swapped into the game in this run of the package. */
    this.swappedClips = undefined;
    this.run = 0;
    this.ctx = null;
    this.st = { state: "idle", text: "Ready" };
  }

  state() {
    return this.st;
  }

  set(patch) {
    this.st = { ...this.st, ...patch };
    this.deps.report(this.st);
  }

  /** A swap spawned a person again under a new id. */
  respawned(before, after) {
    for (const a of this.ctx?.cast ?? []) if (a.id?.hash === before?.hash) a.id = after;
  }

  async clear(ctx) {
    if (!ctx) return;
    for (const t of ctx.timers.splice(0)) clearTimeout(t);
    const { world } = this.deps;
    // V as an actor: V is given back, whatever else fails after this. It is asked for first and
    // waited for last: in the game V's workspot takes about 2.5 s to end (Test O, REDnode #84), and
    // the cast, the cameras and the weather do not wait for it.
    const freed = this.vq(ctx, () => this.freeV(ctx, true));
    // D6b: Stop fades every sound out.
    await this.hush(ctx, 300);
    // Lines: a line that has started is let end before its speaker is removed. Removing a speaker
    // part way through a line is untried in the game, and a line with no speaker crashes it.
    await this.quiet(ctx);
    // D6c: the view goes back to V, then the scene's cameras are removed.
    await this.cam(ctx, () => this.backToV(ctx));
    for (const c of (ctx.cams ?? []).splice(0)) await Promise.resolve().then(() => this.deps.cameras.remove(c)).catch(() => false);
    for (const a of ctx.cast.splice(0)) await world.remove(a.id).catch(() => false);
    // D6a: a weather the scene holds is given back. REDnode does the same when the package is ended.
    if (ctx.held) {
      ctx.held = false;
      await world.resetWeather().catch(() => undefined);
    }
    if (ctx.loaded) {
      ctx.loaded = false;
      await world.unload(SET).catch(() => 0);
    }
    await freed;
  }

  /** V as an actor: one step with V after another, so taking V, a jump and giving V back never cross. Never throws. */
  vq(ctx, step) {
    ctx.vQ = (ctx.vQ ?? Promise.resolve()).then(step).catch(() => undefined);
    return ctx.vQ;
  }

  /**
   * V as an actor: V plays the entry. The first time, V is taken: put into V's workspot at the
   * scene tier the sheet asks (3: no walking, no weapon; the player can look round). After that it
   * is a jump, as a cast member's. True when the game took it; throws with the game's reason when V
   * could not be taken.
   */
  async takeV(ctx, run, entry) {
    const { world } = this.deps;
    if (run !== this.run || !ctx.vp) return false;
    if (ctx.vHeld) return !!(await world.jumpWorkspot("player", entry));
    // Marked before the call, so a Stop that comes meanwhile gives V back after it.
    ctx.vHeld = true;
    // The scene tier holds V only once the workspot has V, about a second after the call: in that
    // second V could still walk, and was pulled back when the clip started (Test O, O16). So V's
    // movement is also blocked with the game's own restriction, which REDnode puts on V at the call
    // and lifts however V is given back (REDnode 0.98.0; an older one passes it over). If the
    // restriction is refused, V is taken without it.
    const ask = (more) =>
      Promise.resolve()
        .then(() => world.useWorkspot("player", { workspot: ctx.vp.path, entry, tier: ctx.vp.tier ?? 3, ...more }))
        .catch((e) => ({ started: false, why: e.message }));
    let r = await ask({ restrictions: [NoMovement] });
    if (!r?.started && /restriction/i.test(String(r?.why ?? ""))) {
      await world.stopWorkspot("player").catch(() => false);
      r = await ask({});
    }
    if (!r?.started) {
      await world.stopWorkspot("player").catch(() => false);
      ctx.vHeld = false;
      throw new Error(r?.why ?? "no reason given");
    }
    if (run === this.run) this.set({ holdsV: true });
    return true;
  }

  /** V as an actor: V is given back to the player. Nothing happens when the scene does not hold V. */
  async freeV(ctx, now = false) {
    if (!ctx.vHeld) return;
    ctx.vHeld = false;
    // At Stop and at a failure V is given back at once (`now`: the game's own stop, REDnode 0.107.5,
    // #84; an older REDnode passes the option over and takes about 2.5 s). At the end of V's last
    // clip the softer exit is left to REDnode.
    await this.deps.world.stopWorkspot("player", now ? { now: true } : undefined).catch(() => false);
    if (this.st.holdsV) this.set({ holdsV: false });
  }

  /** D6c: one camera step after another, so a cut and the view's return never cross. Never throws. */
  cam(ctx, step) {
    ctx.camQ = (ctx.camQ ?? Promise.resolve()).then(step).catch(() => undefined);
    return ctx.camQ;
  }

  /**
   * D6c: the view goes to a shot. The camera that is off is put in place with its lens (set before
   * it goes on: set after, a frame showed the old lens), then switched on, with the shot's glide as
   * the game's own blend from the view before, or none for a cut. Two cameras take turns, so a
   * glide can go from the one that is on to the other. A shot that is on already is left as it is.
   */
  async shoot(ctx, run, cue, cut, into = 0) {
    const { cameras } = this.deps;
    if (run !== this.run || !ctx.cams?.length || !ctx.frame) return;
    const key = `${cue.t}|${cue.end}`;
    // On already (after a pause, or a seek inside it): a moving shot goes on moving from the moment's place.
    if (ctx.shotOn === key) return void this.follow(ctx, run, cue);
    this.unfollow(ctx);
    const next = ctx.camOn === 0 ? 1 : 0;
    // A moving shot that goes on part way in starts where its camera is at that moment.
    const v = viewAtKeys(cue, into);
    const p = placeOf(ctx.frame, { x: v.at.x, y: v.at.y, yaw: v.yaw }, ctx.frame.o.z + v.at.z);
    const tidy = (n) => Math.round(n * 1000) / 1000;
    try {
      await cameras.aim(ctx.cams[next], { x: tidy(p.position.x), y: tidy(p.position.y), z: tidy(p.position.z) }, tidy(p.yaw), tidy(v.pitch), tidy(v.fov));
      if (run !== this.run) return;
      await cameras.on(ctx.cams[next], cut ? 0 : (cue.glide ?? 0));
      ctx.camOn = next;
      ctx.shotOn = key;
      this.follow(ctx, run, cue);
    } catch (e) {
      if (run === this.run) this.set({ notes: [...(this.st.notes ?? []), `The shot at ${cue.t} s was not shown: ${e.message}`] });
    }
  }

  /**
   * Moving shots, way A: the camera that is on is moved along the shot's keys from a timer here, one
   * step after another as fast as the game answers (one move, and a lens when it has changed). The
   * place is always the one for the scene's time now, so a slow step skips ahead and never falls
   * behind. When the last key is reached the steps are counted up: how many, and how far apart.
   */
  follow(ctx, run, cue) {
    this.unfollow(ctx);
    const { cameras, now } = this.deps;
    if (!cue.keys?.length || !cameras || ctx.camOn < 0) return;
    const cam = ctx.cams[ctx.camOn];
    const lastT = cue.keys[cue.keys.length - 1].t;
    const m = { steps: 0, worst: 0, first: 0, last: 0, busy: false, lens: undefined, timer: null };
    const tidy = (n) => Math.round(n * 1000) / 1000;
    // The sum of the move, said once: when the last key is reached, or when the move is ended
    // within a tenth of a second of it (a shot whose last key is at its clip's end is ended by
    // the view's return at that same moment).
    m.close = () => (now() - this.st.startedAt) / 1000 - cue.t >= lastT - 0.1 && done();
    const done = () => {
      if (m.said) return;
      m.said = true;
      if (ctx.mover === m) ctx.mover = null;
      if (m.steps < 2 || run !== this.run) return;
      const move = { t: cue.t, steps: m.steps, avgMs: Math.round(((m.last - m.first) / (m.steps - 1)) * 10) / 10, worstMs: Math.round(m.worst) };
      this.set({ moves: [...(this.st.moves ?? []), move] });
      this.deps.log?.(`The shot at ${cue.t} s moved in ${move.steps} steps, ${move.avgMs} ms apart on average, ${move.worstMs} ms at worst`);
    };
    const step = async () => {
      if (m.busy || ctx.mover !== m) return;
      if (run !== this.run || this.st.state !== "playing") return void this.unfollow(ctx);
      const into = (now() - this.st.startedAt) / 1000 - cue.t;
      const v = viewAtKeys(cue, into);
      const p = placeOf(ctx.frame, { x: v.at.x, y: v.at.y, yaw: v.yaw }, ctx.frame.o.z + v.at.z);
      m.busy = true;
      try {
        const position = { x: tidy(p.position.x), y: tidy(p.position.y), z: tidy(p.position.z) };
        if (cameras.put) {
          // The lens, when it has changed, goes with the move, not before it: one wait for both.
          const lens = m.lens === undefined || Math.abs(m.lens - v.fov) > 0.01 ? cameras.lens(cam, tidy(v.fov)) : undefined;
          await Promise.all([cameras.put(cam, position, tidy(p.yaw), tidy(v.pitch)), lens]);
        } else await cameras.aim(cam, position, tidy(p.yaw), tidy(v.pitch), tidy(v.fov));
        m.lens = v.fov;
        const at = now();
        if (m.steps) m.worst = Math.max(m.worst, at - m.last);
        else m.first = at;
        m.last = at;
        m.steps += 1;
      } catch (e) {
        if (ctx.mover === m) {
          this.unfollow(ctx);
          if (run === this.run) this.set({ notes: [...(this.st.notes ?? []), `The shot at ${cue.t} s stopped moving: ${e.message}`] });
        }
        return;
      } finally {
        m.busy = false;
      }
      if (into >= lastT) done();
    };
    ctx.mover = m;
    // One step after another, with no wait of its own between them: the game's answer is the pace.
    // (A timer between steps cost a whole timer tick each, about 16 ms on Windows.) `deps.moveMs`
    // puts a wait between steps, for a test.
    const gap = this.deps.moveMs;
    void (async () => {
      while (ctx.mover === m) {
        await step();
        await new Promise((r) => (gap ? setTimeout(r, gap) : setImmediate(r)));
      }
    })();
  }

  /** Moving shots: the camera stops where it is. */
  unfollow(ctx) {
    const m = ctx?.mover;
    if (!m) return;
    ctx.mover = null;
    m.close?.();
  }

  /**
   * D6c: the view goes back to V. V's own camera is switched on first and the scene's cameras off
   * after it: the other way round, the view flew off and back (the camera spike, 2026-12-28).
   */
  async backToV(ctx) {
    const { cameras } = this.deps;
    this.unfollow(ctx);
    if (!cameras || ctx.camOn === undefined || ctx.camOn < 0) return;
    ctx.camOn = -1;
    ctx.shotOn = undefined;
    try {
      await cameras.toV(0);
    } catch (e) {
      if (ctx === this.ctx) this.set({ notes: [...(this.st.notes ?? []), `The view was not given back to V: ${e.message}. Close EDGEdirector's app in REDnode's Mod Manager to get it back.`] });
    }
    for (const c of ctx.cams ?? []) await Promise.resolve().then(() => cameras.off(c)).catch(() => undefined);
  }

  /** Waits until no line's scene of this play is running. Each ends by itself, or at its own time limit. */
  async quiet(ctx) {
    const running = [...(ctx?.saying?.values() ?? [])];
    if (!running.length) return;
    this.set({ text: running.length === 1 ? "Waiting for a line to end" : `Waiting for ${running.length} lines to end` });
    await Promise.allSettled(running);
  }

  /**
   * Lines: starts a line's scene by its fact, for its speaker. The scene finds the speaker by their
   * tag; REDnode refuses while the speaker is not in the world. A person is in one scene at a time:
   * a line's scene holds its speaker from a second before the words until some seconds after them.
   * So a line that comes while the same actor's line still runs waits for it, up to `LateMs`, and is
   * said that much late (a short freeze of the game makes a scene end that much later: seen in the
   * game on 2026-12-29, where a line with 0.2 s to spare was left out). Past that it is left out, and said.
   */
  async say(ctx, run, cue) {
    const { scenes } = this.deps;
    const a = ctx.cast.find((x) => x.track === cue.track);
    const add = (text) => run === this.run && this.set({ notes: [...(this.st.notes ?? []), text] });
    if (!a || !ctx.speaks || !scenes?.play) return;
    // A note names the line's own time on the timeline; its scene starts a second before it.
    const at = cue.at ?? cue.t;
    const LateMs = this.deps.lateMs ?? 1500;
    const before = ctx.saying.get(cue.track);
    if (before) {
      // Claimed at once, so a third line that comes meanwhile waits behind this one.
      const turn = (async () => {
        const free = await Promise.race([before.then(() => true), new Promise((r) => setTimeout(() => r(false), LateMs))]);
        if (free && run === this.run && this.ctx === ctx) await this.speak(ctx, run, cue, a, at, add);
        else if (!free) add(`A line of ${a.name} at ${at} s was left out: the line before it had not ended in the game.`);
      })();
      ctx.saying.set(cue.track, turn);
      await turn;
      if (ctx.saying.get(cue.track) === turn) ctx.saying.delete(cue.track);
      return;
    }
    const done = this.speak(ctx, run, cue, a, at, add);
    ctx.saying.set(cue.track, done);
    await done;
    if (ctx.saying.get(cue.track) === done) ctx.saying.delete(cue.track);
  }

  /** One line's scene, from its start to its end in the game. Never throws: what went wrong is a note. */
  async speak(ctx, run, cue, a, at, add) {
    const { scenes } = this.deps;
    try {
      // The scene's own length and a few seconds: a longer wait only keeps the speaker busy when the end is missed.
      const r = await scenes.play(cue.fact, { people: [a.id], timeoutMs: Math.round((cue.seconds + 4) * 1000) });
      if (r && r.ended === false) add(`A line of ${a.name} at ${at} s did not end in the game as expected: ${r.why ?? "no reason given"}`);
    } catch (e) {
      add(`A line of ${a.name} at ${at} s was not said: ${e.message}`);
    }
  }

  /** Stops the play and removes the cast and the set. */
  async stop(quiet = false) {
    this.run += 1;
    const ctx = this.ctx;
    this.ctx = null;
    const was = this.st.state;
    await this.clear(ctx);
    if (!quiet && was !== "idle") this.set({ state: "stopped", text: "Stopped: the cast is removed" });
    return this.st;
  }

  /** The cast in the game now: who, and where each stands. */
  cast() {
    return (this.ctx?.cast ?? []).map((a) => ({ track: a.track, name: a.name, id: a.id, position: a.position, yaw: a.yaw }));
  }

  /** Sets the timers for the cues after `from` (seconds into the scene), all from one start time, and says Playing. */
  begin(ctx, run, from, jumped = false, lead = this.deps.leadMs) {
    const { world, now } = this.deps;
    const sheet = ctx.sheet;
    for (const t of ctx.timers.splice(0)) clearTimeout(t);
    // Moving shots: a camera on the move stops until the shots below are set again from this moment.
    this.unfollow(ctx);
    const t0 = now() + lead;
    // Each actor's lane, in time: a clip starts (a jump), or a clip ends with none after it (a hold).
    // Held, time stops for that person alone, a moment before the clip's end, so the clip does not
    // start again: they keep its last pose through a gap and after their last clip. Before their
    // first clip they wait in its first pose.
    const Before = 0.05;
    for (const a of ctx.cast) {
      const jumps = sheet.timeline.filter((c) => c.track === a.track);
      const holds = (sheet.ends ?? []).filter((e) => e.track === a.track).map((e) => ({ t: Math.max(0, e.t - Before), hold: true }));
      const events = [...jumps, ...holds].sort((x, y) => x.t - y.t || (x.hold ? 1 : -1));
      // Where the actor stands at this moment: in a clip, held after one, or waiting for their first.
      const before = events.filter((e) => (e.hold ? e.t <= from : e.t < from || (jumped && e.t === from)));
      const now0 = before[before.length - 1];
      const waiting = !now0 && jumps.length > 0 && jumps[0].t > from;
      if (waiting) {
        // From the warm-up they are somewhere inside the first clip: back to its start, and held there.
        // After a seek or a pause they are at its start already: no second jump.
        void (async () => {
          if (!jumped) {
            await this.still(ctx, a, false);
            await world.jumpWorkspot(a.id, jumps[0].jump).catch(() => false);
          }
          if (run === this.run) await this.still(ctx, a, true);
        })();
      } else void this.still(ctx, a, !!now0?.hold);
      for (const e of holds) {
        if (e.t <= from) continue;
        ctx.timers.push(setTimeout(() => run === this.run && void this.still(ctx, a, true), Math.max(0, t0 + (e.t - from) * 1000 - now())));
      }
    }
    // V as an actor: V is held from V's first clip to the end of V's last, and free before and
    // after. At this moment V is put where the scene stands: inside, V is taken into the clip of the
    // moment (or jumps to it, when held already); outside, V is given back. After a pause V is left
    // in the clip V plays.
    const vp = ctx.vp;
    const resumed = !!ctx.resumed;
    ctx.resumed = false;
    if (vp) {
      const jumps = sheet.timeline.filter((c) => c.track === vp.track);
      const ends = (sheet.ends ?? []).filter((e) => e.track === vp.track).map((e) => e.t);
      const end = ends.length ? Math.max(...ends) : sheet.length;
      const passed = (c) => c.t < from || (jumped && c.t === from);
      const failed = (e) => {
        if (run === this.run && !ctx.saidV) {
          ctx.saidV = true;
          this.set({ notes: [...(this.st.notes ?? []), `V did not start playing: ${e.message}`] });
        }
        return false;
      };
      if (jumps.some(passed) && from < end) {
        // (No lead here: the moment is inside V's clips already.)
        if (!(resumed && ctx.vHeld)) void this.vq(ctx, () => this.takeV(ctx, run, entryAt(sheet, vp, from)).catch(failed));
      } else void this.vq(ctx, () => this.freeV(ctx));
      // Taking V costs the game about a second before V's clip moves (Test O: 0.8 to 1 s), where a
      // jump lands at once. So the jump that takes V is sent that much early (`deps.vLeadMs`), as far
      // as the time before it allows: V's first clip then starts on its time, and V is held from
      // about a second before it.
      const inside = jumps.some(passed) && from < end;
      const takes = inside ? undefined : jumps.find((c) => !passed(c));
      for (const cue of jumps) {
        if (passed(cue)) continue;
        const due = t0 + (cue.t - from) * 1000 - (cue === takes ? (this.deps.vLeadMs ?? 900) : 0);
        ctx.timers.push(
          setTimeout(
            () =>
              void this.vq(ctx, async () => {
                const late = Math.round(now() - due);
                let error;
                const ok = await this.takeV(ctx, run, cue.jump).catch((e) => {
                  error = e.message;
                  return failed(e);
                });
                if (run !== this.run) return;
                this.set({ late: [...this.st.late, { t: cue.t, track: cue.track, jump: cue.jump, ms: late, ok, ...(error ? { error } : {}) }] });
              }),
            Math.max(0, due - now()),
          ),
        );
      }
      // A looping scene that V plays from its start to its end starts again at once: V is not given back between.
      const loops = ctx.loop && end >= sheet.length - 0.001 && jumps[0]?.t <= 0.001;
      if (end > from && !loops) ctx.timers.push(setTimeout(() => run === this.run && void this.vq(ctx, () => this.freeV(ctx)), Math.max(0, t0 + (end - from) * 1000 - now())));
    }
    for (const cue of sheet.timeline) {
      // V's jumps are set above.
      if (cue.track === sheet.player?.track) continue;
      // A cue at the moment itself restarts its clip after the warm-up; after a seek the actor has just jumped to it.
      if (cue.t < from || (jumped && cue.t === from)) continue;
      const due = t0 + (cue.t - from) * 1000;
      ctx.timers.push(
        setTimeout(async () => {
          const late = Math.round(now() - due);
          const a = ctx.cast.find((x) => x.track === cue.track);
          let ok = false;
          let error;
          try {
            // Time runs again for an actor who was held, then they take the jump.
            if (a) await this.still(ctx, a, false);
            ok = !!a && (await world.jumpWorkspot(a.id, cue.jump));
          } catch (e) {
            error = e.message;
          }
          if (run !== this.run) return;
          this.set({ late: [...this.st.late, { t: cue.t, track: cue.track, jump: cue.jump, ms: late, ok, ...(error ? { error } : {}) }] });
        }, Math.max(0, due - now())),
      );
    }
    // D6a: the weather. The state the scene holds at this moment is set now; the later cues run on timers.
    const weather = sheet.weather ?? [];
    const hold = async (cue) => {
      try {
        if (cue.reset) {
          if (ctx.held) await world.resetWeather();
          ctx.held = false;
        } else {
          ctx.held = true;
          const r = await world.setWeather(cue.state, { blend: cue.blend });
          if (r && r.applied === false) throw new Error("the game did not take it");
        }
      } catch (e) {
        if (run === this.run) this.set({ notes: [...(this.st.notes ?? []), `The weather ${cue.reset ? "was not given back" : `"${cue.state}" was not set`}: ${e.message}`] });
      }
    };
    const inForce = weatherAt(weather, from);
    if (inForce) void hold(inForce);
    else if (ctx.held) void hold({ reset: true });
    for (const cue of weather) {
      if (cue.t <= from) continue;
      ctx.timers.push(setTimeout(() => void hold(cue), Math.max(0, t0 + (cue.t - from) * 1000 - now())));
    }
    // D6b: the sounds. What was heard before this moment's start is stopped; a sound the moment is
    // inside starts part way in, with the scene; the later ones start on timers.
    void this.hush(ctx, 50);
    const token = ctx.soundRun;
    for (const cue of sheet.sounds ?? []) {
      if (cue.end <= from) continue;
      const offset = Math.max(0, from - cue.t);
      const due = t0 + Math.max(0, cue.t - from) * 1000;
      ctx.timers.push(setTimeout(() => void this.sound(ctx, run, token, cue, offset), Math.max(0, due - now())));
    }
    // D6c: the shots. The one this moment is inside goes on as a cut (it stays when it is on
    // already, as after a pause); with none the view is V's. Each later shot goes on at its start,
    // with its glide, and where a shot ends with none starting there the view goes back to V.
    const shots = ctx.cams?.length ? (sheet.shots ?? []) : [];
    if (shots.length) {
      const passed = (s) => s.t < from || (jumped && s.t === from);
      const onNow = shots.find((s) => passed(s) && from < s.end);
      void this.cam(ctx, () => (onNow ? this.shoot(ctx, run, onNow, true, from - onNow.t) : this.backToV(ctx)));
      for (const s of shots) {
        if (!passed(s)) ctx.timers.push(setTimeout(() => void this.cam(ctx, () => this.shoot(ctx, run, s, false)), Math.max(0, t0 + (s.t - from) * 1000 - now())));
        const joins = shots.some((n) => n !== s && Math.abs(n.t - s.end) < 0.001);
        // A looping scene whose last shot runs to its end starts again at once: no look through V's eyes between.
        const loops = ctx.loop && s.end >= sheet.length - 0.001;
        if (!joins && !loops && s.end > from) ctx.timers.push(setTimeout(() => run === this.run && void this.cam(ctx, () => this.backToV(ctx)), Math.max(0, t0 + (s.end - from) * 1000 - now())));
      }
    }
    // Lines: each line's scene is started at its time. A line whose start has passed is not said
    // part way in: a seek into a line, or a play from the middle of one, leaves it out.
    if (ctx.speaks)
      for (const cue of sheet.lines ?? []) {
        if (cue.t < from) continue;
        ctx.timers.push(setTimeout(() => run === this.run && void this.say(ctx, run, cue), Math.max(0, t0 + (cue.t - from) * 1000 - now())));
      }
    // The end: the cast holds its last clips, looping, until Stop. A looping play starts again.
    const nobody = !sheet.cast.length;
    ctx.timers.push(
      // (V is given back at the end of V's last clip, which is the scene's end at the latest.)
      setTimeout(() => {
        if (run !== this.run) return;
        if (ctx.loop) void this.seek(0);
        else this.set({ state: "ended", text: nobody ? "The scene has ended" : this.deps.freeze ? "The scene has ended: the cast holds its last pose until Stop" : "The scene has ended: the cast holds its last clips until Stop" });
      }, Math.max(0, t0 + (sheet.length - from) * 1000 - now())),
    );
    // startedAt is when the scene's time 0 was, or would have been: the time now is always now - startedAt.
    this.set({ state: "playing", text: "Playing", startedAt: t0 - from * 1000, pausedAt: undefined, loop: ctx.loop, late: [] });
  }

  /** Stops every sound the scene has started, fading out over `fadeMs`. A sound still being started is stopped when it arrives. */
  async hush(ctx, fadeMs = 0) {
    ctx.soundRun = (ctx.soundRun ?? 0) + 1;
    const playing = (ctx.sounds ?? []).splice(0);
    await Promise.all(playing.map((s) => Promise.resolve().then(() => s.stop(fadeMs)).catch(() => undefined)));
  }

  /**
   * Plays one sound cue, `offset` seconds into its clip, and stops it at the clip's end. A file
   * plays through REDnode's own engine, flat; a game sound is posted on V. One that cannot be
   * played is said in the play's notes, and the play goes on.
   */
  async sound(ctx, run, token, cue, offset) {
    const { audio } = this.deps;
    const stale = () => run !== this.run || token !== ctx.soundRun;
    if (stale()) return;
    const lasts = cue.end - cue.t - offset;
    const what = cue.file ?? cue.event;
    try {
      if (!audio) throw new Error("this EDGEdirector has no sound");
      let handle;
      let fade = 0;
      if (cue.file) {
        const file = ctx.files?.[cue.file];
        // A file that did not come with the scene was said when the play began.
        if (!file) return;
        fade = Math.min(cue.fadeOut ?? 0, lasts);
        const tidy = (n) => Math.round(n * 1e4) / 1e4;
        const start = tidy((cue.in ?? 0) + offset);
        const s = await audio.play(file, {
          start,
          end: tidy((cue.in ?? 0) + (cue.end - cue.t)),
          volume: cue.volume ?? 1,
          // A sound started part way in has had some or all of its fade in.
          fadeIn: Math.round(Math.max(0, (cue.fadeIn ?? 0) - offset) * 1000),
          category: cue.category ?? "sfx",
        });
        handle = { stop: (ms) => s.stop({ fadeOut: ms }) };
      } else {
        const e = await audio.event(cue.event);
        handle = { stop: () => e.stop() };
      }
      if (stale()) return void Promise.resolve().then(() => handle.stop(0)).catch(() => undefined);
      (ctx.sounds ??= []).push(handle);
      ctx.timers.push(
        setTimeout(() => {
          const i = ctx.sounds.indexOf(handle);
          if (i < 0) return;
          ctx.sounds.splice(i, 1);
          void Promise.resolve().then(() => handle.stop(Math.round(fade * 1000))).catch(() => undefined);
        }, Math.max(0, (lasts - fade) * 1000)),
      );
    } catch (e) {
      if (!stale()) this.set({ notes: [...(this.st.notes ?? []), `The sound "${what}" was not played: ${e.message}`] });
    }
  }

  /** Stops time for one actor, or lets it run again: they hold the pose they are in. Nothing happens without `deps.freeze`. */
  async still(ctx, a, on) {
    if (!this.deps.freeze || !!a.still === !!on) return;
    a.still = !!on;
    await this.deps.freeze(a.id, !!on).catch((e) => {
      if (ctx === this.ctx && !ctx.saidFreeze) {
        ctx.saidFreeze = true;
        this.set({ notes: [...(this.st.notes ?? []), `An actor could not be held still: ${e.message}`] });
      }
    });
  }

  /** Pauses the scene that plays: the cues wait and everybody holds their pose. False when nothing plays. */
  async pause() {
    const ctx = this.ctx;
    if (!ctx?.sheet || this.st.state !== "playing") return false;
    const at = Math.min(Math.max(0, (this.deps.now() - this.st.startedAt) / 1000), ctx.sheet.length);
    for (const t of ctx.timers.splice(0)) clearTimeout(t);
    // Moving shots: the camera holds where it is.
    this.unfollow(ctx);
    // D6b: the sounds stop; Resume starts each again from where the scene stands.
    void this.hush(ctx, 100);
    // Everybody at the same moment, not one after another.
    await Promise.all(ctx.cast.map((a) => this.still(ctx, a, true)));
    if (ctx !== this.ctx) return false;
    this.set({ state: "paused", text: "Paused", pausedAt: at });
    return true;
  }

  /** Goes on from where the scene was paused. False when it is not paused. */
  resume() {
    const ctx = this.ctx;
    if (!ctx?.sheet || this.st.state !== "paused") return false;
    // No lead: the scene's time goes on from exactly where it stood, so the playhead does not step back.
    ctx.resumed = true;
    this.begin(ctx, this.run, this.st.pausedAt ?? 0, true, 0);
    return true;
  }

  /**
   * Goes to a moment of the scene that is in the game, with the cast it has: each actor jumps to the
   * clip of that moment, and the cues run on from there. False when no scene is in the game.
   */
  async seek(from, loop) {
    const ctx = this.ctx;
    const run = this.run;
    if (!ctx?.sheet || !["playing", "ended", "paused"].includes(this.st.state)) return false;
    const { world } = this.deps;
    const t = Math.min(Math.max(0, Number(from) || 0), ctx.sheet.length);
    if (loop !== undefined) ctx.loop = !!loop;
    for (const t of ctx.timers.splice(0)) clearTimeout(t);
    this.unfollow(ctx);
    // Time runs again for everybody first: a person held still may not take a jump.
    for (const a of ctx.cast) await this.still(ctx, a, false);
    for (const m of ctx.sheet.cast) {
      const a = ctx.cast.find((x) => x.track === m.track);
      if (a) await world.jumpWorkspot(a.id, entryAt(ctx.sheet, m, t)).catch(() => false);
    }
    if (run !== this.run || ctx !== this.ctx) return false;
    this.begin(ctx, run, t, true);
    return true;
  }

  /** The frame of the scene that is in the game: where its origin is and the way its Forward points. Undefined with none. */
  frame() {
    return this.ctx?.frame;
  }

  /** The scene in the game was given another place: later marks are measured in this frame. */
  reframe(frame) {
    if (this.ctx) this.ctx.frame = frame;
  }

  /**
   * Puts an actor who is in the game somewhere else, as they play. False when they are not there.
   * (Unverified in the game: `world.move` on a person who is in a workspot.)
   */
  async place(track, position, yaw) {
    const a = this.ctx?.cast.find((x) => x.track === track);
    if (!a) return false;
    const ok = await this.deps.world.move(a.id, position, undefined, yaw);
    a.position = position;
    a.yaw = yaw;
    return !!ok;
  }

  /** Whether the play starts again at its end. */
  setLoop(on) {
    if (this.ctx) this.ctx.loop = !!on;
    if (this.st.state === "playing") this.set({ loop: !!on });
    else if (this.st.state === "ended" && on) void this.seek(0);
  }

  /** Plays `request.sheet` from its start, or from `request.from` seconds in. Answers when the scene has started, or failed. */
  async play(request) {
    await this.stop(true);
    const run = ++this.run;
    const ctx = { cast: [], timers: [], loaded: false, saying: new Map(), speaks: false };
    this.ctx = ctx;
    const from = Math.max(0, Number(request?.from) || 0);
    const { world, now } = this.deps;
    const { sheet, stage } = request ?? {};
    /** Waits for a step, and gives up when a Stop or a new play came meanwhile. */
    const step = async (p) => {
      const r = await p;
      if (run !== this.run) throw Abandoned;
      return r;
    };
    // `loop` from the first state on, so the window's Loop does not read off while the scene starts.
    this.st = { id: request?.id, state: "writing", text: "", scene: sheet?.scene, length: sheet?.length, loop: !!request?.loop, late: [], notes: [] };
    try {
      const why = refusal(sheet);
      if (why) throw new Error(why);

      // Made animations (MA3): the scene's own archive of made clips is swapped into the game before
      // any workspot names them and before anybody is spawned, replacing the one of the same name,
      // unless the game has it already. The sheet names each clip's path in it. When the swap cannot
      // be made the scene still plays, and it is said that those clips may not.
      if (request.clips?.archive && this.swappedClips !== request.clips.key) {
        const { archives } = this.deps;
        const out = (why) => this.set({ notes: [...(this.st.notes ?? []), why] });
        if (!archives?.reload) out("The made animations may not play: swapping them into the game needs REDnode 0.92.3 or later.");
        else {
          try {
            this.set({ text: "Swapping the made animations in" });
            const r = await step(archives.reload([request.clips.archive], { refresh: false }));
            const failed = r?.failed?.[0];
            if (failed) throw new Error(failed.why ?? "REDnode gave no reason");
            this.swappedClips = request.clips.key;
          } catch (e) {
            if (e === Abandoned) throw e;
            out(`The made animations may not play: their archive was not swapped into the game: ${e.message}`);
          }
        }
      }

      // V as an actor: V's clips are made for one of V's two bodies, each with its own skeleton. With
      // the other V in the game, or no way to tell, V's track is left out and the rest plays.
      let vp = sheet.player;
      if (vp) {
        let why;
        if (!this.deps.body || !world.useWorkspot) why = "V's track is left out: this EDGEdirector cannot direct V.";
        else {
          const body = await step(Promise.resolve().then(() => this.deps.body()).catch(() => undefined));
          const named = (b) => (b === "wa" ? "feminine" : "masculine");
          if (body !== "wa" && body !== "ma") why = "V's track is left out: V was not found. Load a save first.";
          else if (body !== vp.body) why = `V's track is left out: its clips are made for V's ${named(vp.body)} body, and the V in the game has the ${named(body)} one.`;
        }
        if (why) {
          vp = undefined;
          if (!sheet.cast.length && !sheet.weather?.length && !sheet.sounds?.length && !sheet.shots?.length) throw new Error(why);
          this.set({ notes: [...(this.st.notes ?? []), why] });
        }
      }

      // 1. Write: one workspot for each actor, V among them. One whose clips have not changed is not written again.
      const members = [...sheet.cast, ...(vp ? [vp] : [])];
      const todo = members.filter((m) => this.written.get(nameOf(sheet, m))?.from !== fromOf(m));
      if (members.length) this.set({ text: todo.length ? `Writing ${todo.length} workspot${todo.length === 1 ? "" : "s"}` : "The workspots are as they were" });
      for (const m of todo) {
        const name = nameOf(sheet, m);
        // The game takes the new files in one swap, with the last one written.
        const w = await step(world.writeWorkspot(name, { rig: m.rig, clips: m.clips.map((c) => ({ set: c.set, anim: c.anim, name: c.name, loop: true })), swap: m === todo[todo.length - 1] }));
        this.written.set(name, { from: fromOf(m), path: w.path });
      }
      if (vp) ctx.vp = { ...vp, path: this.written.get(nameOf(sheet, vp)).path };

      // Lines: the scene's own lines archive is swapped into the game, replacing the one of the same
      // name, unless the game has it already. No line's scene runs now: the play before was stopped,
      // and a stop waits for its lines to end. When anything is missing the lines are left out, and
      // said; the rest of the scene plays.
      if (sheet.lines?.length) {
        const lines = request.lines;
        const { archives, scenes } = this.deps;
        const out = (why) => this.set({ notes: [...(this.st.notes ?? []), why] });
        if (!scenes?.play || !archives?.reload) out("The lines are left out: they need REDnode 0.92.3 or later.");
        else if (!lines) out("The lines are left out: their game scenes did not come with the scene. Save the scene in VS Code, with EDGEquest installed.");
        else if (lines.why) out(lines.why);
        else {
          try {
            if (this.swapped !== lines.key) {
              this.set({ text: "Swapping the lines in" });
              const r = await step(archives.reload([lines.archive], { refresh: false }));
              const failed = r?.failed?.[0];
              if (failed) throw new Error(failed.why ?? "REDnode gave no reason");
              this.swapped = lines.key;
            }
            ctx.speaks = true;
            out("This scene speaks lines. Do not save the game while a line is being said: a save made then may leave the lines silent until the game is started again.");
          } catch (e) {
            if (e === Abandoned) throw e;
            out(`The lines are left out: their archive was not swapped into the game: ${e.message}`);
          }
        }
      }

      // 2. Place.
      const onSet = sheet.anchor?.mode === "set";
      if (onSet && !Array.isArray(stage?.origin)) throw new Error("The scene plays on a set, and the set did not come with it.");
      // A scene with nobody in it and no shot (weather or sound alone) needs no place.
      const placed = sheet.cast.length > 0 || (sheet.shots?.length ?? 0) > 0 || !!vp?.at;
      const v = onSet || sheet.anchor?.mode === "world" || !placed ? null : await step(this.deps.player());
      ctx.frame = placed ? frameOf(sheet, stage, v) : undefined;
      ctx.v = v;
      const places = sheet.cast.length ? placements(sheet, stage, v) : {};
      if (onSet && stage.scene) {
        this.set({ state: "loading", text: `Loading the set "${stage.scene.name ?? "set"}"` });
        ctx.loaded = true;
        const r = await step(world.load(sceneFor(stage, sheet), { name: SET }));
        // Added to the notes there are already (the lines', the made animations'), not in their place.
        this.set({ notes: [...(this.st.notes ?? []), ...(r?.skipped ?? []).map((s) => `The set's "${s.object}" is not in the game: ${s.why}`), ...(r?.notes ?? [])] });
      }

      // 3. Spawn, and start everyone once so the first play's T pose is over before the scene starts.
      if (sheet.cast.length) this.set({ state: "spawning", text: `Spawning ${sheet.cast.length} ${sheet.cast.length === 1 ? "person" : "people"}` });
      for (const m of sheet.cast) {
        const { id } = await world.spawn({ record: m.record, ...(m.appearance ? { appearance: m.appearance } : {}), ...places[m.track], workspot: this.written.get(nameOf(sheet, m)).path, ...(ctx.speaks && m.tag ? { tags: [m.tag] } : {}) }).catch((e) => {
          throw new Error(`${m.name} could not be spawned: ${e.message}`);
        });
        // Kept before the check, so a Stop during the spawn still removes the person.
        ctx.cast.push({ track: m.track, name: m.name, id, ...places[m.track] });
        if (run !== this.run) throw Abandoned;
      }
      for (const m of sheet.cast) {
        const a = ctx.cast.find((x) => x.track === m.track);
        const r = await step(world.useWorkspot(a.id, { entry: entryAt(sheet, m, from) }));
        if (r?.id) a.id = r.id;
        if (!r?.started) throw new Error(`${m.name} did not start playing: ${r?.why ?? "no reason given"}`);
      }
      // D6c: two cameras for the scene's shots, made at the scene's origin and off until a shot.
      if (sheet.shots?.length) {
        const { cameras } = this.deps;
        if (!cameras) this.set({ notes: [...(this.st.notes ?? []), "The shots are left out: this EDGEdirector has no camera."] });
        else {
          ctx.cams = [];
          ctx.camOn = -1;
          try {
            for (const n of [1, 2]) {
              // Kept before the check, so a Stop meanwhile still removes it.
              ctx.cams.push(await cameras.make(`edgedirector_camera_${n}`, { x: ctx.frame.o.x, y: ctx.frame.o.y, z: ctx.frame.o.z + 1.6 }));
              if (run !== this.run) throw Abandoned;
            }
          } catch (e) {
            if (e === Abandoned) throw e;
            for (const c of ctx.cams.splice(0)) await Promise.resolve().then(() => cameras.remove(c)).catch(() => false);
            this.set({ notes: [...(this.st.notes ?? []), `The shots are left out: a camera could not be made: ${e.message}`] });
          }
        }
      }
      // V as an actor: in a scene with a place of its own V is moved to V's mark, once the set and
      // the cast are there. In a scene in front of V there is no mark: V is at the viewpoint already.
      if (vp?.at) {
        const to = placeOf(ctx.frame, vp.at);
        try {
          if (!this.deps.teleport) throw new Error("this EDGEdirector cannot move V");
          await step(this.deps.teleport({ ...to.position, yaw: to.yaw }));
        } catch (e) {
          if (e === Abandoned) throw e;
          this.set({ notes: [...(this.st.notes ?? []), `V was not moved to V's mark, and plays where V stands: ${e.message}`] });
        }
      }
      if (sheet.cast.length) {
        this.set({ state: "warming", text: "Starting the cast" });
        await step(new Promise((done) => setTimeout(done, this.deps.warmMs)));
      }

      // D6b: each sound file is put where REDnode may play it. One that is missing is said, and the rest play.
      ctx.files = {};
      const files = [...new Set((sheet.sounds ?? []).map((s) => s.file).filter(Boolean))];
      const lost = [];
      for (const f of files) {
        try {
          const from = request.sounds?.[f];
          if (!from) throw new Error("it is not in the scene's folder");
          if (!this.deps.soundFile) throw new Error("this EDGEdirector has no sound");
          ctx.files[f] = await this.deps.soundFile(from);
        } catch (e) {
          lost.push(`The sound file "${f}" is left out: ${e.message}`);
        }
        if (run !== this.run) throw Abandoned;
      }
      if (lost.length) this.set({ notes: [...(this.st.notes ?? []), ...lost] });

      // 4. Play: one timer for each cue, all from one start time.
      ctx.sheet = sheet;
      ctx.loop = !!request.loop;
      this.begin(ctx, run, from);
    } catch (e) {
      // A Stop or a new play took over: remove what this play still spawned after it.
      await this.clear(ctx);
      if (e !== Abandoned && run === this.run) {
        this.ctx = null;
        this.set({ state: "failed", text: e.message, error: e.message });
      }
    }
    return this.st;
  }
}

/**
 * Moving shots: where a shot's camera is `into` seconds into it, in the scene's own space: at a
 * key, eased between two (a smoothstep unless the shot says `linear`), or held at the first or the
 * last. The shot itself is the key at 0. The same rule as the editor's (src/shot.ts, moveAt).
 */
export function viewAtKeys(cue, into) {
  const keys = [{ t: 0, at: cue.at, yaw: cue.yaw, pitch: cue.pitch, fov: cue.fov }, ...(cue.keys ?? [])];
  if (keys.length === 1 || !(into > 0)) return keys[0];
  const last = keys[keys.length - 1];
  if (into >= last.t) return last;
  const i = keys.findIndex((k) => k.t > into);
  const a = keys[i - 1];
  const b = keys[i];
  let k = (into - a.t) / (b.t - a.t);
  if (cue.ease !== "linear") k = k * k * (3 - 2 * k);
  const l = (x, y) => x + (y - x) * k;
  const turn = ((b.yaw - a.yaw + 540) % 360) - 180;
  return { at: { x: l(a.at.x, b.at.x), y: l(a.at.y, b.at.y), z: l(a.at.z, b.at.z) }, yaw: norm(a.yaw + turn * k), pitch: l(a.pitch, b.pitch), fov: l(a.fov, b.fov) };
}

/** The weather a scene holds at a moment: the last cue at or before it, when that one sets a state. */
export function weatherAt(cues, from) {
  let now;
  for (const cue of cues ?? []) if (cue.t <= from) now = cue;
  return now && !now.reset ? now : undefined;
}

/** The clip an actor plays at a moment: the last jump at or before it, or their first clip. */
export function entryAt(sheet, m, from) {
  let entry = m.clips[0].name;
  for (const cue of sheet.timeline) if (cue.track === m.track && cue.t <= from) entry = cue.jump;
  return entry;
}

const nameOf = (sheet, m) => `${slug(sheet.scene)}_${slug(m.track, 20)}`;
const fromOf = (m) => JSON.stringify([m.rig, m.clips]);
