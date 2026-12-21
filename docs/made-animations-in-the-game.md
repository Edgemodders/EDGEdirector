---
title: Made animations in the game
---

# Made animations <span class="y">in the game</span>

**Status: agreed by the owner on 2026-12-20, all five questions as recommended** (M1 to M5, at [the end](#questions-for-the-owner)). Written 2026-12-18. What is built of it is at [What is built](#what-is-built).

The owner said on 2026-12-15 what EDGEdirector is for: giving characters new animations, made with REDcode and EDGEanim, so they move in new ways for a specific scene. The game's own animations are part of it, not the appeal. Today a made animation goes on a track and plays in the 3D preview, and Play in Game leaves it out with a note. This plan closes that gap for actors who are the game's people. V is in [V as an actor](v-as-an-actor.html).

## What it ends with

You make a clip in REDcode or EDGEanim: a medic kneels and checks a pulse. In EDGEdirector it is in the Animations view under Project. You put it on the medic's track after one of the game's own clips, with a transition between them, and save. In the game, from the game app's window or with Play in Game, the medic plays the game's clip and then yours, as the preview showed. It works with VS Code closed, and for a clip from the Library with no project open.

## What it rests on

Read on 2026-12-18 in REDcode at `24237e6` and REDnode at `8b0194a`. Nothing here was run for this plan.

| Fact | Source |
|---|---|
| A made clip is its own game file: one `.anims` set for each clip, in the project at `source/archive/<mod>/anims/<name>/<name>.anims`. Its path in the game is `<mod>\anims\<name>\<name>.anims`, and the animation in it has the clip's name | REDcode's `packages/anim-core/src/game.ts` (`addedSet`, `importClip`, `madeClips`) |
| A Library item of kind `anim` holds the same file at the same path, beside the `.glb` EDGEdirector already reads | REDcode's `extensions/redcode/src/library.ts`, "a made clip as an anim item" |
| The record (`<name>.edgefab.json`) has no field for the game path. It follows from where the record sits: the record's folder under `source/raw`, with `<name>.anims` | `madeClips` in the same file |
| A written workspot plays an animation from any set that is in the running game. The person's entity does not need to carry the set, and no entity file is changed | REDnode's `packages/rednode/src/workspot.ts`; its docs/world.md, round 4 results. EDGEdirector's game app already calls `world.writeWorkspot` with a `set` and an `anim` for each clip |
| EDGEanim does exactly this: it packs the project, swaps the archive into the running game with `archives.reload`, writes a workspot whose clips name the made sets, and plays it on a spawned person | REDcode's `packs/edgeanim/src/mod.mjs` (`swapProject`, `workspotFor`, `playClip`) |
| That route passed in the game on a medic and on a woman of the crowd, all 11 steps | REDcode's docs/testing.md, AT3, 2026-11-24 |
| A clip with a still hold (Freeze, or Loop from a point) has a second animation in the same set, `<name>_loop`; the record names it as `anim.loopClip` | `editClip` in anim-core |
| A workspot applies no root motion, has no in point and no speed | REDnode's docs/world.md; the same limits as for the game's clips today |
| A made clip is on `man_base` or `woman_base` (anim-core also knows `man_big`). Clips for V are on V's own skeleton and do not play on these people | anim-core's rigs; REDnode #47 |
| EDGEdirector's game app already swaps an archive of its own in before a play, for lines: `archives.reload([path], { refresh: false })`, about 110 ms, only while none of its people is in the world | docs/lines.md, LN4 |

## The idea

A scene carries its own copy of the game files of the made clips it uses, packed as one small archive beside the scene's file. The game app swaps that archive in before it spawns the cast. It is the same shape as lines.

| | Lines (built) | Made clips (this plan) |
|---|---|---|
| Beside the scene's file | `lines/` | `clips/` |
| What is in it | A small scene for each line, packed | Each made clip's `.anims`, packed |
| Written | At each save of the scene, and by a command | The same |
| The archive | `edgedirector_lines.archive`, replaced whole | `edgedirector_clips.archive`, replaced whole |
| In the game | Swapped in before the spawn | The same |
| A list for the game app | `lines.json` | `clips.json`: each clip's id, its set's path, the animation's name, its rig, its hold |

Why a copy of its own, and not REDcode's packed project:

| Reason | |
|---|---|
| The game app works with VS Code closed | It cannot ask REDcode to pack |
| A clip from the Library has no project to pack | The Library item has the file |
| A scene on the Desk keeps playing when the project it took a clip from is closed or changed | The copy is taken at the scene's save |
| Packing a scene into a mod (D7) needs the scene's clips gathered anyway | This is that step, done early |

## What changes

| Part | Change |
|---|---|
| `src/core/made.ts` | A made animation also knows its game file (`anims`, a path on this PC), its set's path in the game (`set`) and its hold (`loopClip`). One with no game file (a record whose `.anims` was never built) says so |
| `src/cues.ts` | `cuesOf(doc, made)` takes the made clips it may use (by id). A made clip that has a game file goes into the sheet as any clip does: `{ name, set, anim }`. One that has none keeps today's note, with the reason. The note kind `made` stays for those |
| `src/clipFiles.ts` (new) | The `clips` folder beside the scene's file: the files copied to `clips/archive/<set's path>`, packed through REDbridge's `project.pack` into `clips/packed/edgedirector_clips.archive`, and `clips.json` with a key over the files' contents, so nothing is packed again when nothing changed |
| `src/extension.ts` | The clips are written at each save, after the lines; a command **Write the Scene's Clips**; Play in Game writes them first when a clip's file is newer than the copy, so a clip changed in REDcode a moment ago plays as changed |
| `director/floor.ts`, `src/play.ts` | A play's request carries `clips`: the archive's path and the list. The game app builds the cue sheet with that list |
| `director/play.mjs` | Before the spawn: swap the clips archive in, as the lines archive is. When the archive is missing or older than its list, the made clips are left out with a note and the scene plays on |
| The inspector's In the game, the tooltip | A made clip no longer says it is left out; it says so only when it has no game file |
| The stand-in | Prints the swap and each made clip it would play, for the round by script |

Nothing changes in the scene's document: a clip still names a made animation by its id. The path is looked up when the clips are written, because it changes when a clip is carried to another project and the id does not.

## Parts

| Part | What | Waits on |
|---|---|---|
| MA1 | The facts and the cue sheet: `made.ts`, `cuesOf(doc, made)`, the notes, unit tests | Nothing |
| MA2 | The scene's clips: the folder, the pack, the list, the save, the command | REDbridge (in use already) |
| MA3 | The game app: the request, the swap, the notes; the stand-in; the game app's version | Nothing new in REDnode (0.92.3, as for lines) |
| MA4 | The round by script in VS Code against the stand-in | EDGEweb's session, with a clip REDcode made |
| MA5 | The owner's test in the game, the next letter (Test L): a made clip on a medic between two game clips with a transition; the clip changed in REDcode and played again; a Library clip with VS Code closed | The owner |

A first version plays a made clip as the game's clips are played: it loops until the next clip's jump, and Loops and the out point are timed jumps. A clip's own still hold is the first thing after it (question M4).

## What is built

**MA1 to MA3: EDGEdirector 0.0.62 with the game app 0.12.0 (2026-12-20). Not run in VS Code, against the stand-in by hand, or in the game.** A review the same night found five faults before anything ran, fixed in **0.0.63 with the game app 0.12.1** (151 unit tests): a scene keeps its copy of a clip that cannot be found now (its project closed), which is what the copy is for; a pack that fails leaves the working copy as it was; two scenes in one folder each get their own folder (`<scene's file name>.clips`; a scene alone in its folder, as on the Desk, has `clips`); a note about the made animations is not lost when the scene plays on a set; a clip that is itself named "raw" is found.

| Part | Where |
|---|---|
| A made animation's game file | `gameFileOf` in `src/core/made.ts`: from the clip's glTF under `source\raw` to the `.anims` at the same path under `source\archive`, for a project's clip and a Library item's alike. `MadeAnim` has `anims` (the file, empty when there is none), `set` (its path in the game) and `loopClip` |
| The cue sheet | `cuesOf(doc, made)` in `src/cues.ts`; `MadeClips` is `{ id: { set, anim, loopClip? } }`. A made clip among them is an entry like any other; one that is not keeps a note of kind `made`, which now says its game file is not with the scene |
| The scene's clips | `src/clipFiles.ts`: `madeIds`, `madeAtHand`, `writeClips` (copies each file to `clips/archive/<its game path>`, packs `clips/packed/edgedirector_clips.archive`, writes `clips/clips.json` with a key over the files' contents), `clipsState`, `clipsFor` (what a play is given). Two clips with one game path are refused |
| In VS Code | `writeSceneClips` in `src/extension.ts`: at each save, by the command `edgedirector.writeClips` (**Write the Scene's Made Clips**), and before Play in Game. The page's notes and tooltip go by the made animations at hand (`PlayHost.made`, the `doc` message's `made`) |
| A play | The request has `clips: { archive, key }` (`src/play.ts`); the game app's own plays read it with `clipsFor` in `director/floor.ts`, which also gives the cue sheet its made clips |
| The game app | `director/play.mjs`: the clips archive is swapped in with `archives.reload([path], { refresh: false })` before the workspots are written, once for a key. When it cannot be swapped, the scene plays and a note says the made animations may not |

Tests: `test/clips.test.ts` and the last test of `test/linePlay.test.ts`. The hand test is docs/testing.md, "Made animations in the game" (11 steps, with the stand-in), and the owner's Test L (8 steps, in the game).

Not built: the still hold (M4), which comes after Test L.

## What it does not do

| Not in this plan | Why |
|---|---|
| Made clips on V | V's own skeleton, V held, first person only: [V as an actor](v-as-an-actor.html). The cue sheet's change here is what that plan needs too |
| Root motion, an in point, speed | The workspot has none, for the game's clips either |
| Packing a scene into a mod others install | D7. The `clips` folder is what D7 will gather |
| REDcode's pairs (two people in one made animation) | They are made for the game by REDcode with workspots of their own; a later plan |
| Making or editing a clip from EDGEdirector | REDcode's and EDGEanim's work. A button that opens a clip in REDcode's animation view is a small later step |

## Unverified, to settle while building

| Open | How it is settled |
|---|---|
| The same set path in two archives: the scene's `edgedirector_clips.archive` and the project's own archive, when the owner also has the project deployed or swapped in by REDcode. Which copy the game reads is not known; the two can differ when one is stale | Seen in Test L. If the project's copy wins, a stale scene copy does no harm; if the scene's wins, Play in Game's fresh write covers the case with VS Code open. If it is a real trouble, the scene's copy gets a path of its own (the file renamed under `edgedirector\clips\<id>\`), which needs the set read and written once through REDbridge |
| Two clips of one name from two projects with the same mod name have the same path and differ | Refused at the write, with both named |
| A swap of the clips archive while people from another package play one of its sets | The game app swaps only before its own spawn; another package's people are theirs. REDnode's respawn of a person whose file was swapped is as for lines |
| That a Library item made by REDcode 0.10.18 holds the `.anims` | Read in REDcode's source; checked against a real item in MA2 |

## Questions for the owner

| | Question | Recommended |
|---|---|---|
| M1 | Does a scene carry its own copy of its made clips' game files, packed beside the scene's file, as lines do? The other way is to rely on REDcode's packed project, which needs VS Code and an open project | Its own copy |
| M2 | One archive name for all scenes (`edgedirector_clips.archive`), replaced whole at each play, as the lines archive is? | Yes |
| M3 | This plan for the game's people only, and V's made clips with V as an actor? | Yes |
| M4 | A made clip's own still hold (`<name>_loop`): after the first version, should a clip that is followed by a gap hold its last pose through it? Only made clips have such a hold; the game's clips would go on as today | Yes, as the next small step after MA3 |
| M5 | Is this in the first preview release? It is about a day of building and a round by script, then Test L (about 15 minutes in the game) | Yes: without it the preview shows the tool without its main appeal |
