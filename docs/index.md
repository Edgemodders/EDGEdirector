# EDGE<span class="y">dir</span> docs

EDGEdirector is a VS Code extension for directing Cyberpunk 2077's characters: design and stitch animations and acting sequences for NPCs, and play them on characters in the running game. It is at its start: the design is agreed, and the first phase, the timeline editor and the Desk, is built, and so is the second, the cast and real animations on the lanes. Both passed their hand tests by script and wait for the owner's spot tests.

**New to EDGEdirector, or here to try it?** Start with the user manual on the EDGEmodders wiki: [EDGEdirector](https://edgemodders.ai/wiki/edgedirector/), with [Install and set up](https://edgemodders.ai/wiki/edgedirector/install.html) and [Your first scene](https://edgemodders.ai/wiki/edgedirector/first-scene.html). These pages are the design record and the developer reference: the plans, what is built of each, and every test.

| Document | What it covers |
|---|---|
| [Design](design.html) | Draft 1, agreed 2026-11-16: the scene document, the timeline editor, the preview, how a scene reaches the game, and the phases |
| [D1 Timeline](d1-timeline.html) | The first phase's plan, agreed 2026-11-16: the scene document, the timeline editor and the Desk |
| [D4 Transitions](d4-transitions.html) | The fourth phase's plan, agreed 2026-11-16, and what is built of it: transitions that blend two clips in the preview, and sequences |
| [D5 Play in game](d5-play-in-game.html) | The fifth phase's plan, agreed 2026-11-17, and what is built of it: a scene's actors play on real people in the running game |
| [D6 Audio, camera, weather](d6-audio-camera-weather.html) | The sixth phase's plan, agreed 2026-11-18: weather, sound and camera clips in the preview and the game |
| [D6c Camera](d6c-camera.html) | The camera's plan in detail, from the camera spike's answers: shots, cuts and glides. For the owner's review, written 2026-12-30, not agreed |
| [The game app](game-app.html) | The plan for EDGEdirector's app in the game, agreed 2026-11-18: open, play and adjust a scene inside the game; its own release file |
| [Play in Game through REDnode](play-through-rednode.html) | A plan agreed 2026-12-07, and what is built of it: Play in Game reaches the game app through REDnode's call for tools, with the player's Allow, in place of a folder of files |
| [Lines](lines.html) | Agreed 2026-12-12: an actor speaks a line with lips, voice and subtitle while their body plays its clips, through a small game scene for each line. **LN1** built (EDGEdirector 0.0.54): the line lane under an actor and the game's own lines picked onto it; passed by script but for the owner's Look. **LN3** built (0.0.56): each line written as a small game scene by EDGEquest's writer and packed beside the scene's file; not run in VS Code. **LN4** built (0.0.58, the game app 0.11.0): the game app swaps a scene's lines in and has each actor say their lines at their times; not run in the game (the owner's Test K). The preview shows a line's words without the voice |
| [Made animations in the game](made-animations-in-the-game.html) | Agreed 2026-12-20: clips made in REDcode and EDGEanim play on a scene's actors in the game, through a small archive of the scene's own, as lines do. **MA1 to MA3** built (EDGEdirector 0.0.63, the game app 0.12.1): the cue sheet, the scene's `clips` folder, the game app's swap. Not run in VS Code or in the game |
| [V as an actor](v-as-an-actor.html) | A plan for the owner's review (2026-12-09), not agreed, nothing built: V's track plays on the real V, with animations on V's own skeleton |
| [Library and Project views](views.html) | Agreed 2026-12-07, and what is built of it: one Library view and one Project view list what EDGEdirector can use from each; the names scene and set |
| [D3 Preview](d3-preview.html) | The third phase's plan, agreed 2026-11-16, and what is built of it: the 3D view of the actors playing their clips |
| [Extension API](api.html) | What other EDGE tools can ask EDGEdirector: a search of the animation index |
| [D2 Cast and clips](d2-cast-and-clips.html) | The second phase's plan, agreed 2026-11-16, and what is built of it: actors (V among them), the animation index, real clips |
| [Tests](testing.html) | Every test, with its steps for running again |
| [Dev setup](dev-setup.html) | Building, packaging and releasing EDGEdirector |
| [Changelog](changelog.html) | What changed in each release |

## Roadmap status

As of 2026-11-16. Each phase ends with a hand test, run in full by script or by the owner, and the owner's spot tests of its main features ([Tests](testing.html#the-release-gate)), and an in-game test where it changes the game.

