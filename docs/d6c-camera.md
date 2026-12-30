---
title: D6c Camera
---

# D6c <span class="y">Camera</span>

**Status: a plan for the owner's review, written on 2026-12-30. Not agreed, nothing built.** Five questions, CA1 to CA5, are at [the end](#questions-for-the-owner). It details the camera part of [D6's plan](d6-audio-camera-weather.html), whose three camera questions (C1 to C3) the owner agreed on 2026-11-18, from what [the camera spike](testing.html#test-j-the-camera-spike) found in the game on 2026-12-28.

## What it ends with

A scene has a camera track. Each clip on it is a **shot**: where the camera stands, where it looks, and its lens. In the editor a shot is made from the preview's own view, and **Through the Camera** shows the scene as the shots cut. In the game the view cuts to each shot at its time and comes back to V where no shot is, and a shot may glide in from the one before. V can still walk and look (agreed as C2).

Not in it: a camera that moves along keys or a path while a shot is held (the last part below, which needs a REDnode call), holding V still, and a V with a head.

## What the spike settled

Run by script by the EDGEweb session in the owner's game (game 2.51, REDnode 0.105.1); nobody judged a glide by eye.

| Found | So |
|---|---|
| A cut to a spawned camera, a move of it, and a cut between two cameras each land within about 0.1 s | Cuts work with what REDnode has today: a bare entity with a `gameCameraComponent`, `world.move`, and the component's own `Activate`. No new REDnode call is needed for shots and cuts |
| The lens jumps to its value; set after the camera goes on, one frame showed the old lens | The lens is set before the camera goes on |
| `Activate` with a blend time glides the view from the camera that is on to the new one | A glide between two shots needs two camera entities, and no tick on the game's thread |
| Giving the view back to V after switching the scene's cameras off first made the view fly off and back. V's own `Activate` alone glides straight | The view goes back by V's own camera; the scene's cameras are switched off after it, not before |
| V in a shot has no head | See [V in a shot](#v-in-a-shot) |
| The scene tier (3, 4, 5) holds V in no way | V stays free, as agreed. Holding V is its own item, with V as an actor |
| A package ended with its camera on: V's view comes back by itself | Nothing to ask of REDnode for that |
| Subtitles stay under a shot. The rest of the HUD was not on screen | Lines' subtitles show under a shot. Whether the HUD shows is still to see, in this part's own test |

Not known, and measured in this part's test: whether the game's field of view number is the horizontal or the vertical angle, so that a shot frames the same in the preview and the game.

## The shot

| Thing | Plan |
|---|---|
| The track | One camera track for a scene, as there is one weather track. **Add Track**, Camera |
| The clip | `"shot": { "at": { "x", "y", "z" }, "aim": { "yaw", "pitch" } or { "track": "<id>", "height": 1.6 }, "fov": 50, "glide": 0 }`. Places are metres from the scene's origin, as actors' marks are; `z` is height above the scene's floor. The clip's length is how long the shot is held |
| The aim | Angles, or at an actor: the camera then looks at that actor's mark, at a height (1.6 m is a standing person's face). Worked out at the shot's start: actors play in place, so it holds |
| The lens | The field of view in degrees, 10 to 120; 50 when none is given |
| The glide | Seconds the view takes to arrive at this shot from what was on before (the shot before it, or V's view). 0 is a cut. Not longer than the clip |
| A gap | With no shot under the playhead the game shows V's own view |
| Shots at a pin, on a path | Later: `at` and `aim` may name a pin, as marks do; a shot that travels a set's path is the last part below |

## In the editor

| Thing | Plan |
|---|---|
| Making a shot | **Shot from View** in the camera track's inspector, and on the lane's **+**: a clip at the playhead with the preview's view as it stands (place, aim and the preview's lens). Move the view, press the button. The inspector has the numbers, and a list to aim at an actor instead |
| Through the Camera | A toggle in the viewport. On: the view is the shot under the playhead, and cuts or glides with it; in a gap it is the [viewpoint](design.html#the-viewpoint), which is V's view at the scene's start, and the viewport's line says "V's own view". Off: the view is free, and each shot is drawn as a small camera shape with its frame, the one under the playhead lit |
| Changing a shot | With **Through the Camera** on and a shot's clip selected, moving the view changes that shot, as **Viewpoint from View** does for the viewpoint. No gizmo (the owner liked this direction on 2026-12-08) |
| On the lane | A shot's clip reads its name, or "Shot 3", with the lens; a glide is drawn as a ramp at the clip's start, as a transition is on an actor's lane |
| In the game notes | A shot whose frame holds V's place at the viewpoint says that V is seen without a head. A glide longer than its clip is refused at the box |

## In the game

| Thing | Plan |
|---|---|
| The cameras | Two bare entities with a camera component each, spawned with the cast and removed with it. Two, so that a glide can go from the one that is on to the other; a cut uses the other one too, which keeps every change the same steps |
| At a shot's start | The camera that is off is moved and turned (`world.move`), its lens is set, and it is switched on with the shot's glide as its blend time |
| At a shot's end with none after it | V's own camera is switched on (with no blend), then the scene's camera off |
| Stop, the scene's end, a new play, the app closed | The view goes back to V. With the package ended the game gives it back by itself (seen in the spike) |
| A play from the middle, a seek, Loop | The shot under the new moment goes on as a cut |
| Pause | The shot stays on |
| The cue sheet | `sheet.shots`: for each shot its time, its end, the place and the aim in the scene's own space, the lens and the glide. The game app turns them into the world's with the scene's frame, as it does marks. `cues` stays 1; an older game app leaves the list out |
| A scene with only shots | Plays: a scene needs nobody to have a camera |
| What it needs | Nothing new: the camera component's calls go through REDnode's `api`, as the spike's did with no permission of its own, and the game app asks for Codeware already |

## V in a shot

A shot that shows V shows V's first person body, with no head. A V with a head is the third person view, or the game's cutscene copy of V, and both belong to [V as an actor](v-as-an-actor.html), which is not agreed yet. Until then the editor says so on a shot that has V's place in its frame, and the shot plays as it is: a director may want V's hands or back, and can frame V out.

## The parts

| Part | What | Waits on |
|---|---|---|
| **C1 The shot** | The camera track and the shot clip in the document, its rules and its notes (pure code, unit tested) | Nothing |
| **C2 In the editor** | Shot from View, Through the Camera, the camera shapes, changing a shot by moving the view, the inspector, the lane | C1 |
| **C3 The cue sheet** | `sheet.shots`, and what the game will not match | C1 |
| **C4 In the game** | The two cameras, cuts, the view given back, in the game app; the stand-in prints each step | C3 |
| **C5 Glides** | A shot's glide, in the preview and the game | C4 |
| **C6 The owner's test** | In the game: cuts on time, the frame against the preview's, a glide's look, V walking out of a shot, the HUD under a shot | C4, C5 |
| **C7 Moving shots** | A shot with keys, from REDcode's Shot step ([EDGEdirector #3](https://github.com/Edgemodders/EDGEdirector/issues/3)), and a shot that travels a set's path (EDGEbuilder's paths). Its own plan when C6 has passed | A REDnode call that plays a camera path on the game's thread, to ask then |

C1 to C5 are built in that order, each with its steps in the tests. C6 is the next letter of the owner's tests.

## Requests

| To | What | When |
|---|---|---|
| REDnode | Nothing for C1 to C6: the game app uses what the spike used | |
| REDnode | A camera path played on the game's thread (keys of place, aim and lens over time), for C7 | When C7 is planned |
| REDnode | A way to hold V still without a clip, and a V with a head in a shot | With V as an actor |

## Questions for the owner

| | Question | Recommended |
|---|---|---|
| CA1 | Build still shots, cuts and glides now (C1 to C6), with what REDnode has today, and leave a camera that moves along keys or a path (C7) for its own plan after? | Yes |
| CA2 | One camera track for a scene? | Yes. Two cameras cannot be on at once, so a second track could only confuse |
| CA3 | A glide is a number on the shot it arrives at, 0 for a cut, drawn at the clip's start? | Yes. It is the game's own blend, so the preview can only show a straight move from one shot to the next; how the game's looks is for the test |
| CA4 | A shot that shows V plays as it is, with V headless, and the editor says so? | Yes. Leaving V out would forbid shots a director may want; the note is honest about it |
| CA5 | The camera stays out of the first release, as you said on 2026-12-08? | Yes. It is built on `main` after the release's scope, and ships in the release after |
