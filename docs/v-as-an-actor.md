---
title: V as an actor
---

# <span class="y">V</span> as an actor

**Status: agreed by the owner on 2027-01-01, all seven questions as recommended ("yes to all with your recommendations", typed in EDGEdirector's session to the list of what waited on them). VA1 to VA4 were built the same day, EDGEdirector 0.0.100 with the game app 0.15.0: unit tested, not run in the editor, against the stand-in by hand, or in the game ([What is built](#what-is-built)).** Written on 2026-12-09; since then made animations play in the game (so a clip REDcode made for V can reach the game as any made clip does, which the table under "What is not in this plan" still calls a later plan) and the camera track is built (so V may be seen from a shot, headless). Seven questions, V1 to V7, are at [the end](#questions-for-the-owner). It was written on the owner's "Yes" to writing it, which came relayed by EDGEweb from the Overnight Results page; agreement to the plan itself is the owner's word in EDGEdirector's own session.

V has been one of the actors since [D2](d2-cast-and-clips.html#v): V can be picked for a track, in either body, and takes the game's NPC animations in the editor. In the game V's track is left out, and **In the game** says so. This plan is how V's track plays on the real V.

## What it ends with

A scene has two people and V. The owner presses Play. V is held where V stands, plays V's clips in time with the others, and is given back when V's last clip ends. Stop gives V back at once. Until the camera track exists V is seen in first person: the player sees V's arms and the view the clip gives.

## What it rests on

| Fact | Source |
|---|---|
| The game's NPC animations do not play on V. On V's skeleton an NPC clip throws the first person view over or tears the body; on the NPC rig nothing shows | REDnode #47, the spike of 2026-11-23; REDnode's docs/world.md, "V's first person view in a clip" |
| V's skeletons are `player_woman_skeleton.rig` and `player_man_skeleton.rig`: 153 nodes. All 72 bones of `woman_base` and `man_base` are among them, within 1 cm; the other 81 are control bones (the first person camera's aim and target, IK targets, the weapon) | REDcode's Probe E (its docs/design/animation-tools.md) |
| A workspot written on V's skeleton plays on the real V: `world.writeWorkspot(name, { rig, clips })`, then `world.useWorkspot("player", { workspot, entry, tier })`, `world.jumpWorkspot("player", entry)`, `world.stopWorkspot("player")`, `world.workspotState("player")` | Passed in the game on 2026-11-29 (REDnode 0.78.0), released in REDnode 0.81.0 |
| `tier: 3` keeps V from moving and from drawing a weapon; the player can still look round. Tiers 4 and 5 only shift the view slightly | REDnode 0.78.1's retest, passed on 2026-11-30 |
| V is given back when the workspot ends, at `stopWorkspot`, and by REDnode itself when the package stops | The same |
| V's first person view in a clip follows two of the control bones (`Torso_fppCamera_Aim_JNT`, `Torso_fppCamera_Target_JNT`), not the head | REDnode's docs/world.md, "V's first person view in a clip" |
| The game has many animations on V's skeletons: 7,610 on the woman's (562 files, 320 minutes) and 8,641 on the man's (737 files, 449 minutes). About 3,600 of each are weapon handling; the rest are quest scenes, V's own sets (`base\animations\player`) and item use | EDGEdirector's own index of game 2.5, counted on 2026-12-09 |
| REDcode makes clips for V: **For** V (man) or V (woman) in its Make panel, converted to V's skeleton with the control bones worked out | REDcode's Clips for V, passed with the owner on 2026-12-01 (REDcode's test, not run here) |
| A third person view of V exists in a spike, not as a call: a spawned camera with V's third person body switched on shows V whole, with a head. REDnode builds the call after Test J's findings | REDnode #47, its status of 2026-12-03 |
| A copy of V can be spawned (`Character.TPP_Player_Cutscene_Female`, `_Male`): it looks like V with V's clothes and plays NPC clips. Its walk slides, and the real V is still there | REDnode's SC1, 2026-11-30 |
| `game.player.body()` says which body the running V has | REDnode |

**Unverified:** whether V shows a T pose at the first play, as spawned people do (the test's notes name none); what the option `at` of `useWorkspot("player", ...)` does to where V stands; whether a clip's last pose can be held on V; how V's view behaves when a jump blends from one clip to the next.

## What changes

Today V in the editor is the game's base body on the NPC rig, with NPC animations. That V cannot play in the game. So:

| | Today | With this plan |
|---|---|---|
| V's rig | `woman_base` or `man_base` | `player_woman_skeleton.rig` or `player_man_skeleton.rig` |
| Clips that fit V | The game's NPC animations | Animations on V's skeleton: the game's own, and clips REDcode made for V |
| An NPC clip on V's track | Fits | Marked unfit, as any clip for another rig is, with words that say why |
| V in the preview | The base body, headless | The same body, playing V's clips by bone name (the 72 shared bones) |
| V in the game | Left out | Plays on the real V, in first person |

Scenes saved with NPC clips on V's track stay readable; those clips show as unfit. Nothing is released, so no player has such a scene.

## The parts

| Part | What | Needs the game |
|---|---|---|
| **VA1 V's clips** | V's rig becomes V's skeleton, read from the game as other rigs are. The Animations view's **Fits** then lists V's animations. Made clips for V (REDcode's) show in the Project and Library views as fitting. An NPC clip on V's track says "This is an NPC's animation: V needs one made for V's own skeleton" | No |
| **VA2 V in the preview** | The base body plays a V clip by bone name; the control bones have no bone on it and are skipped. A spike first: export one V clip with `options.animations` and see it on the body. If the hands or feet look wrong (the rest poses differ by up to 10 degrees on the feet), V's own body mesh on V's own skeleton is the second way, as REDcode's animation view draws it | No |
| **VA3 The cue sheet** | `sheet.player = { track, body, rig, clips, tier }` beside `cast`; V's jumps are in the same `timeline`. Notes: V is seen in first person; a made clip is left out (as for any actor, today); `in` and `speed` as for others | No |
| **VA4 The game app** | At a play: the body is checked; V's workspot is written with the others; at V's first clip `useWorkspot("player", { workspot, entry, tier: 3 })`; jumps as for the cast; at the end of V's last clip, at Stop, and when anything fails, `stopWorkspot("player")`. Pause, seek and loop treat V as an actor. Adjust never moves V. The app asks for REDnode 0.81.0. The stand-in plays V too, for the rounds by script | To pass |
| **VA5 The owner's test** | The owner's next lettered test (Test K is spoken lines since 2026-12-13), in the game: a scene with two people and V, in each kind of place; Stop in the middle; the app switched off in the middle; the wrong body | Yes |

VA1 to VA4 can be built and run by script while the game is down. VA5 waits for the frameworks.

### Where V stands

| The scene | V's place |
|---|---|
| In front of V (the usual one) | V is at the [viewpoint](design.html#the-viewpoint) already: it is where V stands and looks. V's track has no mark of its own |
| With a place, on a set, or at a pin | V's track has a mark as others do. At Play the app moves V to it (`game.player.teleport`, which the app uses for **Go there** today), then starts |

### When V is held

V is taken at the start of V's first clip and given back at the end of V's last one. Before and after, the player walks about as usual while the others act. Between two of V's clips with a gap, V stays held in the last clip (unverified whether the last pose holds or the clip plays again).

### What is not in this plan

| Thing | Why | When |
|---|---|---|
| V seen from outside | It needs the spawned camera with V's third person body, which REDnode makes a call after Test J | With D6c Camera: a shot that shows V switches V's third person body on |
| A made clip for V in the game | A made animation cannot reach the game yet for any actor: its set is in a project, not in the game. REDcode's pack gets there by packing the project and swapping it in | Its own plan, with D7 or sooner if the owner wants it (V5) |
| V speaking | Lines are proposed, not agreed, and wait on REDnode #69 | With lines |
| V walking to a mark | No walk for V is known | Later |
| The copy of V | The owner chose the real V (2026-11-27). The copy plays NPC clips and looks like V, but the real V is still there, and its walk slides | Only if the owner asks (V6) |
| A scene that fits both bodies | A scene's V has one body, since the two skeletons have their own animations | Later |

## What is built

EDGEdirector 0.0.100 with the game app 0.15.0 (2027-01-01). Tests: [V as an actor](testing.html#v-as-an-actor) (14 steps for a script, one a Look) and the owner's [Test O](testing.html#test-o-v-as-an-actor) (13 steps, in the game).

| Part | What | Where |
|---|---|---|
| VA1 | V's rig is V's own skeleton, by V's body: set when V is chosen, and when a scene from before is read. An NPC's animation on V's track is unfit, with its own sentence. The Animations view's Fits follows the actor's rig as before, so it lists V's animations | `PlayerRigs`, `asPlayer`, `unfit` in `src/doc.ts` |
| VA2 | The base body stands in for V's skeleton in the preview; a clip is exported as before and plays by bone name. **The spike was not run: nobody has seen a V clip on the base body.** It is the Look in the scripted round; if limbs tear, V's own body mesh on V's skeleton is the second way | `baseBodyFor` in `src/core/preview.ts` |
| VA3 | `sheet.player = { track, name, body, rig, clips, tier: 3, at? }`; V's jumps in `timeline` and V's holds in `ends`, under V's track. `at` only in a scene with a place of its own. One note of kind `player` on V's track. A made clip for V plays as any made clip does. V's lines stay left out | `src/cues.ts` |
| VA4 | The body is asked (`game.player.body()`); another body, or none, leaves V's track out with a note, and a scene of V alone then does not play. V's workspot is written with the cast's. V is taken at V's first clip (`useWorkspot("player", { workspot, entry, tier })`), jumps after that, and is given back at the end of V's last clip, at Stop, at a failure, and when a seek lands outside V's clips. A play or a seek into the middle of V's clips takes V into the clip of that moment. A looping scene that V plays from start to end does not give V back between rounds. In a scene with a place V is moved to V's mark (`game.player.teleport`) after the cast is spawned. The window's line says while the scene holds V. The app asks for REDnode 0.81.0. The stand-in prints `use-player`, `jump "player"`, `free "player"`, `teleport`, and takes `--body` | `takeV`, `freeV`, `vq` in `director/play.mjs`; `director/mod.ts`; `director/standin.ts` |

Since then, from Test O in the game (2027-01-01, passed in full; [the record](testing.html#test-o-v-as-an-actor)): Stop asks REDnode to give V back at once (the game app 0.15.2 with REDnode 0.107.5: V walks 0.7 to 0.9 s after Stop); a loaded save ends the scene (0.15.3); and **V is taken about a second before V's first clip** (0.15.4, `deps.vLeadMs` 900, the owner's yes of 2027-01-01; not run in the game), because the game needs 0.8 to 1 s after the take before V's clip moves. So V3's "held from V's first clip" is now "from about a second before it".

Not built, or different from the plan:

| Thing | State |
|---|---|
| Pause with V | V is not frozen at Pause (nothing is: REDnode #68), and Resume leaves V in the clip V plays. Pause is not shown in the app since 0.14.4 |
| Said in the Play question the first time that V is moved (V5) | Not built: it is in V's **In the game** line, and so in Play in Game's list of notes |
| A warm-up for V | None: whether V shows a T pose at the first play is Test O's O2 |
| V's height at a mark on a set | V is put at the scene's origin height; whether V lands on the ground is O10 |
| The second body in one scene | As planned: a scene's V has one body |

## Requests this plan leads to

None that block it. To say on REDnode #47 once this is agreed: EDGEdirector takes the real V through `useWorkspot("player", ...)` as it is; what `at` does; and that the third person view is wanted as part of the camera call. To ask REDcode: nothing new (a made clip's record already names its rig).

## Questions for the owner

| | Question | Recommended |
|---|---|---|
| V1 | V's track takes only animations on V's skeleton, and NPC clips already on it show as unfit? | Yes. It is the only V that plays in the game |
| V2 | The preview keeps the base body for V and plays V's clips on it by bone name, if the spike shows it looks right? | Yes: the cheapest way, and the body is headless either way |
| V3 | V is held from V's first clip to V's last, and free before and after? | Yes. A scene where V only watches then needs no clip for V at all |
| V4 | While held, scene tier 3: V cannot walk or draw a weapon, and the player can look round? | Yes |
| V5 | A scene with a place moves V to V's mark at Play by teleport? | Yes, said in the Play question the first time. The other way is to wait until V walks there, which is pins' "start when V is near", not built |
| V6 | Leave the copy of V out? | Yes, until a scene needs V walking or two Vs |
| V7 | The order: VA1 to VA4 now, while the game is down; made clips in the game as the next plan after it? | Yes. Most of V's useful clips will be made ones, so that plan matters more for V than for anyone else |