| Phase | Status |
|---|---|
| Scaffold | Built 2026-11-16: the repo, the release workflow, the brand, the docs site, and an empty extension with its activity bar icon and three views |
| Design | Done 2026-11-16: draft 1 agreed by the owner |
| D0 Spikes | The written workspot ran in the game on 2026-11-16 (REDnode #46): it works as a track, jumps blend and are 0 to 13 ms late; quest clips and root motion are open. Not started: game clips in a webview, setting the weather |
| D1 Timeline | Built 2026-11-16: the scene document, the timeline editor and the Desk. Hand test round 1, by script, passed all 22 steps on 0.0.2; two small fixes are in 0.0.3 |
| D2 Cast and clips | Plan agreed 2026-11-16. Built (EDGEdirector 0.0.8). Its three hand tests passed a round by script on 2026-11-16 (15, 17 and 6 steps); the fixes from their notes passed a second round on 0.0.7: reading the game, the actor picker with V, the Animations view with the game's and made animations, real clips on the lanes (trim, speed, loops, the rig check), and the extension API. The clips' test needs REDbridge 0.14.0 |
| D3 Preview | Plan agreed 2026-11-16. Built (EDGEdirector 0.0.11): each actor's body, grey, on its mark above the timeline, in the pose under the playhead; V as the game's base body; marks in the inspector. Its hand test passed a round by script on 2026-11-16 (17 steps, on 0.0.9); the four fixes from its notes passed a second round on 0.0.10 |
| D4 Transitions and sequences | Plan agreed 2026-11-16. **D4a Transitions** built (EDGEdirector 0.0.12): a transition mixes two clips in the preview by Blend or Inertial, with an ease; a mark where the game will not match. Its hand test by script failed 3 of 15 steps on 0.0.13 (the body jumped at a join); fixed in 0.0.14, and those steps passed their rerun. **D4b Sequences** built (0.0.13): a run of clips and transitions saved by itself on the Desk, put on any actor with the same rig as one linked block; its hand test passed by script, 19 of 19, and the five fixes from its notes passed a rerun on 0.0.14 |
| D5 Play in game | [Plan](d5-play-in-game.html) agreed 2026-11-17, with sets (EDGEbuilder's scenes as the stage). **D5b The cue sheet** built (EDGEdirector 0.0.16): what the game is told for a scene, and in the inspector what the game will not play as the preview shows; its hand test passed by script, 10 of 10. **D5a Sets** built (0.0.17): EDGEbuilder's scenes listed in a Sets view, a scene made on one with a track for each of its people, props as boxes in the preview; its hand test by script passed 11 of 14 steps, and the three misses were fixed in 0.0.19 and passed their rerun. **D5c The player** and **D5d Play in game** built (0.0.21): a REDnode package that plays a scene on spawned people, and a Play in Game button that sends it the scene; its hand test in VS Code passed by script, 13 of 13, against a stand-in for the player; not run in the game yet |
| D6 Audio, camera, weather | [Plan](d6-audio-camera-weather.html) agreed 2026-11-18. **D6a Weather** built (EDGEdirector 0.0.28, the game app 0.5.0): a weather clip holds one of the game's weathers, named and tinted in the preview, set and given back in the game; passed by script in VS Code, not run in the game. **D6b Audio** built (EDGEdirector 0.0.33, the game app 0.7.0): sound files with a waveform and the game's own sounds by name, heard in the preview and through EDGEdirector in the game; passed by script in VS Code (nobody listened), not run in the game. D6c Camera is not built |
| The game app | [Plan](game-app.html) agreed 2026-11-18. **DR1 The window** built (EDGEdirector 0.0.24, the game app 0.2.0), with the Director as its own release file. **DR2 Adjust** built (0.0.25, the game app 0.3.0): move an actor's mark to V or by small steps, and keep the scene at a spot in the world, saved to the scene's file. **DR3 Pins** built (0.0.27, the game app 0.4.0): pins dropped where V stands into the scene's own pin file, marks and the scene's place that follow a pin, and in VS Code the scene's pins in the inspector and as posts in the preview. None has run in the game, and their hand tests with a stand-in have not run. The player in the game gets a window: open, play and adjust a scene there |
| D7 to D9 | Later: pack and Library, script video and MCP, the AI track |

EDGEdirector is not affiliated with CD Projekt RED. Source code and issues: [github.com/Edgemodders/EDGEdirector](https://github.com/Edgemodders/EDGEdirector)
