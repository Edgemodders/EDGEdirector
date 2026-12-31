---
title: Moving shots
---

# Moving <span class="y">shots</span>

**Status: agreed by the owner on 2026-12-30, all six questions as recommended. Keys are built the same day, EDGEdirector 0.0.90 with the game app 0.14.0 (MS2, and MS3 by way A): unit tested and seen in a headless browser; not run in VS Code, and the trial in the game (MS1) has not run** ([what is built](#what-is-built)). Keys passed by script in the editor that night (19 of 19). Along a path is built as 0.0.94 and passed by script in the editor on 2026-12-31 (16 of 16). Shot from the Clip is built as 0.0.95 (2026-12-31), not run. The six questions, MS1 to MS6, are at [the end](#questions-for-the-owner). It is the last part of [the camera's plan](d6c-camera.html) (C7), whose still shots, cuts and glides passed in the editor and in the game on 2026-12-30.

## What it ends with

A shot can move while it is held: the camera travels, turns and changes its lens between **keys** inside the clip. Three ways to make one:

| Way | For |
|---|---|
| **Keys from the view** | A push in, a pan, a crane: move the preview's view and key it, at two or more moments of the shot |
| **Along a path** | A camera that travels a path drawn in EDGEbuilder on the scene's set (asked for by the owner on 2026-12-22, "especially camera tracking") |
| **Shot from the Clip** | The camera keyed in REDcode on a made clip's own timeline, taken into the scene with the clip ([EDGEdirector #3](https://github.com/Edgemodders/EDGEdirector/issues/3)) |

In the game the camera that is on moves along the same keys, frame by frame.

Not in it: a camera that follows an actor who moves (actors play in place: root motion is not applied in the game), handheld shake, depth of field, and a shot at a pin.

## What is known

| Fact | From |
|---|---|
| A spawned camera moved with `world.move` jumps cleanly, a frame at a time | The camera spike, J3 (2026-12-28) |
| EDGEbuilder's **Fly along** moves its editor camera along a path by a `world.move` for each frame from its own code, and the owner saw it glide | EDGEbuilder's test 41 (2026-12-22; its docs/testing.md, "B3e-2") |
| REDnode has no call that plays a row of places on the game's own thread | Read in REDnode's docs/world.md on 2026-12-30 |
| A camera's lens is set by its component's `SetFOV`, and the number is the angle over the picture's height | Test M, M13 |
| REDcode's Shot step is `{ step: "shot", keys: [{ at, position, target, fov? }] }` in a made clip's record, times from the clip's start, eased with a smoothstep between keys, in the animation view's axes | REDcode's docs/design/animation-timeline.md, "PS2's Shot as built" |
| A set's path is read already: its points, its curve by EDGEbuilder's rule, its length, and a facing at a point where one was set | `src/paths.ts` (0.0.71) |

**Not known, and the first thing to measure:** how smooth a camera is when the game app moves it from its own timer, one `world.move` and at most one `SetFOV` for each frame. EDGEbuilder's camera does this from a page; the game app would do it from its Node mod. If it judders, the keys must be played on the game's thread, which is a new REDnode call.

## The shot with keys

| Thing | Plan |
|---|---|
| In the document | A shot keeps what it has (`at`, `aim`, `fov`, `glide`): that is its first key, at the clip's start. `"keys": [{ "t", "at", "aim", "fov" }]` adds later ones, `t` in seconds from the clip's start. A shot with no `keys` is a still shot, as today, so nothing built changes |
| Between keys | The place, the look and the lens each go from one key to the next, eased: `"ease": "smooth"` (a smoothstep, slow out and slow in, as REDcode's) or `"linear"`. Smooth when none is given |
| Before the first key and after the last | The camera holds the key |
| The aim | A key's aim is its own angles. A shot that aims at an actor keeps doing so at every key: only its place and lens are keyed |
| The clip made shorter or longer | Keys keep their times; one past the clip's end is not reached, and the editor says so |
| With a glide | The view glides in from the shot before while the camera is already moving along its keys |

## In the editor

| Thing | Plan |
|---|---|
| Making a key | With **Through the Camera** on and a shot's clip selected: put the playhead inside the shot, move the view, press **Key from View**. A key within a frame of the playhead is replaced. At the clip's start it changes the shot itself, as moving the view does today |
| On the lane | Each key is a small diamond on the clip. A click puts the playhead on it; a drag moves it in time; Delete takes it out |
| In the inspector | The key under the playhead has the shot's fields (place, turn, pitch, lens); the shot has **Ease** |
| In the preview | Through the Camera plays the move. With it off, the camera's way through the shot is a line with a small camera shape at each key |
| Moving the view between keys | It goes back when let go, as it does today outside the selected shot: a change is always at a key |

## Along a path

| Thing | Plan |
|---|---|
| In the document | `"along": { "path": "<the path's id in the set>", "from": 0, "to": 1, "look": "points" }` in place of keys. `from` and `to` are shares of the path's length, so a shot can travel a part of it, or travel it backwards |
| The timing | The clip's length is the time the travel takes; **Ease** applies to the whole travel |
| The look | **As the points face** (the facing EDGEbuilder kept at each point, blended between them; along the path where a point has none), **Along the path**, or **At an actor** |
| Height and lens | The path's own height. One lens for the shot |
| Which scenes | A scene on a set: paths come from the set. A path that is gone from the set leaves the shot still at its own place, and the editor says so |
| For the game | The path is sampled into keys when the cue sheet is made (every tenth of a second, straight between), so the game app has one way to move a camera |

## Shot from the Clip

| Thing | Plan |
|---|---|
| The button | On a made clip (one from REDcode with a Shot step in its record) on an actor's lane: **Shot from the Clip** makes a shot on the camera track over the clip's time, with the step's keys |
| The axes | The step's places are in the clip's own space, around its actor. They are turned once into the scene's, by the actor's mark, when the shot is made. `target` becomes each key's turn and pitch |
| After that | The shot is the scene's own: it can be changed, and does not follow later changes in REDcode. Pressing the button again makes it anew |
| When they no longer match | A clip that is trimmed, sped up or moved after the shot was made no longer lines up with it: the editor says so on the shot |

## In the game

| Thing | Plan |
|---|---|
| The cue sheet | A moving shot's entry in `sheet.shots` has `keys: [{ t, at, yaw, pitch, fov }]` and `ease`, in the scene's space, the aim worked out. A game app from before this build plays such a shot still, at its first key |
| Way A, first | The game app moves the camera that is on from its own timer: at each tick the place, look and lens for the scene's time now. Nothing new of REDnode |
| Way B, if A is not smooth | A REDnode call that plays keys on an entity on the game's own thread, with a lens for each key. The game app then hands a shot's keys over at its start |
| Pause, a seek, Loop, Stop | Pause holds the camera where it is; a seek puts it at the moment's place; Stop gives the view back as today |
| The stand-in | Prints a moving shot's first and last place and its key count, not every tick |

## The parts

| Part | What | Waits on |
|---|---|---|
| **MS1 The trial** | A moving shot between two hand-written keys, played by way A in the game: is it smooth? A small step of its own, since the answer decides whether REDnode is asked | Nothing |
| **MS2 Keys** | Keys in the document, the cue sheet and the preview (pure code, unit tested); Key from View, the diamonds, the line in the preview | Nothing |
| **MS3 In the game** | The game app plays keys, by the way MS1 chose; the stand-in | MS1; way B waits on REDnode |
| **MS4 Along a path** | The shot that travels a set's path | MS2 |
| **MS5 Shot from the Clip** | REDcode's keys into a scene | MS2; a made clip with a Shot step to try it on |
| **MS6 The owner's test** | In the game: a push in, a path travelled, a shot from a clip, against the editor. The next letter of the owner's tests | MS3 to MS5 |

## What is built

Keys from the view, on 2026-12-30, EDGEdirector 0.0.90 with the game app 0.14.0. The trial (MS1) is the first run of these in the game: the game app had to play keys for it either way, so the two were built together, and way A stays or goes by what the trial shows. Tests: [Moving shots](testing.html#moving-shots) (for a script) and the owner's [Test N](testing.html#test-n-moving-shots-in-the-game).

| Where | What |
|---|---|
| `src/shot.ts` (pure) | `shot.keys` and `shot.ease`, `keyViews`, `moveAt` (where the camera is at a moment of its shot), `eased`, `keyShot` (Key from View), `changeKey`, `removeKey`, `keyAt`; `setShot` keeps a shot's keys; `cameraAt` follows the move; `shotCues` gives each moving shot its `keys` and `ease`, and says when a key is past the clip's end |
| `webview/preview.ts` | A smaller camera shape at each later key and a line along the camera's way (`state().keys`); Through the Camera plays the move, and its line says "moving" |
| `webview/editor.ts` | **Key from View**, each key's time and lens with **Go to Key** and **Remove Key**, **Ease**, a diamond at each key on the clip; a view moved with Through the Camera on changes a moving shot only at a key |
| `director/play.mjs` | `viewAtKeys` (the editor's rule again), `follow` and `unfollow`: the camera that is on is moved from a timer, one step after another as fast as the game answers, always to the place for the scene's time now; the steps are counted (`state().moves`: how many, how far apart on average and at worst) and logged when the last key is reached. Pause, a seek and Stop stop the mover; a shot that goes on part way in starts at that moment's place |
| `director/camera.ts` | `put` (a move with no lens call) and `lens` |
| `director/standin.ts` | A step takes 15 ms there and is not printed; `moved` sums a shot up |

**0.0.91 with the game app 0.14.1 (2026-12-30), from the first round by script:** a view moved with Through the Camera on changes the selected shot only at its start or at a key. Later in the shot the view stays where it was put (`state().kept`) until the playhead or the scene changes, so that Key from View keys it there; in 0.0.90 a shot with no key yet took the move as its own place, and the first key landed on it. The mover takes one step after another with no timer between them, and a changed lens goes with the move in one wait (0.14.0 took three timer ticks a step in the stand-in). The preview's line shows the lens on its way, and Frame takes the camera shapes in.

**Along a path (MS4), 0.0.93 (2026-12-31), the game app unchanged:** `shot.along = { path, from, to, look, ease }`, `travel` (a place on a path with the way it goes and the points' facings blended), `setAlong`, `bakeAlong` in `src/shot.ts`; a point's facing as a turn and pitch (`lookOfFacing` in `src/paths.ts`, `look` on a `StagePath`'s points); the inspector's **Travels**, **From (%)**, **To (%)**, **Ease** and **Looks**; the lane's "travels Rail". One thing is not as the table above has it: **the path is worked out into keys in the editor, not when the cue sheet is made.** The keys (five a second, an even speed between them, the ease in their places) are kept in the scene's file with the shot, and worked out again after every edit and when the set arrives changed, as an edit. So the cue sheet and the game app need nothing of the set to play the travel, and a game app that plays keys plays it. A path gone from the set leaves the shot the travel it had, marked, with a note (the table said the shot would stand still). A travelling shot's place and keys are not made by hand: its place fields, Shot from View and Key from View are not shown. Unit tested and seen in a headless browser; not run in the editor, and not tried with a path EDGEbuilder itself saved.

**0.0.94 with the game app 0.14.2 (2026-12-31), from the path's first round by script:** the look "as the points face" turns evenly between the nearest points that have a facing, past any point with none. This differs from EDGEbuilder's Fly along, which takes the one neighbour's facing next to such a point and so snaps the look there; a path with a facing at every point looks the same in both. The tab that comes to the front reads its set again; a set with no paths left marks a travelling shot's path as gone; a move that the view's return ends at its last key is still summed up in the log.

**Shot from the Clip (MS5), 0.0.95 (2026-12-31), the game app unchanged at 0.14.2:** `cameraOf` and `ClipCamera` in `src/core/made.ts` read a made clip's camera from its record: REDcode's `actionCamera` (written at Apply, already in the game's axes from the clip's root at its start), else the `shot` step among its `edits`, turned as REDcode's own `actionCameraOf` turns it (the game's x, y, z is the view's x, -z, y). `shotFromClip` and `driftOf` in `src/shot.ts`: the keys are put around the actor's mark, timed by the part the clip plays (`in`, `speed`; the first time through only), with REDcode's glide in; the shot keeps `from` (the clip, its start, its part, the mark), which says when it no longer lines up. The host hands the page each made clip's camera (`PlayHost.cameras`, `cameras` in the `doc` message); the button is in the clip's inspector. The lens is taken as REDcode's number: its own game script passes it to the camera's `SetFOV` as EDGEdirector does. Unit tested and seen in a headless browser with a made-up camera; **not run in the editor, and no record REDcode itself wrote has been read.**

**0.0.96 (2026-12-31), from its first round by script:** REDcode's record was read right, and the camera stood right at every key; between keys the look was wrong by up to 30 degrees, because REDcode eases the point the camera looks at and the shot eased each key's angles. Now the shot **follows the clip's camera**: the place and the look-at point are eased as REDcode eases them and worked out into a key every tenth of a second (and one at each of the clip's own keys), with an even speed between them, a start part way into the clip included. Such a shot's keys are not made by hand: its inspector says it follows its clip's camera and has **Key It by Hand** (`ownKeys`), which keeps the keys at the clip's own keys' times, eased smoothly, and gives the shot over to the scene. `from` on the shot has `keys` (those times) and `follows`. This is a step back from "the shot can be changed as any other" in the table above, for the sake of matching REDcode's camera: it can, after one press.

So every part of this plan is built, and Test N passed in the game on 2026-12-31 (13 of 13, by EDGEweb's script).

**The trial's answer (MS1):** the game app's own loop moves the camera about 50 times a second where the game draws about 60 frames (a calm street at 62 frames a second: 193 to 213 steps in a 4 s move, 18.7 to 20.9 ms apart, the worst gap 76 to 109 ms; toxic rain at 57: 221 to 236 steps, 16.9 to 17.9 ms, the worst 55 to 97 ms). So the camera stands still on about one frame in five, and once or twice in a move for 3 to 6 frames. It works, and it is not frame-true. As the plan has it, the call is asked of REDnode: [REDnode #82](https://github.com/Edgemodders/REDnode/issues/82), keys played on an entity on the game's own thread, with pause, seek and a lens for each step. Until it is there the loop stays, and the docs say a moving shot can show small hitches in the game. Nobody has judged a move by eye from a film yet.

Not built, against the plan above: the diamonds are drawn but cannot be clicked or dragged (a key's time is a box in the inspector, with Go to Key); the inspector has a later key's time and lens, and its place and look are changed by moving the view at the key. Along a path (MS4) and Shot from the Clip (MS5) come after the trial.

## Requests

| To | What | When |
|---|---|---|
| REDnode | A call that plays timed keys (place, orientation) on a spawned entity on the game's own thread, with a way to stop it, hold it and jump to a moment, and a lens for each key on a camera component | Asked on 2026-12-31 as [REDnode #82](https://github.com/Edgemodders/REDnode/issues/82), from MS1's numbers |
| REDcode | Nothing new: the Shot step's shape stays as it is (said on EDGEdirector #3) | |
| EDGEbuilder | Nothing new: a path's points and facings are in the scene's file already. Its B3e-3 (a request to EDGEdirector for shots that follow a path) is answered by MS4 | |

## Questions for the owner

| | Question | Recommended |
|---|---|---|
| MS1 | Try way A first (the game app moves the camera itself), and ask REDnode for a call only if it is not smooth? | Yes. It costs a short trial and may need nothing from REDnode; EDGEbuilder's camera already moves this way |
| MS2 | Build in this order: keys from the view, then along a path, then Shot from the Clip? | Yes. Keys are what the other two are turned into, so they come first; a path needs only a set; a shot from a clip needs a REDcode clip with a Shot step |
| MS3 | A change to a moving shot is always made at a key (Key from View), never by dragging the view between keys? | Yes. Between keys the view is worked out, so a drag there has no one key to change |
| MS4 | Along a path, the look is one of: as the points face, along the path, at an actor? | Yes. The first is what EDGEbuilder's Fly along shows, so the shot looks as the path did when it was drawn |
| MS5 | A shot made from a clip is a copy: it does not follow later changes to the clip's camera in REDcode, and the button makes it anew? | Yes. A link would have to settle what happens to changes made in the scene; a copy is plain |
| MS6 | Moving shots stay out of the first release, with the rest of the camera? | Yes, unless you decide the camera goes in |
