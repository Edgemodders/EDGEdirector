---
title: Tests
---

# <span class="y">Tests</span>

Every test run on EDGEdirector: how to run it again, what to expect, and what it showed. Each phase ends with a hand test, run in full by script or by the owner, and spot tests of its main features by the owner ([the release gate](#the-release-gate)); new tests are added here when they are first run, and their later runs' results too.

Last updated 2026-12-02.

**The names (2026-12-02):** the tool was named EDGEdir until 0.0.36; from 0.0.37 it is EDGEdirector, and its app in the game, which was already named EDGEdirector, is called the game app on this page (0.7.3 on). The page was renamed in one pass, so rounds run before that day read with today's names: where a round says "EDGEdirector 0.0.x" the tool was EDGEdir then, its commands began `edgedir.`, its settings were `edgedir.*`, and its folder was `%LOCALAPPDATA%\EDGEdir`. The game app's zip was `EDGEdirector-<version>.zip` and is `EDGEdirector-app-<version>.zip`. Scene files keep the ending `.edgedir`. **The rename, EDGEdirector 0.0.37 with the game app 0.7.3, has not run in VS Code or in the game**: 97 unit tests pass.

## At a glance

| Test | Kind | Phase | Last run | Result |
|---|---|---|---|---|
| [Type check, build and unit tests](#type-check-build-and-unit-tests) | Automated, also on GitHub (Check) | Scaffold, D1, D2 | 2026-12-13 | Pass, 139 tests |
| [Paths from a set](#paths-from-a-set) | Hand, in VS Code | 0.0.71 to 0.0.73 | 2026-12-24 | By script: steps 1, 2, 3, 5 and 6 as expected; step 4 in part (nothing of EDGEbuilder's own drawing to compare with); step 7, the owner's Look, "Yes" (2026-12-25) |
| [The wiki book](#the-wiki-book) | Hand, in EDGEkit and in VS Code | 0.0.68 to 0.0.74 | 2026-12-24 | Passed: steps 1 and 2 by script in EDGEkit, step 3 by script in plain VS Code, step 4 here. The Release workflow's new packaging step has not run |
| [Search and Filter](#search-and-filter) | Hand, in VS Code, with the game's files | 0.0.63 to 0.0.79 | 2026-12-28 | Every scripted step has passed: 1 to 18 and 20 to 23 in three rounds (2026-12-21), 24 and 25 on 2026-12-24 (0.0.73), 26 to 29 on 2026-12-28 (0.0.79: the filled funnel, folded stays folded, the words out of the view's name, the marked magnifier). The owner's Looks at step 19 and on the folded names are answered. The owner's Look at step 29 (DR28, 2026-12-28): yes, and the magnifier should be a filled one, as the funnel is: built as 0.0.82, and step 30 passed by EDGEweb's run. **Passed** |
| [Made animations in the game](#made-animations-in-the-game) | Hand, in VS Code, with a stand-in for the game, REDcode and REDbridge | MA1 to MA3, 0.0.63 to 0.0.66, the game app 0.12.1 | 2026-12-21 | Passed by script, against the stand-in: every hand step, in three rounds (4 on 0.0.65; 10b and 12 on 0.0.66); 10c was a wrong step, now a unit test. In the game: the owner's Test L |
| [Button states](#button-states) | Hand, in VS Code | 0.0.60, 0.0.61 | 2026-12-20 | Passed: steps 1 to 7 and 9 by script (step 6's flash on Play was nearly lost on 0.0.60, fixed in 0.0.61), and step 8, the owner's Look: "Yes". Step 10 (0.0.64, the cyan focus ring) as expected by script on 2026-12-24; the light theme not tried |
| [Lines, in the game app](#lines-in-the-game-app) | Hand, in VS Code, with a stand-in for the game and REDnode's channel, and EDGEquest's writer | LN4, 0.0.58, the game app 0.11.0 | 2026-12-13 | By script: round 1, steps 1 to 8 as expected but for the play's notes, which were shown nowhere: fixed in 0.0.59 with the game app 0.11.1; round 2 (2026-12-14), steps 9 and 10 as expected. Every step has passed by script. In the game: the owner's Test K |
| [Lines, the scenes](#lines-the-scenes) | Hand, in VS Code, with the game's files, REDbridge and EDGEquest's writer | LN3, 0.0.56 | 2026-12-13 | Passed by script: 10 of 10 (steps 1 to 9 on 0.0.56, step 10 on 0.0.57) |
| [Lines, in the editor](#lines-in-the-editor) | Hand, in VS Code, with the game's files and REDbridge 0.14.0 | LN1, 0.0.54 | 2026-12-12 | By script: round 1, steps 1 to 14 as expected (0.0.54); round 2, steps 16 and 17 as expected (0.0.55). Step 15, the owner's Look: "yes" (2026-12-26). Passed |
| [The rename](#the-rename) | Hand, in VS Code and a browser, with a stand-in for the game; two steps with the game's files and REDbridge | The rename, 0.0.37 | 2026-12-03 | By script: round 1, steps 1 to 9 and 11 as expected (0.0.37); a fault of the rename found (unsaved scenes not told to the game app), fixed in 0.0.38. Round 2: step 12, which checks the fix, and step 10 as reworded, as expected. Every step has passed |
| [D6b Audio](#d6b-audio) | Hand, in VS Code, and a stand-in for the game | D6b | 2026-11-26 | By script: round 1, 14 of 14 (0.0.33, the game app 0.7.0); nobody listened. Round 2: its four small fixes pass on 0.0.34 with the game app 0.7.1 |
| [The viewpoint](#the-viewpoint) | Hand, in VS Code, and a stand-in for the game | 0.0.48, the game app 0.9.0 | 2026-12-08 | Passed by script: 10 of 10 (on 0.0.51), and by the owner's hand in the editor. In the game it is the owner's (Test E, E15 and E16) |
| [Copy and paste across scenes](#copy-and-paste-across-scenes) | Hand, in VS Code | 0.0.46 | 2026-12-08 | Passed by script: 9 of 9 (on 0.0.51) and step 10 (on 0.0.52, 2026-12-09), and by the owner's hand |
| [The owner's tests, A to J](#the-owners-tests) | By hand, the owner: A to D in VS Code, E to I in the game, J the camera spike in the game | D1 to D5, DR1 to DR3, D6a, D6b | 2026-12-08 | Test A passed (2026-12-07, on 0.0.38), and its part 2, what was built since (the viewpoint, copy and paste, the clip tooltip S16, number boxes, the + on an EDGEbuilder scene), on 2026-12-08 in the F5 window on 0.0.48 to 0.0.50. Test B passed (2026-12-07, on 0.0.38; S7 once its wording was cleared up). Test C passed (2026-12-07, on 0.0.38; S9's last part once its step was reworded). Test D passed (2026-12-08, in the F5 window on 0.0.44 and 0.0.45). Test E partly run: E1, E2, E3 and E5 pass (2026-11-20); E4 answered, E6 to E9 and E11 pass but E8b (2026-12-08: Pause holds late and Resume does not go on in place, a fault, open); E10, E12, E13, E14 open; E15 and E16 (the viewpoint, 0.0.48 with the game app 0.9.0) not run. **By EDGEweb's runs in the owner's game on 2026-12-28:** E run in full (all as expected but E8b), F passed, H's half in the game passed, J answered, G1 to G8, I6, K1 to K3 and K5 to K10, and L1 to L5, L7, L8 as expected; K11 failed at first (the game crashed) and passed the same night with REDnode 0.105.3's mend. Test L passed in full on 2026-12-29 (L6 by EDGEweb's run). Test G passed in full the same day (G1 again, with Hide all off). Test I passed in full the same day (I7 to I9 measured in the game with REDnode's sound trace; I10 to I12 in the editor). K2's lip fit was measured the same evening (the jaw against the lip sync clip: 0.98). Left for the owner: whether a voice comes from its speaker (K4) |
| [The clip tooltip](#the-clip-tooltip) | Hand, in VS Code | 0.0.39 | 2026-12-08 | Passed by script: 6 of 6 (on 0.0.42). The owner's look at it is S16 in Test A |
| [The Library and Project views](#the-library-and-project-views) | Hand, in VS Code, with the game's files, an EDGE Library and, for one step, a REDcode project | 0.0.41 | 2026-12-08 | Passed by script: 13 of 13 (on 0.0.42), and 0.0.43's Reveal button on a row of another kind |
| [The Animations filter](#the-animations-filter) | Hand, in VS Code, with the game's files | 0.0.42 | 2026-12-08 | Passed by script: 11 of 11, and 0.0.43's line for a search over a filter |
| [Play in Game through REDnode](#play-in-game-through-rednode) | Hand, in VS Code, with a stand-in for the game and for REDnode's channel; no game | 0.0.40, the game app 0.8.0 | 2026-12-08 | Passed by script: 12 of 14 on 0.0.42, and steps 1 and 12 with their fixes on 0.0.43. In the game it is the owner's (Test E, E12 and E14, after the new builds are installed) |
| [D6a Weather](#d6a-weather) | Hand, in VS Code with the game's files, and a stand-in for the game | D6a | 2026-11-21 | By script: round 1, 8 of 11 (0.0.29); the fixes of 0.0.30 passed their rerun. 0.0.31's small changes and 0.0.32's fixes passed by script; the game path warning's own text was read on 2026-11-26 |
| [DR3 Pins](#dr3-pins) | Hand, in a browser, with a stand-in for the game; no game | DR3, part 1 | 2026-11-21 | By script: round 1, 10 of 10 (0.0.29, the game app 0.6.0) |
| [DR3 Pins in the editor](#dr3-pins-in-the-editor) | Hand, in VS Code; no game | DR3, part 2 | 2026-11-21 | By script: round 1, 10 of 10 (0.0.29); round 2, 10 of 10 with 0.0.30's change |
| [DR2 Adjust](#dr2-adjust) | Hand, in a browser and in VS Code, with a stand-in for the game; no game | DR2 | 2026-11-21 | By script: round 1, 12 of 12 (0.0.29, the game app 0.6.0); step 10's new words passed on 0.6.1 |
| [DR1 The Director's window](#dr1-the-directors-window) | Hand, in a browser and in VS Code, with a stand-in for the game; no game | DR1 | 2026-11-21 | By script: round 1, 12 of 13 (0.0.29, the game app 0.6.0); the fixes of the game app 0.6.1 passed their rerun |
| [D5d Play in game, in VS Code](#d5d-play-in-game-in-vs-code) | Hand, in VS Code, with a stand-in for the player; no game | D5d, D5c | 2026-11-17 | By script: round 1, 13 of 13 (0.0.22); round 2, the fix of 0.0.23 passes. Step 3 as changed in 0.0.24: both cases passed on 2026-11-21 (Open the Download was not pressed) |
| [D5a Sets](#d5a-sets) | Hand, in VS Code, with the game's files, REDbridge 0.14.0 and an EDGE Library | D5a | 2026-11-17 | By script: round 1, 11 of 14 (0.0.18: steps 2, 7 and 9 each missed one expectation); round 2, those and step 11 pass on 0.0.19. Every step has passed |
| [D5b The cue sheet](#d5b-the-cue-sheet) | Hand, in VS Code, with the game's files and REDbridge 0.14.0 | D5b | 2026-11-17 | By script: 10 of 10 pass (0.0.16); the two changes of 0.0.18 from its notes pass too |
| [D1 Timeline](#d1-timeline) | Hand, in VS Code | D1 | 2026-11-16 | By script: round 1, 22 of 22 (0.0.2); round 2, the three steps new in 0.0.3 pass (0.0.6). Step 23 is a known limit of VS Code's, not a fault |
| [D2 Cast, part 1](#d2-cast-part-1) | Hand, in VS Code, with the game's files | D2.1 to D2.4 | 2026-11-16 | By script: 15 of 15 pass (0.0.6, REDbridge 0.13.0) |
| [D2 Clips, part 2](#d2-clips-part-2) | Hand, in VS Code, with the game's files and REDbridge 0.14.0 | D2.5, D2.6 | 2026-11-16 | By script: 17 of 17 pass (0.0.6, REDbridge 0.14.0) |
| [D2 Made animations, part 3](#d2-made-animations-part-3) | Hand, in VS Code, with an EDGE Library | D2.7 | 2026-12-03 | By script: 6 of 6 pass (0.0.6). A clip REDcode made: in a project (2026-11-27), and in the Library with the released REDcode 0.10.18 (2026-12-03, 0.0.38), as expected |
| [D4b Sequences](#d4b-sequences) | Hand, in VS Code, with the game's files and REDbridge 0.14.0 | D4b | 2026-11-16 | By script: round 1, 19 of 19 (0.0.13); round 2, the five fixes of 0.0.14 pass |
| [D4a Transitions](#d4a-transitions) | Hand, in VS Code, with the game's files and REDbridge 0.14.0 | D4a | 2026-11-16 | By script: round 1, 12 of 15 (0.0.13: steps 3, 4 and 6 failed); round 2, those and four more pass on 0.0.14. Every step has passed |
| [D3 Preview](#d3-preview) | Hand, in VS Code, with the game's files and REDbridge 0.14.0 | D3 | 2026-11-16 | By script: round 1, 17 of 17 (0.0.9); round 2, the four fixes of 0.0.10 pass |

## The release gate

The owner's rule, set on 2026-11-16. A release needs both:

| What | Who | Counts when |
|---|---|---|
| Every hand test of the changes since the last release, in full | A Claude session by script (real mouse and key events in a VS Code window), or the owner | Every step passed in its latest round |
| [The owner's tests](#the-owners-tests), Test A onward, for the major features changed since the last release | The owner, by hand | Each one passed |

The rounds by script are there so that work does not wait for the owner's testing. They do not replace the owner's look at the main features.

## Waiting for a test

Every hand test (D1, D2, D3) has passed a round run by script in another session (2026-11-16). Still open before a release:

- Nothing of the hand tests: every step of D1 to D4 has passed a round by script. (0.0.15's two small changes passed with D5b's round on 2026-11-17.)
- **D5b The cue sheet** passed its round by script (10 of 10), and the two changes of 0.0.18 from its notes passed with D5a's round.
- **D5a Sets** passed: its three misses of round 1 were fixed in 0.0.19 and passed their rerun. 0.0.20's small change from the rerun's notes (the Sets view is read again when a scene is saved) passed with D5d's round. One thing seen once is open: a message about unsaved changes put back with no window reload (D5a's round 2).
- **D5d Play in game, in VS Code** passed its round by script (13 of 13, with a stand-in for the player). The fix of 0.0.23 from its notes (a tab whose scene's play was taken over by another scene says so) passed its rerun. The copy of the player into the game's folder has not run: the round chose Cancel there.
- **The owner's Tests E to H**, in the game with EDGEdirector's window (E: 14 steps, play; F: 10 steps, adjust; G: 8 steps, pins; H: 8 steps, weather): Test E was partly run on 2026-11-20 (E1, E2, E3 and E5 pass, EDGEdirector's first run in the game); the rest of E, and F to H, are not run yet.
- **DR1, DR2, DR3 Pins, DR3 Pins in the editor and D6a Weather** have each passed by script (2026-11-21): their rounds on 0.0.29, and the fixes of 0.0.30 with the game app 0.6.1 in a rerun. D5d's step 3 passed in both its cases; Open the Download itself was not pressed.
- **0.0.31's three small changes** ran by script on 2026-11-25: the last weather clip's sentence passes; the warning for an `edgedirector.gamePath` that is no game folder passes with its path misprinted; the weather list coming by itself missed. 0.0.32's fix for the list passed its rerun. The corrected warning's own text was read in the Notifications centre on 2026-11-26, backslashes in place.
- **D6b Audio** passed its round by script on 2026-11-26 (14 of 14 on 0.0.33; nobody listened, so that sound is heard is the owner's to say). The four small fixes of 0.0.34 with the game app 0.7.1 from its notes passed their rerun the same day. The owner's Test I (9 steps, in the editor and the game) has not run.
- **The rename** (0.0.37 with the game app 0.7.3, 2026-12-02): its check, [The rename](#the-rename), ran by script the same day: ten of its 11 steps as expected, and a fault found and fixed in 0.0.38 (the game app was not told of unsaved scenes). Step 12, which checks the fix, and step 10 as reworded passed their rerun on 2026-12-03. Nothing of it is open.
- **The owner's Tests A to D** (the spot tests S1 to S12): the owner began them on 2026-12-07, on 0.0.38. Test A passed. Test B passed: S3 to S6 work, and S7 once its words were cleared up (the Library group was hidden by the filter S5 leaves on). Test C passed: S8 to S10, S9's yellow bar once its step was reworded. Test D passed on 2026-12-08 (S11, S12, S15, in the F5 window on 0.0.44 and 0.0.45; S11 and S15 once their steps were reworded).
- **Copy and paste across scenes** (0.0.46, asked for by the owner in Test D): not run in VS Code; its round by script is to ask of EDGEweb.
- **The Animations filter** (0.0.42): its round passed; whether the filter and the search both stay is the owner's to say after trying it.
- **The clip tooltip** (0.0.39): its round passed; spot S16 in Test A is the owner's look at it.
- **Play in Game through REDnode** (0.0.40 with the game app 0.8.0): in the game it is Test E's E12 and E14 with the new builds, which are not on the owner's PC yet (it has 0.0.38 and 0.7.3, which use the folder and still work together).
- The fix of 0.0.8 (a change the inspector refuses puts its box back) passed in D3's round.

## The owner's tests

What the owner tests by hand, in lettered sections: **Test A**, **Test B** and so on (the owner, 2026-11-18). Each section is one sitting, with what it needs, its steps and its own result line. Do them in order: a later test uses what an earlier one made. A new phase adds to a section or adds the next letter; a letter keeps its meaning.

| Test | What | Needs | About | Result |
|---|---|---|---|---|
| [A](#test-a-the-editor) | The editor: the timeline, play, save, the Desk | VS Code | 10 minutes | Passed 2026-12-07 (S1, S2, on 0.0.38). S16, new in 0.0.39, not run |
| [B](#test-b-cast-and-animations) | Actors and animations | VS Code, the game's files | 15 minutes, after the first read of the game | Passed 2026-12-07 (on 0.0.38) |
| [C](#test-c-preview-transitions-and-sequences) | The 3D preview, transitions, sequences | As B | 10 minutes | Passed 2026-12-07 (on 0.0.38) |
| [D](#test-d-sets-and-what-the-game-will-not-match) | Sets, what the game will not match, and pins in the editor (its last spot, S15, is best done after Test G) | As B, and an EDGEbuilder scene in the Library | 10 minutes | Passed 2026-12-08 (in the F5 window, 0.0.44 and 0.0.45) |
| [E](#test-e-edgedirector-in-the-game-play) | EDGEdirector in the game: open and play a scene | The game running, REDnode, EDGEdirector | 30 minutes | Partly run: E1 to E9 and E11 run by 2026-12-08, all as expected but E8b (Pause holds late, Resume does not go on in place: a fault, open). E10, E12, E13, E14 open; E15 and E16 (the viewpoint, 0.0.48 with the game app 0.9.0) not run |
| [F](#test-f-edgedirector-in-the-game-adjust) | EDGEdirector in the game: adjust a scene | As E | 15 minutes | Not run yet |
| [G](#test-g-edgedirector-in-the-game-pins) | EDGEdirector in the game: pins | As E | 10 minutes | Not run yet |
| [H](#test-h-weather) | Weather: in the editor, then in the game | As E, with REDnode 0.67.2 or later | 10 minutes | Not run yet |
| [I](#test-i-sound) | Sound: in the editor, then in the game | As E, with the game app 0.7.0, and a sound file of your own (a spoken line is best) | 15 minutes | Not run yet |
| [J](#test-j-the-camera-spike) | The camera spike, before D6c Camera is built: cuts, the lens, V during a shot, the scene tier. Needs none of the tests before it | The game with REDnode 0.70.0 or later, and the spike package copied in | 15 minutes | Answered: J1 to J11 by script in the owner's game (EDGEweb, 2026-12-28) |
| [K](#test-k-spoken-lines) | Spoken lines in the game: an actor says a line with lips, voice and subtitle while their body plays its clips | The game with REDnode 0.92.3 or later and ArchiveXL, the game app 0.11.0 with its lines archive, EDGEquest's speaking scene writer in VS Code | 20 minutes | Not run yet |
| [L](#test-l-made-animations-in-the-game) | Made animations in the game: a clip you made in REDcode or EDGEanim plays on an actor, between the game's own clips | The game with REDnode 0.92.3 or later, the game app 0.12.1, REDcode with a clip of your own | 15 minutes | Not run yet |
| [M](#test-m-camera-shots-in-the-game) | Camera shots in the game: cuts on time, a glide, the frame against the editor's, V during a shot | The game with REDnode 0.70.0 or later, the game app 0.13.0 | 20 minutes | Passed by EDGEweb's runs in the owner's game on 2026-12-30: 11 of 12 as expected at first; M6 (the lens read two ways) mended in 0.0.89, and M13 and M14 as expected with it |
| [N](#test-n-moving-shots-in-the-game) | Moving shots in the game: is a camera moved by the game app smooth, a push in, Pause, a seek | The game with REDnode 0.70.0 or later, the game app 0.14.2 | 20 minutes | Passed by EDGEweb's run in the owner's game on 2026-12-31: 13 of 13 as expected. The trial's answer: about 50 camera steps a second against 62 frames, with gaps of 3 to 6 frames once or twice in a move |

Tests A to D are the spot tests S1 to S12 and S15, one short test for each major feature; each names the full test it is drawn from, which has the detail. S13 and S14 (play in game, EDGEdirector) are Test E now.

**Before Tests A to D:** the game installed (not running) and REDbridge 0.14.0 or later (REDcode's **Install REDbridge** fetches the latest, 0.15.0 on 2026-11-18). Open the EDGEdirector folder in VS Code, run `npm run build`, press F5 (**Run EDGEdirector**). The first **Read the Game** takes a few minutes, once. On the owner's PC EDGEdirector 0.0.38 is installed in VS Code since 2026-12-04, so there the build and F5 are not needed: open the **EDGEdirector** icon in the activity bar of any window.

### Test A: The editor

| Spot | Feature | Do | Expect | From |
|---|---|---|---|---|
| S1 | The timeline | In the Desk, **New Scene** `Spot`. **Add Track**: Actor, then Audio. Add two clips to the Actor lane. Drag one, drag an edge, put the playhead in one and press **S**. Press Ctrl+Z three times | Clips move, snap and never overlap; the edge trims by frames; S cuts in two; each Ctrl+Z takes one change back | D1, 1 to 7, 14 |
| S2 | Play, save, the Desk | Press Space, then Space again. Ctrl+S, close the tab, click `Spot` in the Desk | The playhead runs in real time and stops. The scene opens as it was left | D1, 11, 15 |
| S16 | A clip's tooltip (new in 0.0.39) | Rest the pointer on a clip for half a second. Then on a clip too narrow to show its name, and on a transition | A small box by the pointer: what the clip is, when it plays, and where it is from. A narrow clip's box also has its name. It goes when the pointer leaves or presses | [The clip tooltip](#the-clip-tooltip), 1, 2, 5 |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-07 | The owner, on 0.0.38: "Everything passed" (S1 and S2). S16 did not exist yet: the owner asked for the tooltip in this sitting, and it is built in 0.0.39, not run |

#### Test A, part 2: what was built since (the editor only)

Given to the owner in chat on 2026-12-08, when the game's update to 2.51 stopped the in-game tests; the step names are the ones used there. In the F5 window, after Reload Window (0.0.49). No game running. The editor halves of Test H (H1 to H3) and Test I (I1 to I5) can be run the same way, from their own tables below.

| Step | Feature | Do | Expect |
|---|---|---|---|
| V1 | The viewpoint | In a scene in front of V (no set, no place at a pin) with an actor, click an empty part of the timeline | The inspector has **Viewpoint** under Set: Right 0, Forward -3, Turn 0. The preview has a pink mark 3 m behind the actors, pointing at them |
| V2 | | Type Forward 2, then Turn 180 | The mark moves in front of the actors and points back at them. Ctrl+Z takes each back |
| V3 | | Click **Look from Viewpoint** | The preview looks from the mark at eye height. Orbit away and the pink mark shows again |
| V4 | | Click **Frame**, orbit to a view you like, click **Viewpoint from View** | The three numbers change to where the view is and the way it looks |
| V5 | | Add an actor track and choose an actor | The new actor's Turn is the viewpoint's Turn plus 180, so they face V. Older actors keep their Turn |
| V6 | | Open a scene that is on a set, then a sequence's tab | Neither has a Viewpoint section or a pink mark |
| C1 | Copy and paste across scenes | Two scenes open in tabs: scene 1 with Judy's track holding clips, scene 2 with an empty Judy track. In scene 1 select a clip, Ctrl+C. In scene 2 select Judy's track, put the playhead at 2 s, Ctrl+V | The clip lands at 2 s with its In, Out, Speed and Loops. Scene 1 is unchanged |
| C2 | | In scene 1 Ctrl+click two clips, Ctrl+C. In scene 2 Ctrl+V at 0 | Both land, keeping their distance from each other |
| C3 | | In scene 1 click the track's name so that no clip is selected, Ctrl+C (or **Copy Track** in the inspector). In scene 2 Ctrl+V | A new track at the bottom with Judy, her place and her clips. Its name gets a number if the name was taken |
| C4 | | Copy a sound file clip; add an audio track in scene 2, select it, Ctrl+V | The clip lands with its waveform drawn |
| C5 | | Select a clip in scene 1 and press Ctrl+D; then Ctrl+V in scene 2 | Ctrl+D duplicates in scene 1. Scene 2 still pastes what Ctrl+C last copied |
| T1 | The clip tooltip (S16, with 0.0.47's changes) | Rest the pointer on a clip for half a second | A small box: what the clip is, when it plays, where it is from |
| T2 | | Give a clip Loops 2 and Speed 1.5, rest on it | **Speed** and **Loops** each on their own line |
| T3 | | Rest on a clip near the window's right edge | The text stays inside the box's frame |
| T4 | | Rest on a very narrow clip, then on a transition | The narrow clip's box also has its name. The box goes when the pointer leaves or presses |
| N1 | Number boxes (0.0.45, from S11) | Select a clip and type 1 into **In (s)** | It is taken, with no "Please enter a valid value" tooltip |
| N2 | | With the box focused, press the up and down arrow keys | The value steps by a frame |
| P1 | The + on an EDGEbuilder scene (0.0.49) | Rest the pointer on an EDGEbuilder scene's row in the Library or Project view | The tooltip says the + makes a scene that plays where this EDGEbuilder scene is in the world, and that Remove Set frees it |
| P2 | | Click the **+** and read the name box | It says this fixes where the scene plays, not in front of V or at a pin |
| P3 | | Make the scene, click an empty part of the timeline, read **Set** in the inspector | The note says the scene has no place of its own and no viewpoint, and that Remove Set frees it |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-08 | The owner, in the F5 window on 0.0.48: "V1-V6 all pass." Then, on 0.0.49: "C1-C5 all pass", and the owner also ran step 9 of [Copy and paste across scenes](#copy-and-paste-across-scenes): in a scene just opened the first track shows as selected, and Ctrl+V did not paste until the track was clicked. Read by Claude as the page not having the keyboard until its first click (the selection was there; the keys did not reach it): 0.0.50 puts the keyboard on the timeline when a scene opens and when its tab comes to the front, unless a box of the page has it (`takeKeys` in `webview/editor.ts`, the host's `focus` message). Then, on 0.0.50: "Step 9 works now on first open and T1 to T4, N1, N2, P1 to P3 all pass." So every step of part 2 has passed with the owner, S16 with it (T1 to T4), and 0.0.50's fix is seen |

### Test B: Cast and animations

| Spot | Feature | Do | Expect | From |
|---|---|---|---|---|
| S3 | The game's animations | Open the **Animations** view, **Read the Game**. When the status bar's count is done, open **Game** down to an animation file and open it. Search `sit chair` | About 14,000 files in folders; a file opens to its animations with their lengths; the search lists animations with both words | Part 1, 1 to 4; part 2, 1 to 3 |
| S4 | The actor picker | Click the Actor lane's head, **Choose Actor...**, type `judy`, pick Judy Álvarez and an appearance. On a second Actor track choose **V (the player), feminine body** | The track takes the actor's name and the inspector shows Record, Appearance and Rig (`woman_base`). V needs no appearance; V is not offered on the other track | Part 1, 6, 7, 10, 11 |
| S5 | Animations on a track | Select Judy's track, turn on **Only What Fits the Selected Actor**, click the **+** on an animation. On the clip set Speed to 2, then Loops to 3. Add a second clip right after it, then set the first one's Loops to 9 | The clip lands at the playhead, as long as the animation, and is selected. It gets half as long, then three times that, with marks where it starts again. Loops 9 is refused with a message and the box goes back to 3 | Part 2, 4, 5, 9; the fix of 0.0.8 |
| S6 | The rig rule | **Change Actor...** on Judy's track to a man. Then save, close and reopen the scene | Every clip is hatched red and the inspector says Unfit and why; nothing is removed. Reopened, it is the same | Part 2, 13, 16 |
| S7 | A made animation | Run `node tools/made-anim-sample.mjs`, click **Refresh** in the Animations view, click the **+** on `Sample wave`. Then run it with `--remove` | In the **Animations** view, above **Game**, a row named **Library** with `Sample wave`, 2.40 s, under it (this is not the separate **Library** view, which is empty until scenes can be kept in the Library, a later phase; and with a search or a filter on, the view is a flat list with no such row). The clip `sample_wave` lands on the track as a made animation. After the remove and a Refresh the row is gone and the clip stays. (From 0.0.41 `Sample wave` is in the **Library** view, under **Animations**, and the Animations view has no Library row) | Part 3, 1 to 3, 6 |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-07 | The owner, on 0.0.38: S3 to S6 all work. S7 open: `Sample wave` showed in the Animations view; the owner looked for it in the **Library** view, which is not built, and did not see where "a Library group" is. S7's words were at fault (they did not say the group is a row in the Animations view); reworded the same day. **Later that day the owner: "I see the Library row now ... So it works."** It had been hidden because S5 leaves **Only What Fits the Selected Actor** on, and a filter makes the view a flat list. S7 counts as passed; the **+** and the remove were not named one by one. From it: the owner questions a Library row and a Project row inside Animations when there is a Library view (see CLAUDE.md, 2026-12-07) |

### Test C: Preview, transitions and sequences

| Spot | Feature | Do | Expect | From |
|---|---|---|---|---|
| S8 | The 3D preview | Open the scene of S4 to S6 with Judy's track set back to Judy. Drag the playhead through her clips, then press Space. Select V's track and set **Turn (°)** to 180. Drag in the view, then click **Frame** | Two grey bodies stand side by side above the timeline; V's has no head and the line says it stands in for your V. Judy takes the pose under the playhead and plays in time. V turns round. The view orbits, and Frame fits both | D3, 2 to 8, 12 |
| S9 | Transitions | In the scene of S8, give Judy two clips end to end. Put the playhead near the join, **Add Transition**. Drag the playhead through it, then play. Set **Method** to Inertial and play again. Then drag the transition a little to the left, so that it starts before the second clip does and still lies over the join. Then drag it right away from the join, onto the middle of a clip | The body moves from one clip into the other with no jump, with both methods; say which looks better. Lying over the join but not starting on it, the transition has a short yellow bar at its left end, and the inspector says **Preview only** (the game makes its own join where the second clip starts). Right away from the join it is dimmed and the inspector says it joins nothing | D4a, 3 to 8 |
| S10 | Sequences | In the scene of S9, select Judy's two clips and click **Save as Sequence**; name it and keep the clips. Give a second actor track another woman, select it, and click the **+** on the sequence in the Desk. Play. Double-click the block | The Desk lists the sequence under **Sequences**. One block lands on the second track and that actor plays the same movement. The sequence opens in its own tab with one lane and a grey base body | D4b, 2 to 4, 7 |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-07 | The owner, on 0.0.38: "S8-S10 all work". S9's last part open: the owner dragged the transition off the join and saw no yellow bar and no Preview only. S9's words were at fault: "off the second clip's start" read as "away from the join", where the transition joins nothing (dimmed, and the inspector says so); the yellow bar and Preview only come when it still lies over the join and starts somewhere else. Reworded the same day. **Later that day the owner, with the transition a little off the join: "I see the yellow bar and Preview only now, S9 passes." Test C passed** |

### Test D: Sets and what the game will not match

| Spot | Feature | Do | Expect | From |
|---|---|---|---|---|
| S11 | What the game will not match | Select one of Judy's clips, type 1 in **In (s)** and press Enter (on 0.0.38 to 0.0.44 the box may then show a tooltip "Please enter a valid value": it is the browser's and the value is taken all the same; gone from 0.0.45) | The box keeps 1 and the clip gets shorter. **In the game**, near the top of the inspector, says the game starts the clip from its beginning. | [D5b](#d5b-the-cue-sheet) |
| S12 | Sets | With an EDGEbuilder scene that has people saved in your EDGE Library: open the **Sets** view and click the **+** on it (on 0.0.38, as installed; from 0.0.41 the EDGEbuilder scene is in the **Library** view under **EDGEbuilder scenes**, and the Sets view lists it once the new scene plays on it) | A scene opens with a track for each person, their bodies standing in the preview as the set has them, and grey boxes for its props. | [D5a](#d5a-sets) |
| S15 | Pins in the editor | It needs a pin file, so run it after Test G (the scene then has pins), or with a pin set of yours saved in the game's Pins window. Use a scene with no set (S11's, not S12's: a scene on a set plays where the set is and has no place box). Open it in VS Code and click an empty part of the timeline, so that nothing is selected. At the bottom of the inspector, under **Pins**, click **Choose Pins...** and pick a file. A box **The scene's place** then appears under Pins: set it to a pin. Select an actor's track and set **At pin** to another | The Pins section lists the pins. The pins stand in the 3D preview as yellow posts with their names, and the actor's body stands at its pin. The inspector's Right and Forward are the pin's place from the scene's origin | [DR3 Pins in the editor](#dr3-pins-in-the-editor) |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-08 | The owner, in the F5 window (the repo's build: 0.0.44, then 0.0.45 after a reload; not the installed 0.0.38). S11: typing 1 in In (s) gave the tooltip "Please enter a valid value" (the browser's: the box's step was one frame, 1/30 s, and 1 is not a whole count of it as the browser reckons; the value is taken all the same); 0.0.45 takes it away. S15: the owner did not see The scene's place (the scene with pins, "Person Scene", was on a set, which has no place box; 0.0.45 says so there), then did not see At pin (it is in a track's inspector under Turn, and a person placed by a set has none); done in the scene "Spot", with no set. The owner had not expected the **+** on an EDGEbuilder scene to fix where the scene plays. Both steps reworded. **The owner: "Test D all pass now."** From it the owner asked for copy and paste across scenes' tabs: [Copy and paste across scenes](#copy-and-paste-across-scenes), 0.0.46 |

### Test E: EDGEdirector in the game: play

Written for EDGEdirector 0.0.29 with the game app 0.6.0; run it on the current build (0.0.38 with the game app 0.7.3 on 2026-12-04). The in-game test of D5c, D5d and DR1, run with EDGEdirector's window. **With the builds on the owner's PC (0.0.38 and 0.7.3) E12 and E14 read as written below.** With 0.0.40 and the game app 0.8.0 (built 2026-12-07, not installed there; they need REDnode 0.70.0 or later) VS Code reaches the game through REDnode: at E12 the first **Play in Game** opens REDnode's **Editor request** window in the game, naming the tool EDGEdirector and the mod EDGEdirector; click **Allow** and the scene plays, and the next play asks nothing; say what the window says and how long VS Code waited. At E14 the line in VS Code changes within about 2 s. It answers D5's questions G1 to G7. Say what you see at each step; the Director's own record of the play is `%LOCALAPPDATA%\EDGEdirector\play\state.json` (each jump's lateness in ms is under `late`).

**Before Tests E to I:** REDnode 0.67.2 or later with REDbridge and Codeware. EDGEdirector in the game: in the EDGEdirector folder run `npm run build`, then `npm run director-zip -- --draft`, and install `dist/EDGEdirector-app-<version>-draft.zip` with EDGEdeck or Vortex. On the owner's PC the game app 0.7.3 is in the game since 2026-12-04 (`red4ext\plugins\REDnode\apps\edgedirector`, copied by Claude at the owner's word), so there nothing is installed first; the scene "Test E" on the Desk (Judy and Panam, each with two clips and a transition, no sequence block) serves where the scene of Test C is asked for. The game running with a save loaded, V standing somewhere open, outside combat. On the Desk, the scene of Test C, saved: two actors (two different people of the game, not V), each with two animation clips joined by a transition, and one of them with a sequence block; the first actor at Right -1 and the second at Right 1, both Turn 180.

| Step | Do | Expect, and say |
|---|---|---|
| E1 | In the game press F10, open the Mod Manager, switch **EDGEdirector** on, allow **bridge** and **archives**, and pin it to the launcher | Its window opens at the right. **Scenes** lists the Desk's scenes, the last changed first. The line at the bottom reads Ready and the game app's version (0.7.3 on 2026-12-04) |
| E2 | Click the scene of Test C | Its name, "in front of V", a strip with a lane for each track and the clips' names, and under **In the game** what the game will not match. Say how the window sits over the game, and whether its size suits watching a scene |
| E3 | Press **Play** | The line reads Writing 2 workspots (the first time about half a minute), Spawning, Starting the cast, Playing. Two people stand about 3 m in front of V and play. **G1:** are they at their marks, and in time with each other and with the playhead on the strip? **G7:** how long from the click to the first movement? |
| E4 | The same play, at its start | **G2:** does either person show a T pose before the scene starts? |
| E5 | Look at where they stand and face | **G3:** is the first actor on V's left and the second on V's right, and do both face V? If not, say how they stand |
| E6 | Watch each join, and the same join in VS Code's preview | **G4:** how does the game's blend look against the preview's Blend and Inertial? |
| E7 | While it plays, drag the playhead on the strip's ruler to the middle. Then press **Start Again** | Both people go to the clips of that moment at once and play on from there; the time follows. Start Again: they go to their first clips; nobody is removed or spawned |
| E8 | Switch **Loop** on and let the scene end | The scene starts again by itself, with the same people. Switch Loop off: at the next end the line says the scene has ended and the cast holds its last pose; each person stands still in the last pose of their last clip, and the playhead stays at the strip's right edge |
| E8b | (0.6.0) While it plays press **Pause**; then **Resume** | Pause: everybody holds still mid-movement, the playhead stops, the button reads Resume and the line reads Paused. Resume: they move on from where they were, in time with the playhead. Say whether anyone jumps or starts their clip again |
| E8c | (0.6.0) Drag the bar under the strip down and up; with more lanes than fit, scroll the lanes | The strip gets taller and shorter, and the lanes scroll inside it. The size is kept when the window is opened again |
| E9 | Under **Cast**, look at the rows; click one; press **Go There** on the other | Each actor with the clip they play now and their distance from V. The clicked actor has a pin with their name over them in the world, and their lane's name is lit. Go There puts V in front of that actor, facing them (say where V lands) |
| E10 | In VS Code, make one clip shorter: drag its end edge to the left, so it stops before its animation is over, and slide the clip after it left until it starts where the shortened one ends (no gap between them). Give any other clip Loops 2. Save. In the game press **Stop**, look at the strip, press **Play** | After Stop the strip shows the changed clips within a few seconds. **G5:** does the short clip end where the next begins, and does the repeated one repeat, as in the preview? **G7:** how long is the wait this time? |
| E11 | Press **Stop**, then **Play** | **G6:** is everybody gone after Stop, and does the second play start clean, with two people only? |
| E12 | In VS Code click **Play in Game**, then **Play Anyway** | The scene plays as from the window. VS Code's playhead runs; the Director's line reads Playing (from VS Code), and its list marks the scene In the game. **Stop in Game** in VS Code removes the people |
| E13 | Open a scene made on a set near V (D5a), with clips on its people, and press **Play** | The header reads "on" and the set's name. The set's props and its other people appear where the set has them, and the directed people play at their places. **Stop** removes all of it |
| E14 | While a scene plays from VS Code, switch **EDGEdirector** off in the Mod Manager | Its people are gone. In VS Code, within about 7 s, the line says the player stopped and the button reads Play in Game |
| E15 | (0.0.48, the game app 0.9.0) In VS Code, in a scene in front of V with two actors, click an empty part of the timeline and under **Viewpoint** set Forward to 2 (the pink mark moves in front of the actors, who are now behind it). Save. In the game look somewhere open and press **Play** | Nobody is in front of V: both people are behind V, about 2 m back. Turn round: they stand as the preview shows them from the viewpoint. Say where they are |
| E16 | (0.0.48, the game app 0.9.0) Set the viewpoint back to Forward -3 and its Turn to 90. Save, and press **Play** | The people are 3 m away on V's right side, not ahead: V looks along the viewpoint's turn, to the scene's left, so the scene's Forward is on V's right. Say where they are |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-11-20 | **Partly run, by the owner, on the game app 0.5.0 with REDnode 0.68.1** (the first time anything of EDGEdirector ran in the game; Claude read the Director's log, its window's text and `state.json` through REDnode's tools beside it). The scene was "Test E", made by Claude on the Desk: Judy and Panam, each with two clips and a transition, at Right -1 and Right 1, Turn 180. **E1 pass:** the Director started cleanly and its window listed the Desk's two scenes. **E2 pass** by the window's text (the strip, "in front of V", two notes). **E3 pass:** the first Play failed at once with "Allow EDGEdirector to use REDbridge in the Mod Manager first" (the permission was not allowed yet); the second wrote 2 workspots in 2 s, spawned 2 people in 2 s, and played; from click to playing 5 s (**G7**), not the half minute expected. All four jumps landed, 3 to 9 ms late. The playhead moved through the scene (**G1**, in part: timing against the playhead was not judged closely). **E5 pass (G3):** Judy stood on V's left and Panam on V's right. Facing was not judged: Panam's clip gets up off the ground, so she did not look at V. **Not answered yet:** E4 (a T pose at the start, G2), E6 (the blend at the joins, G4). E7 to E14 not run. REDnode refreshed what V wears when the workspots were swapped in (its log says so): to be asked whether it was seen |
| 2 | 2026-12-08 | **Going on, by the owner, on the game app 0.7.3**, with the scene "Spot" of Tests A to D (Judy, a V track and an Aldecaldos woman; by the play folder's record 20.3 s, Loop on, no notes), not "Test E". **E4 (G2):** "There is a brief T pose before the scene starts but it looks like it gets interrupted when the scene starts playing so it wasn't a full T pose." **E5 (G3):** "They face away from V." That is as built for this scene, not a fault: Judy and the Aldecaldos woman have no Turn typed in, and Turn 0 faces Forward, the way V faces; Turn 180 faces V (round 1's scene "Test E" had 180). Whether left and right were right was not said. From it the owner proposed a default view for a scene (where V stands and looks, so a scene started in front of V lines up with it and people can spawn behind V): put back to the owner as a viewpoint, not agreed yet. **E6 (G4):** "Blend looks fine." **E7:** "Worked fine." **E1 to E3:** "worked fine" again. **E8, E8c, E9, E11:** work. **E8b, a fault:** at Pause the playhead stops but the people go on moving for a bit before they stop; at Resume the playhead goes on but the people do not go on from where they were: they start moving again only at their next clip change. The log (`red4ext\logs\rednode-mods.log`) has the hold and the release of both people at each Pause and Resume, and the game reading a dilation of 1 each time, so the calls are made and the game's time dilation on one person does not hold and release a workspot's clip as wanted. Not fixed: it needs a way to hold a person in a workspot that REDnode has measured. **E10:** to be tested more; the owner wanted the clip's tooltip to say the loops (it said "How: 2 loops", and its text ran out of its frame on another track's clip, so it was hard to read): 0.0.47 has **Speed** and **Loops** as their own lines and a frame that is no longer squeezed at the window's right edge. **E12 not run:** the F5 window's extension (0.0.46) found the game app 0.7.3 too old, as a mixed pair does. E1 to E11 were run in the app's own window, whose play code is the same in 0.7.3 and 0.8.0, so they stand. The owner had tried the prep's `director-zip` without `--draft` (it stops: the changelog has no 0.8.0 section, as meant for a release) and asked for the current build in EDGEdeck: the draft zip of the game app 0.8.0 is added there as "EDGEdirector app 0.8.0 (test)", on, not deployed. E10, E12, E13, E14 open; E15 and E16 (the viewpoint, 0.0.48 with the game app 0.9.0) not run |
| 3 | 2026-12-28 | **By script by the EDGEweb session in the owner's game, at the owner's handing over (the game app 0.12.1): E10, E13, E15 and E16 as expected; E12 and E14 not run yet**, since they wait on the owner's Allow in REDnode's Editor request window (each step is under "Sitting 2 by script" below). E15: both stand 2.2 m behind V with their backs to V, as the viewpoint asks; E16: both 3.2 m away on V's right. E13's set had no props, so props on a set are not covered. Seen with it: at the scene's end an actor is held in the first pose of their last clip, not the last (the hold is REDnode #68's fault); the first play waits 11 to 12 s, later ones 3 s; a request window nobody answers closes after 5 minutes, and VS Code then wrongly said "You denied EDGEdirector" (mended in 0.0.80) |
| 4 | 2026-12-28 | **By script by the EDGEweb session, after the owner pressed Allow in the game (17:03 to 17:11, the extension 0.0.79): E12 and E14 as expected.** E12: REDnode's window is titled "A tool asks to call a mod" (the step calls it Editor request) and names EDGEdirector as tool and mod; VS Code waited about 33 s the first time, the owner's click included, and about 3 s the second, with no new Allow; the playhead ran with the game, the app's line had "(from VS Code)", and Stop in Game removed the people in under 2 s. E14: the app was closed through REDnode, not with the Mod Manager's own switch: the people gone at once, the game stayed up, VS Code read "The player stopped: its people are gone from the game" and Play in Game within about 2 s; opened again, no new Allow. **So every step of Test E has run. All are as expected but E8b (Pause and Resume, REDnode #68).** Not covered: props on a set (E13's set had none) |
| Not a round: seen while a picture was taken | 2026-12-20 | **By the EDGEweb session, through REDnode's click tool in the owner's game, with the owner's leave for pictures** (game 2.51, REDnode 0.101.5, the game app 0.11.1, REDbridge 0.24.0; the scene "Pins Picture", a copy of "Test E"). It answers no step. The game app's first play on game 2.51: Writing 2 workspots, the swap in 135 ms, Spawning, Starting the cast, Playing after 6 s, ended at 8.8 s, Start Again three times, Stop removed the cast; no yellow note, no refusal, no T pose seen (first looked at some seconds in). Judy stood at V's left and Panam at the right. **To settle: Judy has Turn 180 in that scene, which is meant to face V, and she stood squarely with her back to V** (a frame from before V moved; V then stepped straight back with no turn). Panam's facing did not read. The spawn's turn follows the same rule as EDGEanim's, whose people face V, so the cause may be the clip (`call_police_090`, a crowd reaction, may carry a turn of its own) and not the mark: **in E15, say which way each person faces, and try an actor with a plain standing clip and Turn 180.** The log's repeated "held ... the game reads 1" lines are the old pause route (E8b). An actor chosen on the strip showed no pin over them: the owner's REDnode Pins window has "Hide all" on |
| 2, what followed | 2026-12-08 | The owner's word the same day: file E8b with REDnode, and build the viewpoint as recommended. **E8b** is REDnode #68 (a hold for a person in a workspot clip that lets them go on in place; EDGEdirector's Pause and Resume stay as they are until it has a measured way). **The viewpoint** is built as 0.0.48 with the game app 0.9.0 (docs/design.md, "The viewpoint"): steps E15 and E16 are new, and a new actor now faces V, which is what E5 lacked. **E10** was reworded at the owner's question: "trim one clip short" meant the clip's end edge dragged left with the next clip slid up against it, no gap. **In EDGEdeck:** the owner had deployed the 0.8.0 test build; "EDGEdirector app 0.9.0 (test)" is added and on, 0.8.0 is off, not deployed by Claude. The F5 window on 0.0.48 needs the game app 0.9.0 for Play in Game |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| The strip is squashed: the lanes are too low, and the strip should be resizable with the lanes scrolling inside it | 0.6.0: lanes 30 px high; a bar under the strip changes its height (kept between visits), and the lanes scroll inside. Step E8c. Seen only in a plain browser |
| The playhead disappeared at the scene's end | 0.6.0: it stays one pixel inside the strip's right edge. It was drawn just outside the strip, which cuts off what is outside |
| At the end the people went into a loop: they did not stop | As built until then: each clip in the game loops, and the last one looped until Stop. 0.6.0: an actor is held still a moment (0.05 s) before their last clip's end, by the game's own time dilation on that one person (`SetIndividualTimeDilation`), so they keep that pose. **Unverified in the game**: step E8 |
| A Pause button that reads Resume when pressed would be useful | 0.6.0: **Pause** holds everybody still the same way and stops the cues; **Resume** goes on from there. Step E8b. Unverified in the game |
| The first Play fails when the bridge permission is not allowed | As meant, and the line says what to do. The wiki's install page says to allow both permissions first |

### Test F: EDGEdirector in the game: adjust

EDGEdirector 0.0.26 with the game app 0.4.0. The in-game test of DR2. Go on from Test E, with its scene open in EDGEdirector's window, and the same scene open and saved in VS Code beside the game.

**Known before the first run (REDnode's scene spike, 2026-11-27):** `world.move` moves nobody who is playing a workspot. So in F2, F3 and F10 expect the actor to stay where they are while the scene plays; the numbers and the scene's file still change, and the next Play has them. F7 (moved while stopped) is not touched by this. The player is to be changed to stop, move and play again once REDnode has tried that route. REDnode tried it on 2026-11-30: the person stayed in place after the stop too, so Adjust on a playing actor waits for a move from REDnode that holds.

**Changed with REDnode 0.88.0 or later (in the released 0.97.0; read on 2026-12-14 on REDnode #50 and in its docs/world.md, "world.move on a person: results"):** `world.move` on a person a package spawned now leaves the workspot, moves them with the AI's own teleport and plays the workspot again; it passed in the game on 2026-12-07 with REDnode's own spike, each move taking 1.5 to 6 s. The game app calls `world.move` as it always did, so with that REDnode F2, F3, F10 and G6 are expected to move the actor as their steps say, after a wait of some seconds, with the clip starting again and perhaps a brief T pose. **Unverified with the game app itself.** With an older REDnode the limit above holds.

| Step | Do | Expect, and say |
|---|---|---|
| F1 | Press **Play**. Click the first actor's name at the left of the strip | Their lane's name is lit, a pin with their name is over them in the world, and **Adjust** shows their name with Right, Forward and Turn |
| F2 | Walk V a few steps to one side and turn. Press **Move to V** | The actor stands where V stands, facing as V faces, and plays on. Say whether they move at once, whether the clip goes on or starts again, and whether they stand on the ground |
| F3 | Press **Left**, **Right**, **Forward**, **Back**, then **Turn +15** and **Turn -15** | Each press moves the actor 10 cm, or turns them 15 degrees, at once. The numbers in Adjust follow. Say which way Left and Forward go, as V first saw the scene |
| F4 | Look at VS Code | The scene there has the new mark: select the actor's track, and the inspector's Right, Forward and Turn are the Director's numbers; the body in the preview stands there. Ctrl+Z in VS Code takes the last change back (say whether it does) |
| F5 | In the game press **The Scene Is Here** | Nobody moves. The header reads "at" with three numbers, and **In Front of V** appears beside it |
| F6 | Press **Stop**, walk V 20 m away, press **Play** | The scene plays at the spot it had, not in front of V. **Go There** on an actor brings V to it |
| F7 | Stopped, walk V to a new spot, choose an actor and press **Move to V**; then **Play** | The mark changes with nobody in the game, and the actor then plays at that spot |
| F8 | In VS Code move a clip and do not save. Look at the Director | Within a few seconds a yellow box says the scene has unsaved changes in VS Code; the Adjust buttons and The Scene Is Here are off; **Play** still plays, with the scene as it was last saved (the box says so) |
| F9 | Save in VS Code | The yellow box goes within a few seconds and the buttons are on again |
| F10 | While it plays press **In Front of V** | The cast moves to stand in front of V, and the header reads "in front of V" |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-28 | **By script by the EDGEweb session in the owner's game, at the owner's handing over: F1 to F10 as expected** (the game app 0.12.1, REDnode 0.105.1; each step is under "Sitting 2 by script" below). A person who is playing does move and plays on, within 1 mm of the mark, on the ground, with no T pose in the pictures: so Adjust's route holds with the game app. To know: a Move to V or a nudge takes about 10 s (REDnode's move), not 1.5 to 6 s, and quick presses give one move to the last mark; In Front of V took 8 to 13 s; the unsaved box is red in the owner's REDnode theme, not yellow |

### Test G: EDGEdirector in the game: pins

EDGEdirector 0.0.26 with the game app 0.4.0. The in-game test of DR3's first part. Go on from Test F, with the scene open in EDGEdirector's window and nothing playing. Test F's note holds here too: in G6 the playing actor moves only with REDnode 0.88.0 or later, after a wait of some seconds; with an older REDnode they stay until the next Play.

| Step | Do | Expect, and say |
|---|---|---|
| G1 | Walk V to a spot. Under **Pins** type a name and press **Drop a Pin Here** (or Enter) | The pin is listed with 0 m, and stands in the world with its name over it, as REDnode's pins do. Say whether typing in the box also moves V or opens anything in the game |
| G2 | Walk away and drop a second pin under another name | Two pins, each with its distance from V, which follows V as V walks |
| G3 | Press **Scene Here** on the first pin | The header reads "at the pin" and its name; the pin's row names "the scene" |
| G4 | Click an actor's name on the strip, then press that actor's **Here** on the second pin | Adjust shows the mark with "at the pin" and its name; the pin's row names the actor |
| G5 | Press **Play** | The scene plays at the first pin, with that actor standing on the second pin |
| G6 | While it plays, walk V somewhere else and press **Drop Again** on the second pin | The pin in the world moves to V, and the actor moves there at once and plays on |
| G7 | Press **Go There** on the first pin | V stands at that pin |
| G8 | Open REDnode's own **Pins** window. Then press **Stop**, go back to **Scenes** in EDGEdirector | Say whether the scene's pins are listed in REDnode's Pins window, and under what name. Back at Scenes, the scene's pins are gone from the world |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-28 | **By script by the EDGEweb session in the owner's game: G1 to G8 as expected** (each step is under "Sitting 2 by script" below; G6: the pin moved at once and the actor after about 10 s, within 1 mm). **Left for the owner, two things in G1:** whether typing the pin's name on a real keyboard also moves V (scripted typing does not), and how a pin looks in the world (the owner's REDnode Pins window has Hide all on, so none was drawn) |
| 2 | 2026-12-29 | **G1 again, by the EDGEweb session's run in the owner's game with Hide all off: as expected, so all eight steps of Test G are: passed.** A pin named "Yard wasd" was dropped with Enter: it listed with 0 m, and after V walked back it stood in the world as a glowing pole where V had stood, with its name and distance over it. Typing did not move V. The typing was by script, not on the owner's keyboard; EDGEweb's reason that it holds for a keyboard too: REDnode refuses game keys while its F10 windows are open. A small note, not a fault: the pin in the world read 9 m while the app's row read 8.1 m. The pin was removed again. Its report, not seen here; in the page's `handoffs/DR11-G-r1` |

### Test H: Weather

EDGEdirector 0.0.28 with the game app 0.5.0. D6a, in the editor and then in the game. The game needs REDnode 0.67.2 or later. Use the scene of Test C. **On game 2.51 the weather calls were off until REDnode 0.98.1 (2026-12-15), which has them again (REDnode's changelog, read on 2026-12-28; the owner's game has 0.105.3): H4 to H8 are ready to run** and on the Current Tests page since that day.

| Step | Do | Expect, and say |
|---|---|---|
| H1 | In VS Code open the scene, **Add Track**, Weather. Try to add a second Weather track | One Weather lane. The second is refused with a message |
| H2 | Add a clip to the Weather lane from 2 s, about 6 s long. Select it and choose **Rain** under **Weather**; set **Blend (s)** to 3 | The list has the game's weathers by plain name. The clip reads Rain on the lane. Under **In the game** it says the change starts at the clip's start and that the weather goes back at its end |
| H3 | Drag the playhead through the clip | Inside the clip the view is tinted grey and the line over it starts with "Weather: Rain"; outside, neither |
| H4 | Save. In the game, in EDGEdirector, open the scene | The strip has the Weather lane with the Rain clip, lit |
| H5 | Press **Play** and watch the sky | At 2 s the weather starts to change to rain. Say how long the change takes, and whether it looks like the game's own rain |
| H6 | Let it play past the clip's end | At 8 s the weather starts back to what it was before the scene, over about 10 s |
| H7 | Press **Start Again**; when it rains press **Stop** | The weather goes back after Stop too |
| H8 | In VS Code add a second weather clip right after the first, with **Sunny**; save; play in the game | Rain turns to sun at the join, with no going back between them, and the weather goes back after the second clip |
| H9 | (0.0.51, in the editor) With the Rain clip's **Blend (s)** at 3, play through its start and its end. Then give clips Fog, Heavy clouds, Sandstorm and Sunny in turn | The tint comes in over 3 s (the line reads "Weather: Rain, coming in" until it is full) and after the clip goes out over about 10 s ("Weather: Rain, going back"). Rain is blue-grey, fog pale and even, cloud plain grey, sand a heavy grey-brown, sun a light warm yellow. No rain is drawn. (The game's list has no weather named Storm in 2.51, so the darker storm tint shows only for a name typed by hand.) Look: can you tell rain from fog now? Look: can you tell a sandstorm from a sunny day now? By script on 2026-12-08 (EDGEweb, 0.0.51): as expected, the share rising to 1 over 3 s and falling over 10 s; Sandstorm and Sunny looked nearly the same brown, which 0.0.52 changes; a weather clip that ends at the scene's end leaves the tint full, since play stops there. Rerun on 0.0.52 (EDGEweb, 2026-12-09): Sandstorm and Sunny no longer look the same to the script's eye; pictured for the owner's Look. **The owner's Looks (2026-12-09, on the Overnight Results page, from EDGEweb's pictures of 0.0.52; relayed by EDGEweb): rain against fog, "Looks good"; sandstorm against sunny, "They look the same. Maybe we need a "sun" global illumination or light source? That can be visible or not visible."** So the first Look passes and the second fails. **0.0.53** gives the preview a sun: a sunny state shows it in the sky (upper right) and lights the bodies bright and warm; every other state hides it and dims the light in its own colour (`state().sun` is 1 under Sunny and 0 under Sandstorm; `state().light` 2.2 and 0.5). Seen in a headless browser with the harness. **Retake by script on 0.0.53 (EDGEweb, 2026-12-09, at `6177569`):** as expected: Sandstorm `sun` 0, `light` 0.5, tint sand; Sunny `sun` 1, `light` 2.2, tint warm. The script's own reading of its picture: the sun and the ground under it tell the two apart at once; the body looks nearly the same grey in both. The picture is on the Overnight Results page for the owner's Look. **The owner's Look on the retake (2026-12-12, relayed by EDGEweb): "It's better yes."** The Look passes. The same day the owner answered the tooltip's Look of 0.0.47 ("The tooltip sits clear of the clip and is easy to read. Right?"): "Yes" |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-08 | **The editor half, by the owner, in the F5 window on 0.0.50 (the game cannot run: it was updated to 2.51): "H1-H3 all pass."** The owner's notes on H3: the preview's weather jumps to rain at the clip's start with no blend, and it looks like fog, with no rain. Both are as built (a name and a tint; rain, fog, cloud and storm share the grey tint; the Blend goes to the game only). Built at the owner's yes the same day as 0.0.51 (`skyAt` in `src/weather.ts`; the tint set by `webview/preview.ts`, `state().sky`): the tint fades in over the clip's Blend and out after its end, and rain, storm, fog and cloud each have a tint. Step H9; seen in a headless browser, not run in VS Code. H4 to H8, in the game, not run |
| 2 | 2026-12-28 | **The half in the game, by the EDGEweb session's run in the owner's game (the game app 0.12.1, REDnode 0.105.3, game 2.51): H4 to H8 as expected, the pictures looked at. Passed**, under the owner's rule of that day that EDGEweb's runs pass tests (EDGEweb's CLAUDE.md). H4: the lane lit. H5: the rain came in over about 4 to 5 s though the clip asks for 3 s (half changed at 5.0 s, full by 6.7 s), and went back from 8 s. H6: Stop gave the weather back within 5 s and let go of the hold by 11 s. H7 and H8: Rain to Sunny at the join with no step back, then the weather from before. One limit: the weather clips were written by script into three scenes of EDGEweb's own on the Desk (removed again), not made in VS Code. Its report, not seen here; the results are in the page's `handoffs/DR12-H-r1` |

### Test I: Sound

EDGEdirector 0.0.33 with the game app 0.7.0. D6b, in the editor and then in the game. Use the scene of Test C, and a sound file of your own a few seconds long (WAV, OGG, MP3 or FLAC; a spoken line shows the timing best).

| Step | Do | Expect, and say |
|---|---|---|
| I1 | In VS Code open the scene, **Add Track**, Audio. Select the new track and click **Add Sound File**; pick your file | A clip as long as the file lands at the playhead, with the file's waveform drawn in it. The file is now in an `audio` folder beside the scene's file |
| I2 | Put the playhead before the clip and press Space | The sound is heard when the playhead reaches the clip, in time with the actors. Say whether it starts on time |
| I3 | Drag the clip's start edge to the right by about a second, and play again | The waveform loses its first second, and the sound starts a second into the file |
| I4 | Select the clip, set **Fade out (s)** to 1 and **Follows** to Dialogue volume, and play | The sound dies away over its last second |
| I5 | Click **Add Game Sound** and pick a sound (with EDGEwave installed it is a list to search; else type a name such as `ui_menu_onpress`). Click **Hear** | A second clip, hatched, that says it is silent here. With EDGEwave, Hear plays one recording |
| I6 | Save. In the game, in EDGEdirector, open the scene | The strip has the Audio lane with both clips, lit |
| I7 | Press **Play** | Your file is heard at its clip, from the point you trimmed it to, and fades out. Say whether it is in time with the actors, and whether the game's Dialogue volume slider changes it. Say whether the game sound is heard at its clip |
| I8 | While the file plays press **Pause**, then **Resume** | The sound stops with the actors and goes on from where the scene stands. Say how clean the join is |
| I9 | Play again and press **Stop** while the file plays; then drag the playhead into the file's clip | Stop fades the sound out. From the playhead the sound starts part way in |
| I10 | (0.0.51, in the editor, with EDGEwave installed) Put the playhead before the game sound's clip and press Space. Then press Space while it sounds | The game sound is heard when the playhead reaches its clip's start: one recording, from its start. It stops at the clip's end, and when play stops. Say how late it starts, if it is late. Started part way into the clip, it is not heard. (0.0.52) The EDGEdirector output channel has a line for each: "Preview: the game sound ... is played through EDGEwave" and "Preview: the game sound is stopped", or why it was not played. By script on 2026-12-08 (EDGEweb, 0.0.51, EDGEwave's main): the page's side as expected (`state().events`), no message and no error with or without EDGEwave; the host's two requests could not be read by the script, which the output lines are for. Rerun on 0.0.52 (EDGEweb, 2026-12-09): the lines read as expected: played 13 ms after the playhead reached the clip's start, stopped 17 ms after its end; stopped at Space; no line when started part way in; without EDGEwave one "not played: EDGEwave is not installed" line and no error. On the session's very first play the two lines were a second apart for a 2 s clip, which fits EDGEwave's first play taking about a second to start. Nobody listened: that is the owner's I10 |
| I11 | (0.0.83, in the editor, with EDGEwave installed) Reload the window, open a scene that has a game sound, wait some seconds, and play from before its clip | The EDGEdirector output channel has "Preview: EDGEwave is made ready for the scene's game sounds" soon after the scene opens, and the first game sound comes within about half a second of its clip's start, not seconds late. In a fresh profile, where EDGEwave first builds its list of events, it is heard at all |
| I12 | (0.0.84, in the editor, with an EDGEwave that has `prepareEvent`: its main at `0eb4428` or its 0.6.0) In a fresh profile open a scene with a game sound on a clip 1 s long, wait some seconds, and play. Then add a second game sound of another name on a 1 s clip, wait, and play | Both short clips are heard, the first time each is played. A game sound EDGEwave cannot play in the editor (a music cue) has one output line "is not played here: EDGEwave has no recording of it to play in VS Code" soon after the scene opens, and none at play time |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-08 | **The editor half, by the owner, in the F5 window on 0.0.50: "I1 to I5 pass."** The owner listened, which no scripted round could: a sound file is heard in the preview, and Hear plays. The owner asked for the game sound to be heard when the preview plays, not silent ("It doesn't have to be positional"): built as 0.0.51 through EDGEwave's `playEvent({ show: false })` and `stopSound()`, step I10, not run in VS Code. I6 to I9, in the game, not run |
| 2 | 2026-12-28 | By script by the EDGEweb session in the owner's game: **I6 as expected** (the Audio lane with its clips, lit; the app reported no error while the sounds played). **I7 to I10 are the owner's: they need ears** |
| 3 | 2026-12-29 | **I10 as expected, by the EDGEweb session's run, measured and not heard: passed.** EDGEdirector 0.0.82 (`bf77d3f`) in EDGEkit with its built-in EDGEwave, a scene with the game sound `ui_menu_loop_01_start` at 3 to 6 s and 8 to 9 s; the output level of EDGEwave's player process was read every 20 ms against the page's playhead; nothing was recorded. Later plays: the sound 0.20 and 0.27 s after the playhead reached the clip's start (0.11 and 0.19 s with another event), silence 0.20 s after the clip's end, and 0.03 s after Space while it sounds; started part way in (4.2 s): silent, as written. **A finding: the first game sound is late.** After a window reload it came 2.36 s after the clip's start; the first ever in a fresh profile, while EDGEwave builds its events list, was never heard (played and stopped were logged together 1.6 s after the clip had ended). **0.0.83** gets EDGEwave ready when a scene with a game sound opens (step I11, not run; asked of EDGEwave as its #19, a `warmUp()` call). I7 to I9, in the game, are still the owner's ears; EDGEweb means to measure them with REDnode's sound trace when the owner has reconnected REDnode in its session |
| 4 | 2026-12-29 | **I11 on 0.0.83 (`39334c9`), by the EDGEweb session's run, measured as for I10: better, not as expected yet.** The first sound is heard in every case now, a fresh profile included, but still later than half a second: 1.64 s after its clip's start in a fresh profile with EDGEkit just started (0.0.82: never heard); 0.71 s with the events list deleted and the window reloaded; 0.80 s after a window reload with the list there (0.0.82: 2.36 s). The "made ready" line came each time, seconds before the play. Seen once and not explained: in the first case the second clip (1 s long, at 8 s) gave no sound, though the channel has "is played" and "is stopped" for it in the same second; in the other two rounds it came 0.26 s after its start. **I11 stays open: it needs EDGEwave's `warmUp()` (its #19), which warms the player too**; EDGEweb runs it again when an EDGEwave with it is there |
| 5 | 2026-12-29 | **I11 again on 0.0.83 with EDGEwave's main at `4b80945`, which has `warmUp()`, by the EDGEweb session's run: still not as expected.** The first sound came 0.57 to 0.84 s after its clip's start after a reload, and 1.58 s with EDGEkit just started. EDGEweb's finding: the rest is in EDGEwave's player, which does not open the sound device until its first sound; it sent EDGEwave's session the cause and a small fix, and runs I11 again on EDGEwave's next build. Nothing is needed in EDGEdirector. **The silent clip came again, once more only with EDGEkit just started:** clip 1 at 3 to 6 s and clip 2 at 8 to 9 s, the same event; the output has played at 18:37:52, stopped at 18:37:55, played at 18:37:57, stopped at 18:37:57, and clip 2 made no sound; after a reload it sounds. Since it is the same event as clip 1, a first fetch of the sound is not the cause. EDGEwave's session has it |
| 6 | 2026-12-29, 13:43 to 13:51 | **I11 and I12 as expected, by the EDGEweb session's run on 0.0.84 (`9a43894`) with EDGEwave's main at `1072e84` (`warmUp()` that opens the sound device, and `prepareEvent`; for EDGEwave 0.6.0, not released): passed, measured and not heard.** I11, first sound after its clip's start: 0.40 s with EDGEkit just started and the events list deleted (it was 1.58 to 1.64 s), and the second, 1 s clip was heard, 0.33 s after its start (silent the last two times); after a window reload, twice: 0.36 and 0.45 s, the second clip 0.34 and 0.38 s; the "made ready" line within about 2 s of the start each time. I12, EDGEkit just started and the events list deleted (the profile was used before): `ui_menu_loop_01_start` on a 1 s clip, its first play, heard from 0.50 s after the clip's start for 0.9 s; `ui_loot_money` added with Add Game Sound and played about 8 s later, heard 0.19 s after its start; `mus_arcade_shooter_START`: one line "is not played here: EDGEwave has no recording of it to play in VS Code" a second after the ready line, and none at play time. A small thing from it, mended in 0.0.85 (not run): at the end of that cue's clip the channel said "the game sound is stopped" though nothing was playing. **With EDGEwave 0.5.0, the released one, the first sound is as late as rounds 4 and 5 say** |
| 7 | 2026-12-29, 15:44 to 15:46 | **I7, I8 and I9 as expected, by the EDGEweb session's run in the owner's game, measured with REDnode's sound trace and not heard (the game app 0.12.1, REDnode 0.106.1, game 2.51): passed. With them every step of Test I has passed.** I7: the sound file starts at its clip and from its trim point, fades over the last second, 5.09 s for a 5 s clip; the game sound `ui_menu_loop_01_start` was posted at its clip, at 9 s. I8: Pause stops the sound and Resume goes on from the same point (2.89 s and 2.20 s). I9: Stop fades it in about 0.3 s; from the playhead at 4.3 s the file starts 2.3 s in and plays 2.69 s. Not tried: whether the game's Dialogue volume slider changes the file's loudness (asked in I7). Its report, not seen here; in the page's `handoffs/DR13-I-r1` |
| 6, the quick look at 0.0.85 | 2026-12-29, 13:53 | **As expected, by the EDGEweb session's run** (0.0.85 at `a6df4d8` with EDGEwave's main at `1072e84`): one play of a scene with three game sounds; the two that play each have one "is played" and one "is stopped" line, and both sounded; the music cue's clip passed with no "is stopped" line, only its one "is not played here" line from when the scene opened |

### Test J: The camera spike

EDGEdirector camera spike 0.1.0 (`spikes/camera-spike`, a small REDnode package of its own; not EDGEdirector, and not part of a release). It comes before D6c Camera is built, and answers what the plan asks: does the view cut cleanly, what does the lens do at a cut, what can V do during a shot, and what is V's view when the package is ended with its camera on. It does not need Tests E to I first. Needs REDnode 0.70.0 or later. Claude copies the package into the game when you ask (in the owner's game since 2026-12-04, as `apps\edgedirector-camera-spike`); then open **EDGEdirector camera spike (D6c)** from REDnode's list. Load a save on open ground, with room around V. Each button writes what it did to the window's log; the answers wanted are what you see.

| Step | Do | Say |
|---|---|---|
| J1 | **Make the cameras**, then **Cut to camera A** | Whether the view cuts at once to a camera 4 m in front of V looking back at V; whether V is in the picture, and has a head; whether the HUD stays |
| J2 | **Back to V** | Whether V's own view is back at once and the right way up |
| J3 | **Cut to camera A**, then **Move A to V's right**, then **Move A in front, tilted down** | Whether each move is a clean jump in one frame or a slide; whether the tilt looks down |
| J4 | **Cut to camera B** | Whether the view cuts from A to B (3 m ahead and 3 m to V's right) with no frame of V's own view between |
| J5 | **Cut to camera A**, then **A: lens 25**, **A: lens 80**, **A: lens 50** | Whether the lens jumps or eases, and over how long |
| J6 | **Back to V, then cut to A with lens 25**; then **From B, cut to A with lens 80**. Turn the toggle off and press both again | Whether the lens is right from the cut's first frame or drifts, with the lens set before the camera goes on, and after |
| J7 | **Cut to camera A**, press **Watch 10 s**, and try to walk, turn, shoot and open the menu | What V can do, and what the view does meanwhile |
| J8 | Still on camera A: **Scene tier 3**, **Watch 10 s** and try to walk; the same with **Scene tier 4** and **5**; then **Tier back** | At which tier V can no longer walk or look, what happens to the HUD and to the view, and whether **Tier back** gives everything back |
| J9 | **Back to V**, then **To A over 2 s**, **To B over 2 s**, **Back to V over 2 s** | Whether a blend time moves the view between the two over 2 s, or cuts, or does something else |
| J10 | **Cut to camera A**, then turn the package off in REDnode's Mod Manager | What the view is with the package gone. If V has no view: turn the package on, press **Back to V**; if that fails, load the save, and say so |
| J11 | **Remove everything** | The cameras are gone, the view is V's, the tier is as before |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-28 | **Run by script by the EDGEweb session in the owner's game (12:01 to 12:07), J1 to J11, every step answered.** The owner loaded the save and allowed the test session; nobody judged by eye how the glides feel. Game 2.51, REDnode 0.105.1, Codeware 1.23.0, the spike 0.1.0 as deployed. The buttons were pressed with REDnode's `window_input`, keys with `game_input`, the view read with `game_image` (bursts 15 to 60 ms apart) and `GetActiveCameraWorldTransform`. The answers are in the table below; they are EDGEweb's report, not seen by this session |

| Step | Answer (round 1, by script) |
|---|---|
| J1 | The view cuts to A: on A in the first picture, at most about 0.1 s after the press. V is in the picture, **without a head**. Subtitles stay on camera A; the rest of the HUD was not on screen in V's own view either, so nothing more is known of it |
| J2 | V's view is back in the first picture (about 0.1 s), the right way up |
| J3 | A clean jump: two pictures 33 ms apart show the old place, then the new one whole. The tilt looks down |
| J4 | On B in the first picture. No frame of V's view was seen; the first picture is about 0.1 s after the press, so a single frame is not excluded |
| J5 | The lens jumps, no easing: 25, 80 and 50 each read their value at the first read and hold it for 1.5 s |
| J6 | Set **before** the camera goes on: the lens is right in the first picture and at 50 ms. Set **after**: one picture of the new shot with the old lens (80 for 25), right by 50 ms. So the lens is set before the camera goes on |
| J7 | V walks (about 5 m), turns, jumps, draws a weapon and opens the pause menu; the camera stays where it is, so V can leave the shot. Shooting was measured at tiers 4 and 5 (the ammo went down by one each); at tier 1 it is likely, not measured |
| J8 | **Tiers 3, 4 and 5 hold V in no way:** the same 5 m walk and the same turn at each, shots at 4 and 5. At tier 5 the crosshair is gone in V's view, and Tier back brings it back. The view does not change. So the blackboard's scene tier alone does not hold V during a scene |
| J9 | To A over 2 s and To B over 2 s glide (V to A swings round the side). **Back to V over 2 s is wrong, 2 of 2:** the view flies off some 195 m along a straight line towards the world's 0, 0, 0 and returns. The cause, from one extra check: the spike's `backToV` calls `Deactivate` on both cameras first. From B, V's `GetFPPCameraComponent().Activate(2, false)` alone glides straight from B to V and ends on V (1 of 1). So a blend to V must not deactivate the old camera first; when to deactivate it afterwards was not tried |
| J10 | With the package switched off while camera A is on: V's view is back by itself, the right way up, both cameras are gone from the world, and V turns. Nothing to rescue, so no REDnode request for it |
| J11 | Remove everything: "2 cameras removed; scene tier 4 -> 1", V's view, none of the spike's entities left |

What this means for D6c is in [its plan](d6-audio-camera-weather.html), "What the spike found". Test J is answered; how a glide looks to the eye is left for D6c's own test, when shots move.

### Test K: Spoken lines

EDGEdirector 0.0.58 with the game app 0.11.0 (LN4 of [the lines plan](lines.html)). It needs: REDnode 0.92.3 or later and ArchiveXL in the game; the game app 0.11.0, whose download puts `edgedirector_lines.archive` and its `.archive.xl` into the game's `archive\pc\mod`; a save loaded after that install; and, in VS Code, EDGEquest with its speaking scene writer. The scene: Judy on a track with an animation of 20 s or more, a line lane with two of her lines 8 s apart, the first at 3 s; a second actor with an animation and one line of their own between Judy's two. Save it, and see in the output channel that the lines' scenes were written.

After a round of this test, say on REDnode #69 whether `scenes.play` with the game's own lines covers what EDGEdirector needs, so REDnode can close it or hear what is missing (REDnode's ask of 2026-12-13).

| Step | Do | Say |
|---|---|---|
| K1 | Load a save outdoors, open the game app, open the scene and press **Play** | Whether the window's notes say the scene speaks lines, and whether anything says the lines are left out (and why) |
| K2 | Watch Judy at 3 s | Whether she says the line: her voice, her lips moving, the subtitle. Whether her body goes on with its animation meanwhile |
| K3 | Watch the second actor's line, then Judy's second | Whether each is said by the right person, at about the right moment (a second early or late is worth saying) |
| K4 | Walk round the speaker while a line is said | Whether the voice comes from them or sounds flat at V |
| K5 | Press **Start Again** when the scene has ended (Play is off then; Stop and then Play does the same) | Whether the lines are said again, with no wait at the start |
| K6 | Press **Stop** while a line is being said | The window reads "Waiting for a line to end", and the cast goes when the line has ended. Say whether the game stayed up |
| K7 | In VS Code, delete Judy's first line, add another of her lines in its place, and save. Play again from the game app | Whether the new line is said, with no reload of the save. The window reads "Swapping the lines in" for a moment |
| K8 | Press **Play in Game** in VS Code | The same scene plays with its lines, started from VS Code |
| K9 | Turn **Loop** on and let the scene go round twice | Whether the lines are said on each round; whether a note says a line was left out |
| K12 | (the game app 0.12.2) Play a scene where an actor's second line starts 4 to 4.5 s after the end of their first (the editor marks it too soon), and let it go round on **Loop** some times; do something that makes the game hitch while the first line runs | The second line is said every time, at most a second and a half late, and no note says it was left out. With 0.12.1 it was left out whenever the first line's scene ended a moment late |
| K10 | Move a line so that it starts within 3 s of the same actor's line before it (from 0.0.86: within 4.5 s; the editor marks it), save and play | What the game does with the second line: the window should note that it was left out |
| K11 | Save the game first. Then, with a scene playing and a line being said, close the game app's window (reworded on 2026-12-28, for REDnode 0.105.3 with #79's mend, which is in the owner's game; the step crashed the game before it) | The speaker stays until the line has ended (30 s at most), then goes; the game stays up. Then open the app and play again: say whether it still speaks |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-28 | By script by the EDGEweb session in the owner's game (handed over by the owner from the Current Tests page): **K1 to K3, K5 to K7, K9 and K10 as expected by what can be seen** (subtitles of the right person at the right time, the face moving, the body going on, the swap with no reload, Stop waiting for a line's end; each step is under "Sitting 2 by script" below). **The owner's: the voices and whether the lips fit them (K2 to K4).** K8 waits on the owner's Allow in the game. Small things: Play is greyed after a scene's end (Start Again, or Stop then Play, plays it again: K5's words are changed); K10's note names the time the line's scene starts, 1 s before the line. **K11 failed: the game crashed (1 of 1, 13:47:21).** About 2.5 s into Judy's first line the app window's own Close was clicked; REDnode's log has "Closed edgedirector", then "Removed 2 entities edgedirector spawned (the package stopped)", then "The game has exited"; the game's report is an access violation with no stack. Likely cause, not proven: a package's people are removed at once when the package stops, so a line's scene loses its speaker mid-line; the game app waits for a line's end only where it removes people itself (Stop, a seek, the loop), and gets no notice of its own end. Switching the app off in the Mod Manager or a hot reload mid-line would likely do the same: not tried. Asked as REDnode #79. Until a mend: do not close or switch off the game app while a line is being said |
| 3, the voices' timing | 2026-12-29, 15:44 to 15:46 | **K3 as expected, and K2's timing, by the EDGEweb session's run with REDnode's sound trace** (the game app 0.12.1, REDnode 0.106.1): the game's voice event `vo_matrix` was posted at exactly 3.0, 7.2 and 11.0 s, one for each line of "EDGEweb Test Lines"; the faces, the subtitles and the right persons were seen on 2026-12-28. **Left for the owner, since it cannot be measured from outside the game: whether the lips fit the voice (in K2) and whether a voice comes from its speaker's place (K4)** |
| 4, the lips | 2026-12-29, 18:56 to 19:00 | **K2 as expected, by the EDGEweb session's run, measured in the running game: passed** (the game app 0.12.1, REDnode 0.106.3, "EDGEweb Test Lines" on Loop). One reading of the jaw bone (`mid_J_jaw_JNT`) for each line and loop, at 22 different moments, timed from the voice event's post, against the jaw's curve in each line's own lip sync clip: a correlation of 0.98 with no shift, 0.99 at best, with the lips 0.02 s after the voice, for Judy and for Panam. **So only K4 is left for the owner: whether a voice comes from where its speaker stands.** **A finding, not a failure of the step: a short freeze of the game while a line runs makes the same actor's next line drop out.** Each reading held the game thread for about 0.21 s; with one such freeze during Judy's first line, her second line at 11 s was left out in 7 of 8 loops ("the line before it had not ended in the game"); with heavier reading both first lines also answered "did not end in the game as expected: timeout"; two loops with no reading, and a fresh Play, said all six lines on time. So after a hitch `scenes.play` answers seconds late or by its timeout. Asked as REDnode #81; it may also be the cause of the 4.57 s line that "ran about 11 s" (K8's row) |
| 4, what followed: the cause of the dropped line | 2026-12-29, 19:06 to 19:08 | **EDGEweb measured it, and the cause is EDGEdirector's own, not REDnode's.** Six loops of "EDGEweb Test Lines", the line's done fact read every 0.15 s and watched at once, one 0.24 s freeze in Judy's first line in loops 2, 4 and 6. With no freeze the fact was set 7.67 to 7.69 s after the scene's start, which left 0.23 to 0.25 s before her next line's scene was to start, and the line was said each time; with the freeze it was set at 7.85 to 7.87 s, and the next line was left out in two loops of three. REDnode's watch fired in the same moment as the read, every time: nothing is late or lost there. A line's scene is 1 s of lead, the line, and 3 s of hold, and a freeze makes it end later by about the freeze's own length. So the editor's rule was too short: it asked for 3 s after a line, and the game needs 4 (the hold, and the next scene's lead). The "timeout" notes came only with EDGEweb's dense reading and are no finding. **Mended in 0.0.86 with the game app 0.12.2, unit tested, not run in the game:** the editor asks for 4.5 s between an actor's lines, and in the game a line that comes while the last one still holds its speaker waits for it, up to 1.5 s, and is said that much late (step K12). REDnode #81 is corrected: nothing is asked of REDnode but what it offered |
| 6, K4 | 2027-01-02 | **K4 as expected, by the owner's ears, typed in EDGEdirector's session: "Yes, a voice always comes from where a speaker stands." So every step of Test K has passed, and with it every step of the owner's tests in the game that was open** |
| 5, K12 | 2026-12-29, 23:03 (EDGEweb's date) | **K12 as expected, by the EDGEweb session's run in the owner's game with the game app 0.12.2 (the test zip) and REDnode 0.106.3: passed.** "EDGEweb Test Lines" on Loop, six rounds, with a hitch of 383, 239 and 216 ms put into rounds 2, 4 and 6 right after Judy's first line. All 18 lines were said, each voice's start read from the game's own sound events; on 0.12.1 two of 18 were dropped, both in hitched rounds. The gaps between lines in calm rounds: 4.2 and 3.8 s; in the hitched rounds the latest line came 0.6 s late, well inside the 1.5 s. No "left out" note in the window or the log; the editor's own "Too soon for the game" warning for that line stays, as built. After Stop the cast was removed. **Of Test K only K4 is left, the owner's ears** |
| 2, K11 again | 2026-12-28, 21:45 | **K11 as expected, by the EDGEweb session's run in the owner's game with REDnode 0.105.3 (#79's mend) and the game app 0.12.1: passed.** The app's window was closed at about 4 s of "EDGEweb Test Lines", with Judy's subtitle on. Panam was gone in the first picture; Judy stood and finished the line, the subtitle left with it, and she was gone about 10 s after the close. The game stayed up, with no crash report. The app opened again and Play pressed: Panam's line and Judy's second came at their times. Not done: loading the save afterwards. **So of Test K only the owner's ears are left: K2 to K4.** Seen on the side, for the game app's next build: after a scene's end, Start Again noted "A line of Judy at 10 s was left out: the line before it had not ended in the game", though in the first play both came |
| 1, what followed | 2026-12-28 | **K8 as expected** (EDGEweb, by script after the owner's Allow, 17:03 to 17:11): "Swapping the lines in", playing about 5 s after the press in VS Code, Judy's subtitle at her line, seen twice. Her second line was left out in that scene, rightly: the first line still ran. **A finding with it: a line that is 4.57 s long in the editor ran about 11 s in the game, so the editor gave no warning that the next line, at 11 s, would be left out** (a line's scene lasts its lead, the line and the hold, and the line's own length in the game can differ from the editor's: to look at). So K1 to K3 and K5 to K10 are as expected by what can be seen; **K11 failed**; the owner's are the voices and the lips' fit, K2 to K4, for which EDGEweb left the scene "EDGEweb Test Lines" on the owner's Desk. EDGEweb's word: REDnode mends #79 in its 0.105.2 |

### Test L: Made animations in the game

EDGEdirector 0.0.63 with the game app 0.12.1 ([the plan](made-animations-in-the-game.html), MA5). It needs: the game app 0.12.1 in the game; REDnode 0.92.3 or later; REDcode with a project open that has a clip you made for a man or a woman of the game (Make, or EDGEanim), about 5 s or longer. In VS Code: a scene in front of V with one actor whose rig the clip is for (a medic for a man's clip), and on their track one of the game's animations, then your clip, joined by a transition, then a game animation again. Save it, and see in the output channel that the made clip's game file was copied and packed.

| Step | Do | Say |
|---|---|---|
| L1 | In VS Code select your clip and read **In the game** in the inspector | It no longer says the clip is left out. With nothing to warn of, the inspector has no **In the game** line for the clip at all |
| L2 | In the game, open the game app, open the scene and press **Play** | The window reads "Swapping the made animations in" for a moment. Say whether the actor plays the game's clip, then yours, then the game's again, and how each change looks (a T pose, a jump, a blend) |
| L3 | Press **Start Again** when it has ended (Play is off then; Stop and then Play does the same) | The same, with no swap this time |
| L4 | In REDcode change the clip so that the change is easy to see (the timeline: raise an arm, or trim it), and keep it. In EDGEdirector press **Play in Game** | Say whether the changed clip plays, with no reload of the save |
| L5 | In VS Code put the clip into the Library (REDcode's Add to Library), close the REDcode project, and add the Library's clip to a second scene with the same actor. Save. Close VS Code. In the game open that scene from the game app and press **Play** | Say whether the clip plays with VS Code closed |
| L6 | With REDcode's project also packed and in the game (REDcode's Pack and Play on the same project), play the first scene again | Say whether anything differs: the same clip is then in two archives |
| L7 | Give the scene a second actor of the other body (a woman, when the clip is a man's), put your clip on their track, and look at the clip | The clip is marked unfit, and in the game that actor does not play it |
| L8 | Press **Stop**, then load the save | The actor is gone, and the game is as before |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2026-12-28 | The EDGEweb session, by script in the owner's game | **Under way; no made clip has played in the game yet.** L1 and L8 as expected. In L2 and L5 the made clip did not play, and the cause was EDGEweb's own test project (its `.anims` was a copy of another clip, so the animation's name was not in the file), not EDGEdirector; L2, L3, L5 and L7 are being run again with the right file. L4 waits on the owner's Allow in the game; L6 is the owner's (it packs a mod into the game). Shown by the mishap: a made clip whose name is not in its `.anims` plays nothing and nothing says so. Each step is under "Sitting 2 by script" below |
| 2 | 2026-12-28 | The EDGEweb session, by script in the owner's game, with the right clip file (16:43 to 16:46, the game app 0.12.1, the extension 0.0.79) | **L2, L3, L5 and L7 as expected: a made clip plays in the game.** L2: "Swapping the made animations in" for under a second (a reload of 169 ms), then the game's clip, the made one (she pumps her right fist), and the game's again; the first join is a blend of about half a second, the jumps are 2 to 15 ms late, no T pose. L3: no swap at Stop and Play or at Start Again. L5: with VS Code closed the Library's clip plays. L7: Judy plays the made clip and the man keeps to the game's. **With round 1: L1 to L3, L5, L7 and L8 as expected. Open: L4 (the owner's Allow in the game) and L6 (the owner's)** |
| 3 | 2026-12-28 | The EDGEweb session, by script in the owner's game, after the owner's Allow (17:03 to 17:11, the extension 0.0.79) | **L4 as expected:** the clip trimmed from 4.97 s to 2 s in REDcode, then Play in Game: "Made clips: 1 ... copied and packed", "Swapping the made animations in", no save load; the packed archive's `.anims` has the same md5 as the project's file, and the right hand's height (read from the bones) goes up and down about every 2 s from 3 s to 8 s. **So L1 to L5, L7 and L8 are as expected; open is L6, the owner's** (REDcode's Pack and Play writes a mod into the game) |
| 4 | 2026-12-29 | The EDGEweb session's run in the owner's game (the extension 0.0.82, the game app 0.12.1, REDnode 0.105.3) | **L6 as expected: nothing differs with the clip in two archives.** The scene (the game's clip, the made clip, the game's clip) was played without and then with REDcode's packed project in the game: the same pose at 5.5 s, and the clips change at the same places. One limit, EDGEweb's own word: the project was packed by REDcode's Pack and Play, but its swap waits for the owner's Allow, which EDGEweb does not press; it put that same packed file in with its granted test session's `archives_reload`. So the two archives at once are tested; REDcode's own swap is not. **All eight steps of Test L are as expected by EDGEweb's runs: passed.** Its report, not seen here; the result is in the page's `handoffs/DR23-L-r1` |

### Test M: Camera shots in the game

EDGEdirector 0.0.87 with the game app 0.13.0 ([the plan](d6c-camera.html), C6). The game app 0.13.0 is in the owner's game since 2026-12-30 (EDGEweb's deploy through EDGEdeck, at the owner's word to it). It needs: the game with REDnode 0.70.0 or later and Codeware; in VS Code a scene in front of V with one actor who plays a clip of 20 s or more (or several), and a camera track with: Shot 1 from 2 s to 6 s, a wide view of the actor from the side; Shot 2 from 6 s to 10 s, close on the actor's face (Aims: at the actor), with **Glide in** 0; a gap from 10 s to 13 s; Shot 3 from 13 s to 18 s from behind the viewpoint looking at the actor, with **Glide in** 2 and **Lens** 30. Save. Stand V on open, level ground. If V is ever left with no view, switch the game app off in REDnode's Mod Manager: the view comes back by itself.

| Step | Do | Say |
|---|---|---|
| M1 | Open the scene in the game app and press **Play**. Do not touch the mouse | The view is V's own until 2 s, then cuts to Shot 1. Say whether the cut is clean (no frame from somewhere else, no wrong lens for a moment) |
| M2 | Watch 6 s | The view cuts from Shot 1 to Shot 2. Say whether the actor's face is in the middle of the picture |
| M3 | Watch 10 s | The view is V's own again, at once. Say whether it came back clean, and the right way up |
| M4 | Watch 13 s to 15 s | The view glides from V's eyes to Shot 3 over about 2 s. Say how the glide looks (a straight move, a curve, a jump), and whether the lens narrows on the way or at once |
| M5 | During Shot 3, look at where V stands | V is in the picture, with no head. Say what of V shows |
| M6 | Compare Shot 1 in the game with **Through the Camera** in the editor at 3 s | Say whether the two frame the actor alike: the same amount of the body, the same room at the sides. This says whether the lens number means the same in both |
| M7 | Play again, and during Shot 1 walk V forward and turn | V walks and turns, and the view stays the shot's. Say what the game's HUD shows under a shot (the minimap, the crosshair, quest text) |
| M8 | During a shot press **Pause**, wait, then **Resume** | The shot stays on through both, with no flicker |
| M9 | During a shot press **Stop** | The view is V's own at once, and the cast is gone |
| M10 | Switch **Loop** on and press **Play**; watch two rounds | Each round has the same cuts at the same times |
| M11 | In VS Code press **Play in Game** on the same scene | The same as M1 to M4 |
| M12 | Press **Stop**, then load the save | The view is V's, and nothing of the scene is left |
| M13 | (0.0.89, where the lens is the angle over the picture's height) Make Shot 1 again from the view with **Lens** 60, and a second shot of the actor with **Lens** 25. Compare each in the game with **Through the Camera** at a moment inside it | The actor fills the same share of the picture's height in both, for both lenses |
| M14 | (0.0.89) Read **In the game** on Shot 3, the one that glides in from V's view | A line says the glide starts from V's own eyes and passes through V's body |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2026-12-30 | The EDGEweb session, by script in the owner's game (13:30 to 13:39; the game app 0.13.0, deployed through EDGEdeck at the owner's word to EDGEweb, the extension 0.0.88, REDnode 0.106.3, game 2.51; the scene in EDGEweb's own test project) | **11 of 12 as expected; M6 not.** M1 to M3: clean cuts; at 6 s the cut fell between two frames 19 ms apart; V's view came back the right way up each time, and is the same before a play and after Stop. M4: one smooth move with no jump, the lens narrowing on the way; **it starts through V's own body: about 0.5 s in, V's jacket fills the bottom of the picture.** M5: V's back, arms and suit show, no head. **M6: the lens does not mean the same in both.** Shot 1 at 60°, at 3 s: Judy is 34.4% of the picture's height in the game and 63.8% in the editor, which fits the game taking the number as the angle over the height where the editor took it across a 16:9 width (60 across is 36 over the height). All three shots looked wider in the game than in the editor. Worked out from two pictures of one lens. M7: V moved with real keys (a step left and a turn) and the shot stayed put; no game HUD showed in any picture, in V's own view either, so what a shot does to the HUD is not known; REDnode's pins and bottom bar stay on during a shot. M8: the shot holds through Pause and Resume, no flicker; **the actor is not frozen at Pause** (she took out her phone within 5 s, and her legs changed pose): the known fault of Pause, REDnode #68. M9, M12: V's view in the first picture after Stop, the actor gone within 1.5 s, nothing left after the load. M10: the same cuts at the same scene times; a round takes about 24.4 s for a 24 s scene. M11: as M1 to M4, with no Allow asked (EDGEweb's session covers it). The app's yellow notes were the two expected (the glide is the game's own blend; V's place is in the shot's frame). **0.0.89** takes the lens as the angle over the height in the editor (the game app is unchanged, 0.13.0), and says on a glide from V's view that it passes through V's body: steps M13 and M14, not run |
| 2 | 2026-12-30 | The EDGEweb session, by script in the owner's game (14:13 to 14:16; the extension 0.0.89 from its VSIX, the game app 0.13.0) | **M13 and M14 as expected, so every step of Test M has passed, with M6 mended.** M13: two fresh shots from the same place, 4.5 m to the actor's side at 0.9 m, aimed at her at 0.9 m, the lens typed in the inspector. The actor's share of the picture's height, editor against game: Lens 60: 33.6% and 33.4%; Lens 25: 89.5% and 90.2%. So the lens means the same in both, for two lenses. M14: **In the game** on the gliding shot has the line about the glide starting from V's own eyes; the same line stands in Play in Game's question. Seen beside it, left for now: Play in Game's question listed "V's place is in this shot's frame" twice, once for each shot, without saying which shot. Loop was left off in the game app (a play from the editor had set it on) |

### Test N: Moving shots in the game

EDGEdirector 0.0.97 with the game app 0.14.2 ([the plan](moving-shots.html)). The game app 0.14.2 is in the owner's game since 2026-12-31 (EDGEweb's deploy through EDGEdeck at 07:03, at the owner's word to it), so the test is ready; a script can run it once the owner allows its session in the game. N1 to N4 are the plan's trial (MS1): they say whether the game app may go on moving the camera itself, or whether REDnode must be asked for a call. It needs a scene in front of V with one actor who plays a clip of 15 s or more, and a camera track with: Shot 1 from 1 s to 6 s, beside the actor at eye height, with one key at 4 s that is 4 m further along, looking at the same spot (a travel past the actor); Shot 2 from 6 s to 11 s that aims at the actor, with a key at 4 s that is 3 m closer with **Lens** 20 (a push in). Save. Stand V on open, level ground.

| Step | Do | Say |
|---|---|---|
| N1 | Open the scene in the game app and press **Play**. Watch Shot 1 | The camera travels past the actor for 3 s (it starts at 1 s and arrives at 5 s) and holds. **Say how the move looks: smooth, or in steps you can see, or with hitches** |
| N2 | Read the app's log (REDnode's logs) after the shot | A line "The shot at 1 s moved in N steps, ... ms apart on average, ... ms at worst". Give the three numbers, and the game's frames a second at the time |
| N3 | Watch Shot 2 | The camera pushes in on the actor and the lens narrows on the way; the actor stays in the middle. Say how it looks, and give its log line |
| N4 | Play again with something heavy going on in the game (a busy street behind the actor, or the photo mode's worst weather) | Say whether the move is worse, and give the log lines |
| N5 | Compare Shot 1 at 1 s, 3 s and 5 s in the game with **Through the Camera** at the same moments | The frames match at the start and the end; say how far apart they are in the middle |
| N6 | During Shot 1's move press **Pause**, wait, then **Resume** | The camera holds still at Pause and goes on from there, arriving at the key at its time |
| N7 | Press on the seconds above the strip (the ruler), over Shot 1 at about 3 s. A press on the shot's own bar does nothing | The view cuts to where the camera is at that moment, and goes on moving from there |
| N8 | Give Shot 2 a **Glide in** of 1 s, save, and play | The view glides from Shot 1's last place into Shot 2 while Shot 2 is already moving. Say whether it looks right |
| N9 | Press **Stop** during a move | The view is V's own at once; nothing keeps moving |
| N10 | In VS Code press **Play in Game** on the same scene | The same as N1 and N3 |
| N12 | (0.0.95) A made clip with a camera keyed in REDcode, on an actor, with **Shot from the Clip** pressed. Play it | The camera moves around the actor as it did around the body in REDcode's Shot view, in time with the clip. Say how the two compare |
| N13 | (0.0.97) Give that clip **In (s)** 1, press Shot from the Clip again, and play | The shot's **In the game** warned that the two are out of step. Say what is seen: the body starting from the clip's beginning while the camera is a second ahead |
| N11 | (0.0.93) On a scene on a set with a path drawn in EDGEbuilder (P at several places, the camera turned at each): a shot with **Travels** that path, **Looks** As the path's points face. Play it | The camera travels the path as EDGEbuilder's **Fly along** does: the same line, the same looks. Say how the two compare, and how the move looks |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2026-12-31 | The EDGEweb session, by script in the owner's game (09:31 to 09:44; the game app 0.14.2, the extension 0.0.97, REDnode 0.107.1; its own scenes) | **All 13 steps as expected.** The trial, N1 to N4, as steps / average ms / worst ms. A calm street at 62 frames a second: Shot 1 198 / 20.1 / 76 and 213 / 18.7 / 109; Shot 2 206 / 19.4 / 84 and 193 / 20.9 / 81. Toxic rain at 57 frames a second: Shot 1 225 / 17.1 / 97 and 236 / 16.9 / 61; Shot 2 221 / 17.9 / 55. The path's travel (N11): 188 / 21.0 / 99. Shot from the Clip (N12): 193 / 20.6 / 68. **So the camera takes about 50 steps a second where the game draws 62 frames, with one or two gaps of 50 to 110 ms (3 to 6 frames) in every move.** Judged from the log and still pictures, not from a film: whether the eye sees it is open. Step 13 of "Shot from the Clip" (the out-of-step line) was seen as written too, and Aims is gone from a shot that follows its clip. To mend or reword: N7 as written did nothing (only the seconds above the strip seek; reworded); one start in about ten stalled about 2 s, on the first play after a weather change (Shot 1's line then had 143 steps over 2.5 s of its 4 s; the view joined late, at the right place for its time), and `startedAt` in `state.json` is written once and then corrected by about a second at the first cue; a scene played from VS Code whose set the app cannot find by itself shows the app's red line "the scene cannot play on it" while it plays on it, with Start Again grey; "could not write state.json: EPERM ... rename" once, while a reader had the file open; a set's path is listed as 'The set's "path_1" is not in the game: unknown kind "path"'. These five are for the game app's next build |
| 2 | 2026-12-31 to 2027-01-01 | The EDGEweb session, by script in the owner's game (23:53 to 00:03; the game app 0.14.3, deployed at 22:01 under the owner's yes for test builds to EDGEweb, the extension 0.0.98, REDnode 0.107.4) | **Everything asked ran as expected.** The four mends in the real game: no "cannot play" line while a scene plays from the editor, Start Again on; the load line names no path; "could not write state.json" never in the log. **The stalled start did not come again:** six starts in a row of a scene with rain and a moving shot, each 3.20 to 3.27 s after the press (the first about 13 s, with the workspot written and swapped first), `startedAt` not moved 7 s later; seven more starts of a scene without weather, no stall. A press on a clip's bar in the app's strip during a moving shot, three in one play: the view cut at once to the middle of that shot and the move went on; on an actor's bar where no shot is, back to V's view; the scene landed 0.15 to 0.3 s before the place pressed, which is the play's start lead. Play in the app after a Stop starts at the playhead, not at 0. Shot from the Clip with the clip whole at normal speed: at 2 s and 4 s the game's picture and the editor's Through the Camera show the same pose, side, size and place in the frame (2 s: head at 11% and feet at 86% of the height in the game, 12 and 87 in the preview; 4 s: 19 and 94 against 17 and 94). **The move's steps were coarser than in round 1:** with rain 119 to 123 steps over 5 s, 32.0 to 33.2 ms apart, the worst 56 to 65 ms; without rain 28.9 to 30.6 ms, the worst 47 to 75 ms (round 1 had 17 to 21 ms on REDnode 0.107.1, elsewhere in the city). So about 30 to 35 camera steps a second this time |

### Test O: V as an actor

EDGEdirector 0.0.100 with the game app 0.15.0 ([the plan](v-as-an-actor.html), VA5). **Ready since 2027-01-01, 10:27: the game app 0.15.0 is in the owner's game** (EDGEweb's deploy through EDGEdeck, at the owner's yes to it; 0.14.3 switched off), with the extension 0.0.101. It needs REDnode 0.81.0 or later, and a scene in front of V with two people who have clips over 12 s, and V's track (the body of the V in the save) with two of the game's animations for V's skeleton: one from 2 s to 5 s and one from 7 s to 10 s. Save. Stand V on open, level ground, with no weapon drawn.

| Step | Do | Say |
|---|---|---|
| O1 | Open the scene in the game app and press **Play**. Until 2 s, walk a step | V walks as usual: the scene does not hold V before V's first clip |
| O2 | At 2 s | V's first clip starts: the view moves as the clip moves V. The window's line ends "The scene holds V: Stop gives V back". **Say whether a T pose or a jolt shows at the start** |
| O3 | From 2 s to 10 s try to walk, to draw a weapon, and to look round | V does not walk and draws nothing; looking round works |
| O4 | From 5 s to 7 s, the gap | V stays held. **Say what V does: holds the first clip's last pose, or plays it again** |
| O5 | At 7 s | V's second clip starts. **Say how the join looks through V's eyes** |
| O6 | At 10 s | V is given back: V walks again, and the window's line no longer says the scene holds V. The others play on to the end |
| O7 | Play again and press **Stop** at about 3 s | V is free at once, and the cast is removed |
| O8 | Play again, and at about 3 s switch the app off in REDnode's Mod Manager | V is free (REDnode gives V back when a package stops). Switch the app on again |
| O9 | In VS Code press **Play in Game** on the same scene | The same as O1 to O6; the tab's line has no note about V |
| O10 | Give the scene a place (**The Scene Is Here** in the app, a few metres from V) and V's track a mark 2 m to the right of the origin. Play | V is moved to the mark when the play starts, facing the mark's Turn, and plays there. **Say whether V lands on the ground** |
| O11 | Add a camera shot from 3 s to 5 s that frames V's place. Play | The shot shows V playing the clip, without a head (as Test M's M12) |
| O12 | Load a save with the other V (the other body) and play the scene | The others play. The window's notes say V's track is left out: its clips are made for the other body. V walks freely throughout |
| O13 | A scene with V's track alone (one clip). Play | Nobody is spawned; V plays the clip and is given back at its end |
| O14 | (the game app 0.15.2 with REDnode 0.107.5 or later, which has #84's mend) O6, O7 and O8 again, with a stopwatch on each | O7: at Stop the cast is removed at once and V is free well under a second (the game app asks REDnode to stop V now). O8: the same when the app is switched off. O6: at the end of V's last clip V walks within about a second. Give the times, and say whether the stop at O7 looks abrupt (a jump of the view). With an older REDnode V is free about 2.5 s after Stop, as in round 1 |
| O15 | (the game app 0.15.3) Play a scene to its end, so the window reads "The scene has ended". Load another save. Then, in VS Code, look at the scene's tab and press its button once | After the load the app's log has "a save was loaded; the scene that was in the game is ended", the app's window reads Stopped, and VS Code's button reads **Play in Game**: one press plays. Then the same with a load in the middle of a scene, V held: V walks after the load, and nothing of the old scene is left |
| O16 | (the game app 0.15.4) The scene of O1 again, filmed looking down at V's hands. Play | V's first clip starts moving at 2 s, within about 0.2 s (it was about 3.0 s). V is held from about 1.1 s: a step before that works, one after it does not. `holdsV` turns true at about 1.9 to 2.0 s. The second clip at 7 s as before. Give the times. Then a scene whose V clip starts at 0.3 s: V is taken at the scene's start, and the clip is late by what is missing of the second |
| O17 | (the game app 0.15.5) O16's hold again, filmed looking down: hold S from before the scene's start; in a second play press W at about 1.4 s | V walks until about 1.1 s and then stands: no step after that, and no pull back when the clip starts at 2 s. After V's last clip, and after Stop, V walks again (the restriction is lifted). Say too whether the view can still turn in that second, and whether anything else is blocked that should not be (the app's window, the pause menu) |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2027-01-01 | The EDGEweb session, by script in the owner's game (10:51 to 11:10; the game app 0.15.0, the extension 0.0.101, REDnode 0.107.4; a feminine V with `take_out_chip` 2 to 4.93 s and `pick_up_money_lowtable` 7 to 10 s, Judy and Panam with a 13.7 s clip) | **12 of 13 as expected; O7 failed as worded ("free at once"). V never stayed held.** O1: V steps forward before 2 s. **O2: no T pose and no jolt; the clip starts late:** V's hand moves from about 3.0 s, and `holdsV` came 0.77 to 0.87 s after the jump (which was logged 7 to 9 ms late). O3: W does nothing, no weapon, the view turns. **O4: in the gap V plays the first clip again** (a run of about 2.6 s), not its last pose. O5: the join at 7 s is smooth through V's eyes. O6: V walks again from about 10.9 s (`holdsV` false 0.73 to 0.86 s after 10 s); the others play on. **O7: Stop at 3.07 s let V and the cast go 2.4 and 2.5 s later (two runs), V's clip running on meanwhile.** O8: switched off in the Mod Manager, the log says Stopped at once and V and the cast are let go about 2.4 s later. O9: from VS Code, "Playing in the game", no note about V. O10: V is moved 1.6 s before the scene's start, faces the mark's Turn, both feet on the ground. O11: the shot shows V from the front playing the clip, without a head; the view goes back each time. O12 (another save, the masculine V): the sentence in the window and the tab, V walks throughout. O13: nobody spawned, V plays the clip and is given back; a gun in V's hand is put away when the clip starts. **The cause of the late give-back is REDnode's stop for V** (its fast exit signal, then a wait of up to 2 s, then the game's own stop; read in its code): asked as REDnode #84. **The game app 0.15.1 (EDGEdirector 0.0.102)** no longer makes the cast, the cameras and the weather wait for V at Stop, and the window says V comes back after a second or two (O14, not run). Seen beside it, REDnode's and EDGEfab's to look at: when a play swaps workspots, worn items a mod added vanish from V's body until a load |
| 2 | 2027-01-01 | The EDGEweb session, by script in the owner's game (14:33 to 14:43; the game app 0.15.2, the extension 0.0.103, REDnode 0.107.5 with #84's mend; filmed, W held through each moment) | **O14 as expected, so O7 has passed and every step of Test O has.** O7: Stop pressed at 3.19 s, "the cast is removed" 0.64 s later (0.52 s in an earlier run); on film the cast is gone about 0.3 s after the press and V walks 0.7 to 0.9 s after it. **The Look at the quick stop: no jump of the view; V's hands drop out from one frame to the next and the walk starts smoothly.** O8: the app switched off, REDnode's log has "V given back" and "Removed 3 entities" within a second; on film all within 1.3 s. O6: `holdsV` false at 10.74 and 10.79 s after a last clip that ends at 10 s; V's first step about 1.2 s after the clip's end. A finding beside it, for the game app's next build: a scene that has ended stays "ended" after another save is loaded, so the editor's button still reads Stop in Game and the first press after a load only stops |
| 3 | 2027-01-01 | The EDGEweb session, by script in the owner's game (16:02 to 16:06; the game app 0.15.3, the extension 0.0.104, REDnode 0.107.6) | **O15 as expected.** A scene played to its end, then another save loaded: the log has "a save was loaded; the scene that was in the game is ended", the app's window reads "Stopped: the cast is removed" with nobody in the game, VS Code's button reads Play in Game and one press plays. A load about 7 s into a scene with V's clips running: the same, V walks and draws a weapon, nobody of the cast within 12 m. No person of the scene is left in the world after a load. **The line did not come at moments that are not a load:** four starts of a play, REDnode's refresh of what V wears, a far teleport in the middle of a scene (which played on to its end); a fast travel point was not tried. Seen beside it, no fault of the step: until the first play after a game start `state.json` still said "playing" from before a crash of the game, while the button rightly read Play in Game; and during the load the tab's line read "Playing in the game; 1 jump did not land" for 4 s before the stop came |
| 4 | 2027-01-01 | The EDGEweb session, by script in the owner's game (20:57 to 21:03; the game app 0.15.4, the extension 0.0.105, REDnode 0.107.6; six plays, filmed at about 7 frames a second) | **O16: the clip's time as expected, the hold not.** V's first clip starts moving between 1.9 and 2.2 s in four plays (it was about 3.0 s); no T pose. `holdsV` true in the write at 2.07 to 2.10 s (no write between 0.55 and 2.07 s, so its real moment is not shown). The second clip at 7.0 to 7.3 s, `holdsV` false at 10.7 to 10.8 s. A first clip at 0.3 s starts about 0.2 s late. **The hold: V is not held from 1.1 s.** With S held from before the start V walks on to 2.0 s and is then back at the place V had at about 1.2 to 1.3 s; with W pressed at 1.4 s V steps forward and at 2.0 s is back where V stood: a pull back of up to about 2 m (EDGEweb's estimate). So the tier holds V only once the workspot has V. **The game app 0.15.5 (EDGEdirector 0.0.106)** also blocks V's walking from the call on with the game's restriction `GameplayRestriction.NoMovement` (O17, not run) |

### Test P: A packed mod in the game

EDGEdirector 0.0.107 ([the plan](pack.html), PK5). **Not ready: it waits on the editor's round, and on the packed zip going into the game through EDGEdeck, at the owner's word.** It needs a mod packed from two scenes: **Talk**, in front of V, with one actor, a sound file and a spoken line; **Market**, at a place near a save's start, with an actor who plays a made clip, a second actor, a shot, and the start **When V is near**, 8 m. REDnode 0.98.0 or later with REDbridge, Codeware and ArchiveXL. **EDGEdirector's own game app is switched off for the whole test, and VS Code is closed.**

| Step | Do | Say |
|---|---|---|
| P1 | Add the zip to EDGEdeck's library and deploy. Start the game and open REDnode's Mod Manager | The mod is listed under its own name and version. Say what it asks for when switched on, and whether anything is marked missing |
| P2 | Switch it on, load a save, and open the mod's window from REDnode's launcher | Its title is the mod's name. Both scenes are listed: Talk "Played from here, where you stand", Market "Starts when you are within 8 m" with its distance |
| P3 | Press **Play** on Talk | The line reads Writing, Spawning, Starting the cast, Playing. **Say how long the first play takes.** The actor stands in front of V and plays; the sound is heard at its time |
| P4 | Watch the line | The actor says it, with lips, voice and subtitle. **The window's notes say the scene speaks lines, and nothing says a line was left out.** If a line is left out, give the note's words |
| P5 | Press **Stop** | The actor is removed; the line reads Stopped |
| P6 | Walk towards Market's place | Within about a second of coming inside 8 m the scene starts by itself: its people appear and play. **Say whether the made clip plays** (the actor's own animation, not a T pose or a stand) |
| P7 | Watch Market's shot | The view cuts to the shot at its time and comes back to V after |
| P8 | Let Market end, stay there a minute, then walk 20 m away | While V stays, its people hold their last clips. Once V is beyond 16 m they are removed |
| P9 | Walk back | Market starts again |
| P10 | Play Talk from the window while Market plays | Market's people are removed and Talk plays: one scene of the mod at a time |
| P11 | Load another save while a scene plays | The scene is ended: nobody of it is left, and the window reads Stopped |
| P12 | Install a second packed mod (another id) with a line and a made clip of its own. Play a scene of each in turn | Both mods' lines are said and both made clips play. **This is the check that two mods sit side by side** |
| P13 | Switch EDGEdirector's own game app on beside the two mods, and play one of its scenes with a line from the Desk; then a packed scene again | Each still speaks: the game app's own lines and a packed mod's do not disturb each other |
| P14 | Switch the mod off, remove it in EDGEdeck and deploy. Load the save | The game loads as before; nothing of the mod is left in the world or in REDnode's list |

### Sitting 2 by script, 2026-12-28: each step

The owner handed Tests K, E, F, G, I and L to the EDGEweb session from the Current Tests page on 2026-12-28. EDGEweb ran them by script in the owner's game (the game app 0.12.1, REDnode 0.105.1, game 2.51), on copies of the owner's scenes and a Library and a made clip of its own. The rows below are its answers as it wrote them into the page ("game": run by script with the game open; "owner": left for the owner), with its later corrections marked. Nothing here was seen by this session, and nobody listened.

**Test K: spoken lines** (DR20)

| Step | Who | Result | Seen |
|---|---|---|---|
| K1 | game | as expected | The note says the scene speaks lines and not to save meanwhile. Nothing left out. |
| K2 | game | as expected | Subtitle at 3 s, her body goes on, her face moves. Her voice and whether her lips fit it are yours. |
| K3 | game | as expected | Subtitles of the right person at the right time: Panam at 7 s, Judy at 11 s. The voices are yours. |
| K4 | owner | not run | Needs your ears. |
| K5 | game | as expected | The lines are said again, with no swap. But Play is greyed out after the end: it takes Start Again (2.3 s), or Stop and then Play (2.6 s). |
| K6 | game | as expected | "Waiting for a line to end"; the people went 5.7 s after Stop, about 3 s after the line's end. The game stayed up. |
| K7 | game | as expected | "Swapping the lines in", then the new line, with no reload. I wrote the new line into the scene's file by script. |
| K8 | game | not run | Needs your Allow, as E12. |
| K9 | game | as expected | Three rounds: lines on each, no note of one left out. |
| K10 | game | as expected | The second line is left out and the window says so. The note names 8 s for a line at 9 s. |
| K11 | game | not as expected | The game crashed the moment I closed the window while Judy was speaking (once, 13:47). Closing it takes the people out of the game at once, in the middle of the line. Until this is mended, press Stop and wait before closing the window. |

**Test E: play, the open steps** (DR1)

| Step | Who | Result | Seen |
|---|---|---|---|
| E10 | game | as expected | The strip followed the save within 3 s; the short clip ends where the next begins; the repeated clip plays twice. The wait was 3 s (11 to 12 s for the very first play). At the scene's end one actor was held in the first pose of her last clip, not the last pose. |
| E12 | game | not run | Begun: Play Anyway asks as it should and the request window opened in the game, but nobody clicked Allow, so it did not play. Needs your Allow. |
| E13 | game | as expected | The header reads "on" and the set's name; the set's own person and the directed one are at their places; Stop removes both. This set has no props, so props are not covered. |
| E14 | game | not run | Comes after E12's Allow. |
| E15 | game | as expected | Nobody ahead. Both stand 2.2 m from V, behind, with their backs to V. |
| E16 | game | as expected | Both stand 3.2 m away on V's right side. |

**Test F: adjust** (DR10)

| Step | Who | Result | Seen |
|---|---|---|---|
| F1 | game | as expected | Lane lit, the pin with the name, and the numbers in Adjust. |
| F2 | game | as expected | She ends within 1 mm of V's spot and plays on, on the ground, no T pose in the pictures. But the move took about 10 s, not 1.5 to 6 s. |
| F3 | game | as expected | 10 cm and 15 degrees a press. Quick presses give one move, to the last mark, after about 10 s. |
| F4 | game | as expected | Same numbers in the inspector; Ctrl+Z takes the last change back. |
| F5 | game | as expected | Nobody moves; the header reads "at" and three numbers. |
| F6 | game | as expected | The scene stayed at its spot, 17 m from V. Go There puts V 1.8 m in front of the actor. |
| F7 | game | as expected | The mark changed with nobody in the game, and she then played within 1 mm of it. |
| F8 | game | as expected | The box appears and the buttons go off; Play plays the saved scene. The box is red with your REDnode theme, not yellow. |
| F9 | game | as expected | Gone within 3 s. |
| F10 | game | as expected | The header reads "in front of V"; the cast moved after 8 to 13 s. |

**Test G: pins** (DR11)

| Step | Who | Result | Seen |
|---|---|---|---|
| G1 | game | as expected | Listed with 0 m; scripted typing does not move V. Left for you: whether typing on your keyboard does, and how the pin looks. Your Pins window has Hide all on, so no pin is drawn. |
| G2 | game | as expected | Both distances follow V. |
| G3 | game | as expected | The header reads "at the pin" and its name. |
| G4 | game | as expected | The mark reads "at the pin two"; the pin's row names the actor. |
| G5 | game | as expected | The actor stands exactly on the second pin, the scene at the first. |
| G6 | game | as expected | The pin moved at once, the actor after about 10 s, within 1 mm. |
| G7 | game | as expected | V stands exactly at the pin. |
| G8 | game | as expected | Listed by their names, as "From EDGEdirector"; gone at Scenes. |

**Test I: sound, the open steps** (DR13)

| Step | Who | Result | Seen |
|---|---|---|---|
| I10 | owner | not run | Needs your ears. By script on 2026-12-09 the output lines were right: played, and stopped. |
| I6 | game | as expected | The Audio lane with its clips, lit. |
| I7 | owner | not run | Needs your ears. |
| I8 | owner | not run | Needs your ears. Pause is also the fault filed as REDnode #68. |
| I9 | owner | not run | Needs your ears. |

**Test L: made animations** (DR23)

| Step | Who | Result | Seen |
|---|---|---|---|
| L1 | script | as expected | The inspector has no "In the game" warning for the clip. It does not say anything in its place. On saving, the output says "1 made clip's game file is copied and packed for the game". |
| L2 | game | **not as expected in this run; the cause was EDGEweb's test project, not EDGEdirector** (its two corrections the same day; a rerun of L2, L3, L5 and L7 with the right file is under way) | **The made clip did not play.** The project's `.anims` was a copy of another clip, whose animation inside has another name, so the workspot asked for a name the set does not hold. Nothing said so: the scene read "Playing" with no note. From its jump at 3 s to the next at 8 s Judy stands with crossed arms in every picture, which looks like her own idle; the clip (`woman_stands_relaxed_pumps`, `woman_base.rig`, 4.97 s) has the arms down and then both hands at the face. The swap line, the workspot's writing and the jump all came as they should, and the game's clips on both sides play. What was first written: The actor plays the game's clip, then the made one from 3 s, then the game's angry clip at 8 s. The jumps came 7 to 13 ms late. Pictures at both changes show no T pose. The first change was already done within about 0.2 s, so I cannot say from pictures whether it is a cut or a very short blend. The "Swapping the made animations in" line showed when I played the Library scene first (L5). This scene uses the same clip file, so it had no swap of its own. |
| L3 | game | as expected for "no swap, no writing" only (the made clip did not play, L2) | Stop, then Play: no swap, no writing, and it played 2 s after the press. Play itself is greyed after the end, so it takes Stop first, or Start Again. |
| L4 | game | not run | Waits for the Allow in the game (see E12). |
| L5 | game | **not as expected in this run** (the swap came, the made clip did not play, from the same wrong file as L2; to be run again) | With VS Code closed and the REDcode project closed, the Library's clip was swapped in (0.8 s) and played, about 10 s after the press. I used a test Library of my own. |
| L6 | owner | not run | Yours: it packs a mod into your game. |
| L7 | game | as expected for the man only (Judy's made clip did not play, L2) | In VS Code the clip is red and says it is made for another rig. In the game the man keeps to the game's clip while Judy plays the made one. The game app's notes do not mention the clip that is left out. |
| L8 | game | as expected | After Stop and loading ManualSave-1589, neither actor is there. Only the game's own street people are near. |

## Type check, build and unit tests

```powershell
npm run typecheck
npm run build
npm test
```

The **Check** workflow runs the same on every push to `main`. The tests are pure: no VS Code and no game. The scaffold's 3 tests check that the activity bar container has its icon, and that the views the extension registers are the ones package.json declares, each with welcome text. D1.1's 16 tests (`test/doc.test.ts`) check the scene document: reading and writing it, the messages for a file that is not a scene, that fields of later phases survive an edit, and every edit's rules (tracks, add, move, trim, split, paste, the no-overlap rule and its exception for transitions, locked tracks, snap). D1.6's 4 tests (`test/desk.test.ts`) check the Desk's folders in a temporary folder: a new scene's item shape, names, the list, and rename. D4b's 6 tests (`test/seq.test.ts`) check a sequence's file, the block on a lane (as long as its clips, not trimmed or split, unpacked), the pose through a block, a linked block taking the sequence as it is now, what Save as Sequence takes, and the Desk's sequence items. D4a's 6 tests (`test/transition.test.ts`) check a transition's method and ease, where Add Transition puts one, which clips it joins, the pose under a Blend and an Inertial one, and what it says about the game. D3's 7 tests (`test/preview.test.ts`) check the pose under the playhead (a clip's own time, loops, a gap, a clip passed over), the marks, and the preview's files with a stand-in bridge: exported once, found again, V's base body, a failure not kept.

D5c and D5d's 5 tests (`test/play.test.ts`) check the player's steps against a stand-in world (where the cast stands in front of V and on a set; write, spawn, start and jumps on time; one swap; nothing written twice; Stop; a failure that leaves nobody), and the folder EDGEdirector reaches it through, with a developer's copy of the Director into a made-up game folder.

D6b's 9 tests (`test/sound.test.ts`) check a sound clip's rules (a file's clip as long as the file, a game sound's length, volume, fades and the slider it follows), trim and split at the file's ends, the cues and their notes, a file kept once in the scene's `audio` folder and found from the scene's file, the Director's copy into its data folder, a Desk scene's sounds as the Director reads them, and the player against a stand-in for REDnode's audio (each sound at its cue and stopped at its clip's end, a play from a moment, Pause, Resume, a new moment and Stop, a missing file and a sound that fails).

D6a's 3 tests (`test/weather.test.ts`) check a weather clip's state and blend and the one weather track, the cues (a state at each clip's start, the weather given back where no clip follows, the notes, a scene with weather alone), and the player (states set on time, given back at a clip's end and at Stop, the state of the moment a play starts from, a weather the game refuses).

DR1's, DR2's and DR3's 8 tests (`test/director.test.ts`) check a play that starts from a moment (each actor in that moment's clip, the time counted from the scene's start), going to a moment and Start Again with the cast kept, the loop, a mark and a place in the world turned into each other in each kind of frame, Adjust (a change to the file made with EDGEdirector's own edits and the person moved in the game, the scene's place, what VS Code has unsaved played and not changed, an edit refused in EDGEdirector's words), pins (a pin file read and written as REDnode's, a mark and the scene's place that follow a pin when it moves, a pin dropped where V stands into the scene's own file, drawn, dropped again with the actor in the game moved, moved by another hand, removed; the pin files a scene can choose), and the Desk as the Director reads it: the scenes listed without sequences, a scene as a strip with its notes and its cue sheet, a scene with nobody, and a scene whose set is gone and found again.

## The rename

EDGEdirector 0.0.37 with the game app 0.7.3 (2026-12-02), at `85ad5f3`; step 12 from 0.0.38. A check that the tool's rename from EDGEdir broke nothing and left no old name on show. It is not a rerun of the phases' tests: each step takes one path through a part that the rename touched. No game runs. Steps 5 and 6 need the game's files and REDbridge 0.14.0 or later (`edgedirector.bridgePath`); the rest need neither.

**Before you start:** `npm run build`. A scratch `LOCALAPPDATA` with **no** `EDGEdir` and no `EDGEdirector` folder in it, shared by the stand-in and a trial VS Code window (F5, **Run EDGEdirector**) whose profile has no EDGEdir extension. In the profile's settings, `edgedirector.gamePath` and `edgedirector.bridgePath` for steps 5 and 6. A scene file from before the rename (any `.edgedir` saved by 0.0.36 or earlier, with an actor and two animation clips).

| Step | Do | Expect |
|---|---|---|
| 1 | Find the development extension (in **Developer: Show Running Extensions** where the Extensions view does not list it); open the activity bar's container | The extension is **EDGEdirector**, id `edgemodders.edgedirector`, at this build's version. The container's title is EDGEdirector, with the views Desk, Sets, Library and Animations |
| 2 | Open the Command Palette and type `EDGEdirector` | The tool's commands, each under the category EDGEdirector. Typing `EDGEdir:` finds no command of an old category. **Copy the Development Game App into the Game** is among them (do not run it) |
| 3 | Open Settings and search `edgedirector` | `edgedirector.gamePath`, `edgedirector.bridgePath` and `edgedirector.dotnetRoot`, their texts naming EDGEdirector. No `edgedir.*` setting |
| 4 | In the Desk: **New Scene**, name it `Renamed`; add an actor track and a clip; save | The scene opens in the scene editor (the tab is not plain text). On disk: `%LOCALAPPDATA%\EDGEdirector\desk\Renamed.act.asset\` with the scene at `source\raw\edgedir\Renamed.edgedir`, whose text begins with `"edgedir": 1`. No `%LOCALAPPDATA%\EDGEdir` folder was made |
| 5 | With the game's files: **Read the Game**, then on the track **Choose Actor...**, pick a character | The Animations view fills. The picker lists the characters. The caches are under `%LOCALAPPDATA%\EDGEdirector\cache`. The log (**Show Log**) is the channel EDGEdirector and names no EDGEdir |
| 6 | Add an animation to the track with **Add to Track**; look at the preview | The clip lands on the lane and the body plays it in the preview. `window.edgedirectorPreview.state()` answers in the page; `window.edgedirPreview` is undefined |
| 7 | Copy the scene file from before the rename into the Desk as an item (or open it with **File: Open**) | It opens in the scene editor as before, its tracks and clips in place. Saving it keeps `"edgedir": 1` and the ending `.edgedir` |
| 8 | Start the stand-in (`node dist/director-standin.mjs`) on the same `LOCALAPPDATA`; open `http://127.0.0.1:4173/` | The page's title is EDGEdirector and its version reads 0.7.3. **Scenes** lists `Renamed`: the stand-in read the Desk in `%LOCALAPPDATA%\EDGEdirector\desk`. `window.edgedirector.state()` answers |
| 9 | In VS Code, with a scene of two actors open, click **Play in Game** | No question about the game app (the question about places the game will not match may come first: **Play Anyway**). VS Code's line reads Playing in the game; the stand-in prints the play. `request.json`, `state.json` and `alive.json` are in `%LOCALAPPDATA%\EDGEdirector\play`. **Stop in Game** stops it |
| 10 | Stop the stand-in. Set `edgedirector.gamePath` to a scratch folder with an empty `bin\x64\Cyberpunk2077.exe` and an empty folder `red4ext\plugins\REDnode` (without that folder a message says REDnode is not in the game's folder); click **Play in Game** | The message says EDGEdirector's app in the game is not there and offers **Open the Download** (do not press it). Its text names "EDGEdirector's app in the game" and "the extension's", and no "EDGEdir " or "Director" by itself |
| 11 | `node tools/release/director-zip.mjs --draft`; read `package.json`'s name | The zip is `dist/EDGEdirector-app-0.7.3-draft.zip` with the app at `red4ext/plugins/REDnode/apps/edgedirector/`. The extension's package name is `edgedirector` |

| 12 | With the stand-in running, open a scene, change it and do not save; read `%LOCALAPPDATA%\EDGEdirector\play\editor.json` after about 3 s. Save, and read it again | Unsaved: `dirty` lists the scene's `.edgedir` file, and the stand-in's page shows the scene as it was last saved, with its box saying so. Saved: `dirty` is empty again |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-12-02 | 1 to 11, on 0.0.37 at `fd83e91` with the stand-in at the game app 0.7.3 | **As expected for steps 1 to 9 and 11; step 10 differed as written; one fault found outside the steps.** Run by the EDGEweb session by script (a trial EDGEkit window, a scratch `LOCALAPPDATA`, REDbridge 0.21.0, the real game folder read only through the bridge, the game not started; nobody watched). 1: the id and version read from Running Extensions, since EDGEkit's Extensions view does not list a development extension. 2: 16 commands under "EDGEdirector:". 4: the Desk item's folder is `Renamed.act.asset`. 5: 6,586 characters, 146,814 animations in 14,016 files, nothing read differently with REDbridge 0.21.0. 7: both ways, File: Open and a Desk item copied from the old Desk. 9: the question about 3 places the game will not match came first. 10: with no `red4ext\plugins\REDnode` in the scratch folder the message was that REDnode is not in the game's folder; with an empty one added, the expected message with **Open the Download** and **Cancel** came |
| 2 | 2026-12-03 | 12, and 10 as reworded, on 0.0.38 at `22b03f3` with the stand-in at the game app 0.7.3 | **As expected, both.** Run by the EDGEweb session by script, as round 1. 12: with a track added to `Renamed` and not saved, `editor.json`'s `dirty` listed the scene's `.edgedir` file about 4 s later; the stand-in's page showed the scene as last saved, with the box "This scene has unsaved changes in VS Code. It plays here as it was last saved; save it there to adjust it here."; after Save `dirty` was empty, the box gone and the track on the page. A new sequence left unsaved was listed by its `.edgeseq` file too, and gone after Save. 10: the message about the game app with **Open the Download** and **Cancel**; Cancel pressed. Its text says "the extension's", where the step said "this extension": the step's words changed |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| **A fault of the rename:** the list of scenes with unsaved changes that the game app is told (`editor.json`'s `dirty`, DR2) stayed empty with a scene unsaved: the rename had changed the file ending it looks for to `.edgedirector`, and scene files keep `.edgedir` | Fixed in 0.0.38. Step 12 checks it. **Passed round 2** |
| Step 10 as written met the message about REDnode first | The step's words changed: the scratch folder gets an empty `red4ext\plugins\REDnode` |
| Step 4 named the Desk item's folder `Renamed`; step 1 named the Extensions view; step 9 did not say the question about the game's match may come first | The steps' words changed |
| Step 5: the log and the view say "through REDcode's REDbridge" though `edgedirector.bridgePath` was set, to the same program | Not a finding: in both rounds REDcode's bridge setting and `edgedirector.bridgePath` named the same copy. A separate folder was not tried |

## The Library and Project views

EDGEdirector 0.0.41, built 2026-12-07 ([the plan](views.html), agreed that day from the owner's points in Test B). The **Library** view is filled, a **Project** view is new, the **Sets** view lists only the sets in use, and the Animations view lists the game's animations only. **It changes where older steps look:** in "D2 Made animations, part 3" the Library and Project groups are no longer in the Animations view (steps 2, 5 and 6 are done in the Library and Project views; step 4's flat list still has `Sample wave`, now marked Library); in "D5a Sets" step 1's row is in the Library view under **EDGEbuilder scenes**, the **+** of step 2 is there, and the Sets view lists `My Alley` only once a scene plays on it. The owner's S7 and S12 read as written on the installed 0.0.38, and as here from 0.0.41. Not run in VS Code: tree views cannot be seen in the page harness, so only its unit tests (2, `test/shelf.test.ts`) and the type check have run.

**Before you start:** as for D5a Sets (a scratch EDGE Library with the EDGEbuilder scene `My Alley`, and a copy of it in a `.bake` folder) and D2 part 3's sample (`node tools/made-anim-sample.mjs`). Add one item of another kind to the Library: a folder `Crate.mesh.asset` with an `asset.json` of `{ "name": "Old crate", "kind": "mesh" }`. The game's files read. No REDcode project open at first.

| Step | Do | Expect |
|---|---|---|
| 1 | Open the EDGEdirector side bar | Five views in this order: Desk, Project, Library, Sets, Animations |
| 2 | Look at the **Library** view | Two rows, open: **Animations** (1) with `Sample wave`, 2.40 s, `woman_base`, its file missing; and **EDGEbuilder scenes** (1) with `My Alley`, "2 people, 2 props". The `.bake` copy and `Old crate` are not listed |
| 3 | Click the "everything" button in the Library view's title (an eye since 0.0.42), then click it again | A third row **Mesh** (1), shut, with `Old crate` in it; its menu has only Reveal in File Explorer, which from 0.0.43 is also a button on the row. The second click takes the row away |
| 4 | Look at the **Animations** view with no search and no filter | Only **Game**. No Library row and no Project row |
| 5 | Open a scene with a woman on an actor track, select the track, and click the **+** on `Sample wave` in the Library view | A clip `sample_wave`, 2.4 s long, on the track, as from the Animations view before |
| 6 | In the Animations view turn on **Only What Fits the Selected Actor** | `Sample wave` is in the flat list, above the game's animations, with "Library" in its row. With a man as the actor it is not. The Library view is unchanged by the filter |
| 7 | Look at the **Sets** view with no scene on a set yet | Its text says no scene plays on a set yet and where to find an EDGEbuilder scene, with **New Scene on a Set** |
| 8 | In the Library view click the **+** on `My Alley`, accept the name | A scene `My Alley` opens with a track for each of the set's two people. The Sets view now lists `My Alley`, "2 people, 2 props · Library", open, with the scene under it. The Library view still lists `My Alley` |
| 9 | Delete that scene from the Desk | The Sets view goes back to its text |
| 10 | Look at the **Project** view with no REDcode project open | Its text says no REDcode project is open in this window |
| 11 | Open a REDcode project that has a made clip (REDcode's **Add a Clip from GLB**) and an EDGEbuilder scene in `source/scenes`; click the Project view's refresh | **Animations** with the clip and **EDGEbuilder scenes** with the scene; the **+** on each works as in the Library view. With a project that has neither, the text says the project has nothing for EDGEdirector yet |
| 12 | Right-click a made animation in the Library view | Reveal in File Explorer, Add to Track, Copy Animation Name, Copy Path |
| 13 | Run `node tools/made-anim-sample.mjs --remove`, then the Library view's refresh | `Sample wave` and the Animations row are gone from the Library view. The clip of step 5 stays on its track |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-12-08, by script (EDGEweb's nightly; 0.0.42 at `65d36f3`, a fresh clone, 118 unit tests pass; a scratch EDGE Library and `LOCALAPPDATA`, REDbridge 0.23.0, the released REDcode 0.10.18) | 1 to 13 | **13 of 13 as expected.** Step 12's words were wrong, not the build: the menu reads Reveal in File Explorer, Add to Track, Copy Animation Name, Copy Path (reworded above). Step 3: the row read "Mesh 1". Step 9: on a drive with no Recycle Bin the delete first asks **Delete for Good**. Step 11: the view filled without Refresh; an empty project reads "The open project has nothing for EDGEdirector yet…" |

| 2 | 2026-12-08, by script (EDGEweb; 0.0.43 at `b5d7f35`) | 3 | **As expected.** `Old crate`'s row has one button, Reveal in File Explorer (an open folder); it opened File Explorer on the folder that holds the item, with `Crate.mesh.asset` selected, which is what is meant |
| The owner's Look | 2026-12-12 | | On the Overnight Results page (relayed by EDGEweb): "The funnel, then the magnifier; the eye on the Library: the order and icons read right. Right?": "Yes" |

From round 1's notes, in **0.0.43**: Reveal in File Explorer is also a button on a row of another kind (`Old crate`), whose row had no button. Left as they are: an EDGEbuilder scene's row has no Copy Path, and group rows have no menu.

## The Animations filter

EDGEdirector 0.0.42, built 2026-12-07 at the owner's ask: a **Filter** beside the search, as REDcode's Game Assets view has one, so the owner can see how it behaves and whether it is redundant. The search (the magnifier) takes keywords and gives a flat list. The filter (the funnel) takes part of a path or a name, with `*` and `?`, is applied while it is typed, and keeps the tree: only the folders, files and animations that match. It matches each animation file's path, and each animation as the file's path with the animation's name after it. `src/core/animFilter.ts`, with REDcode's `treeFilter.ts` copied unchanged into `src/core/`; 3 unit tests (`test/animFilter.test.ts`). In the same build the Library view's "everything" button is an eye, since the funnel now means a typed filter. Not run in VS Code.

**Before you start:** the game's files read to the end (the Animations view's **Game** row shows the count of animations with no "so far"). No search and no other filter on.

| Step | Do | Expect |
|---|---|---|
| 1 | Look at the Animations view's title | A funnel, **Filter Animations**, to the left of the magnifier, as in REDcode's Game Assets view |
| 2 | Click it and type `walk*`, slowly | A box titled Filter Animations. About a third of a second after each key the tree changes. The view's own line reads Filter "walk*": so many files, so many animations. The **Game** row says so many of 14,016 files. Every file or animation shown has a name that starts with `walk` |
| 3 | Press Enter | The box closes and the filter stays. A second button, **Clear the Animations Filter**, is in the title |
| 4 | Open a folder, then a file kept for some of its animations | The file's row says how many of its animations are kept (such as 2 of 31), and only those are under it. The **+** on one adds it to the selected track |
| 5 | Click the funnel again: the box has `walk*`. Change it to `*_loop` | Animations whose name ends in `_loop`, in their files and folders |
| 6 | Type a pattern that keeps under 40 files, such as a rare word and `*.anims` | The folders open by themselves down to the files |
| 7 | Type `a` alone, then `*a*` | The line says to give the filter at least two letters besides `*` and `?`; the tree does not change |
| 8 | Type a pattern nothing has, such as `zzqq` | The line says no animation or animation file matches; **Game** has no children |
| 9 | With a filter on, use **Search Animations...** with a word | The search's flat list shows, as before. From 0.0.43 the view's line says the filter is set aside while the search is on (in 0.0.42 it still read Filter "walk*" with its counts). **Clear the Search** goes back to the filtered tree and the filter's line |
| 10 | **Clear the Animations Filter** | The whole tree again, the line gone, the clear button gone |
| 11 | In the Library view's title | The "everything" button is an eye, not a funnel; it still shows and hides the Library's other kinds |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-12-08, by script (EDGEweb's nightly; 0.0.42 at `65d36f3`; the game's files through REDbridge 0.23.0) | 1 to 11 | **11 of 11 as expected.** Step 2: `w` gives the two-letter line; `wa` keeps 2,560 files, `wal` 1,186, `walk` 990, `walk*` 408 files and 3,419 animations, each change 150 to 650 ms after the key; **Game** reads "408 of 14,016 files". Step 4: a file read "1 of 3" with one animation under it, and its **+** added it. Step 6: `wheelchair *.anims`, 17 files, the folders opened by themselves. Step 8: "No animation or animation file matches "zzqq"." **Seen once, not explained:** 1.2 s after `*_loop` was typed the tree was still whole with no line; right after Enter it was right |

| 2 | 2026-12-08, by script (EDGEweb; 0.0.43 at `b5d7f35`) | 9 | **As expected.** The line read: Filter "walk*" is set aside while the search is on: Clear the Search goes back to the filtered tree. After **Clear the Search**: Filter "walk*": 408 files, 3,419 animations |
| The owner's Look | 2026-12-12 | | On the Overnight Results page (relayed by EDGEweb): "Are the filter and the search both worth keeping? Yes or no.": "Yes". The owner had said the same in the EDGEdirector session on 2026-12-08 |

From round 1's notes, in **0.0.43**: with a search on over a filter, the view's line says the filter is set aside while the search is on (step 9); it read Filter "walk*" with its counts above a list the filter does not narrow. The round's view for the owner's question: the filter is not redundant (wildcards, and the tree with counts), but its box and the search's look alike. With both on, the title has seven buttons in a narrow view.

**From EDGEdirector 0.0.63 this test's words are overtaken by [Search and Filter](#search-and-filter):** the buttons read **Filter...** and **Clear the Filter**; with a search on, the filter narrows the search's hits (step 9's "set aside" line is gone); a pattern nothing has gives one row that says the filter keeps nothing (step 8).

## Packing a scene into a mod

EDGEdirector 0.0.107, built 2027-01-02 (PK1 to PK3 of [the plan](pack.html)): the pack's document and the mod's own names (`src/pack.ts`), the files and the zip (`src/packFiles.ts`, `src/zip.ts`), the runtime a packed mod carries (`pack/`, built into `dist/pack-runtime`), the pack's page (`src/packEditor.ts`) and the Desk's **Mods**. `test/pack.test.ts` has the rules. A sample mod was packed by `tools/pack-sample.ts` (stand-ins for EDGEquest's writer and REDbridge's packer) and played against the stand-in on 2027-01-02: its own names, a line, a shot, the near start, and no swap. **Nothing of it has run in the editor: the page, the commands, EDGEquest's real writer with the mod's own paths and ArchiveXL's file, REDbridge's real packer.** This round is for a script in the editor, with the game closed.

**Before you start:** REDbridge with the game's files; EDGEquest installed (for step 7); a REDcode project with a made clip, or one in the Library (for step 6). Two scenes on the Desk: **Talk**, in front of V, with one actor who has a game clip, a sound file on an audio track, and one spoken line; **Market**, with a place (The Scene Is Here in the game app's stand-in, or `anchor.mode: "world"` written by hand), an actor with a made clip, and a shot. The stand-in for a packed mod: `node dist/pack-standin.mjs "<the mod's folder under packed\...\apps\<id>>"`; it reads `play <scene>`, `stop`, `v <x> <y> <z>`, `load`, `state` on its input and prints every call.

| Step | Do | Expect |
|---|---|---|
| 1 | Right-click **Talk** on the Desk and choose **Pack into a Mod...**; name the mod "Night Tales" | A tab opens with the mod's page: Name Night Tales, Id `night_tales`, Version 1.0.0, and Talk under **Its scenes** with the start "From the mod's window". The Desk has a **Mods** heading with Night Tales under it. The file is `%LOCALAPPDATA%\EDGEdirector\desk\packs\Night Tales.edgemod` |
| 2 | Press **Add a Scene...** and choose Market. Set its start to **When V is near** and the distance to 12 | Market is listed; its row has the distance box. The tab shows unsaved; Ctrl+Z takes the change back and Ctrl+Y puts it again |
| 3 | For Talk, open the start's list | "When V is near (needs a place)" cannot be chosen: Talk is in front of V |
| 4 | Clear the Id box and type `Bad Id`; then `edgedirector_x`; then `night_tales` | The line under Pack says, in red, that the id is 2 to 32 of a to z, 0 to 9 and _, then that it may not start with "edgedirector"; Pack is off each time. With `night_tales` the line clears and Pack is on |
| 5 | Press **Pack** | The line reads "Packing...", then, in cyan, "Packed:" with the zip's path, its count of files and its size. **Reveal the Zip** and **Add to My EDGEdeck Library...** appear. Under it each scene is named with its **In the game** notes, or "The game plays this scene as the preview shows it" |
| 6 | Read the zip (`unzip -l`) and the folder beside it, `packs\packed\night_tales-1.0.0` | `red4ext/plugins/REDnode/apps/night_tales/` has `rednode-app.json` (id `night_tales`, version 1.0.0, `requires` with rednode, codeware and redbridge), `mod.mjs`, `app.js`, `index.html`, `service.mjs`, `LICENSE.txt`, `README.txt`, `scenes/talk.json`, `scenes/market.json` and `sounds/talk/<the sound file>`. `archive/pc/mod/night_tales_clips.archive` is there (the made clip). Nothing in the zip is named `edgedirector_...`, and no file of the game's own is in it |
| 7 | With EDGEquest installed: look for the lines | `archive/pc/mod/night_tales_lines.archive` and `night_tales_lines.archive.xl` are in the zip; the `.xl` names `mod\night_tales\lines\lines.questphase`; `requires` has archivexl; `scenes/talk.json` has the line's `fact` as `night_tales_line_001` and the actor's `tag` as `night_tales_talk_<track>`. README.txt names ArchiveXL. **Say what EDGEquest's writer answered** (its warnings show on the page as "EDGEquest says:") |
| 8 | Open `scenes/market.json` | `start` is `{ "kind": "near", "radius": 12 }`; the made clip's `set` in the cast's clips is `mod\night_tales\clips\<its id>.anims`; the shot is in `sheet.shots` |
| 9 | Press **Pack** again | Not packed, in red: "night_tales-1.0.0.zip is there already: raise the mod's version, or pack over it", and a **Pack Over It** button, which packs. Changing Version to 1.0.1 and pressing Pack writes a second zip beside the first |
| 10 | Run the stand-in on the packed folder and type `play talk` | `write` with the actor's clips, `spawn` with `tags: ["night_tales_talk_..."]`, the cues, `sound "sounds/talk/<file>" "there"` at the sound's time, `line "night_tales_line_001"` at the line's, `state "ended"`. **No line starts with `SWAP`.** `stop` removes the actor |
| 11 | Type `v <Market's place, 5 m off>`; wait; then `v` 100 m away | Within a second: `log "V is within 12 m of \"Market\": it starts"`, and Market plays with the made clip's set at the mod's path and its shot. When it has ended and V is far: `log "V has left \"Market\": its people are removed"` and the removes. Back near, it starts again |
| 12 | Type `play market` while Talk plays, then `play nothing` | Market takes over (Talk's actor is removed first). `refused "This mod has no scene \"nothing\". It has: market, talk"` |
| 13 | Uninstall or switch off EDGEquest, raise the version and pack | Packed, with a yellow line under Talk: its spoken line is left out of the mod, since writing it needs EDGEquest. The zip has no lines archive, `requires` no archivexl, and `scenes/talk.json` no `lines` |
| 14 | Change Talk in its own tab and leave it unsaved; press Pack | Not packed: "Save "Talk" first: a mod is packed from the saved scenes" |
| 15 | Delete Market from the Desk and open the mod's page | Market's row reads "(not found)" in red. Pack says a scene of the pack is gone. **Remove** on the row takes it out, and Pack works again |
| 16 | Press **Add to My EDGEdeck Library...** (with EDGEdeck installed; choose Cancel in EDGEdeck) | A message says the zip's path is on the clipboard and that nothing is deployed; EDGEdeck's Add a Mod opens. Without EDGEdeck: a message that the zip installs with any mod manager |
| 17 | Right-click the mod on the Desk: **Reveal in File Explorer**, then **Delete** | Explorer opens `packs` with the `packed` folder selected. Delete asks first, says the scenes and the zips stay, and the mod is gone from the Desk; its zips are still in `packs\packed`. On a drive with no Recycle Bin (0.0.108): a second question, "could not be moved to the Recycle Bin. Delete it for good?", and **Delete for Good** removes it |
| 18 | **Look:** the mod's page with both scenes, after a pack | *Is it clear from the page what the mod is, which scenes are in it, how each starts, and what was packed?* |
| 19 | (0.0.108) On the mod's page: a scene with the start When V is near; a scene whose file's path is long; a pack refused for an unsaved scene, then that scene saved | The distance box has "m" after it. A long path is cut at its start, so the file's name shows. The red "Save ... first" line goes when the scene is saved. With one line and no EDGEquest the yellow line reads "The scene's spoken line is left out of the mod: writing it needs EDGEquest..." |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2027-01-02 | The EDGEweb session, by script in the editor (06:35 to 06:50; 0.0.107, the game closed, EDGEquest's and EDGEdeck's test builds beside it, a made-up library and game) | **Steps 1 to 16 and 18 as expected, the Look (18) judged yes by EDGEweb; step 17's Delete not.** A real pack (5, 6): `night_tales-1.0.0.zip`, 13 files, 121 KB; the clips archive holds the made clip at `mod\night_tales\clips\<its id>.anims`, the lines archive `line_001.scene` and `lines.questphase`; no game file in either, and nothing in the zip is named `edgedirector_...`. **EDGEquest's real writer (7) took the mod's own paths and gave no warning:** the `.xl` names `mod\night_tales\lines\lines.questphase` under `cyberpunk2077.quest`, `requires` has archivexl, the fact is `night_tales_line_001`, the tag `night_tales_talk_t1`. 8: the near start with 12, the made clip at the mod's path, the shot. 10 to 12, the stand-in: no SWAP line; Talk with its tag, its sound and its line's fact; near 5 m Market started within 0.1 s, "V has left" at 100 m, and it started again when back and after `load`; `play market` during Talk removed Talk's actor first; the refusal for `play nothing` as written. 9, 13, 14, 15, 16 as written; the page came back whole after an editor restart. **17: on a subst drive with no Recycle Bin, Delete failed with "Failed to move ... to the recycle bin" and the mod stayed** (a scene's Delete asks "Delete it for good?" there; a mod's did not). Small: the line's `seconds` 6.4 is its scene's length (1 s lead, the 2.4 s line, 3 s hold), as meant; "1 spoken line ... writing them"; the "Save first" line stayed after the save; the distance box had no unit; long paths were cut at the name. **0.0.108** mends 17 and the four small things (step 19); not run |
| 2 | 2027-01-02 | The EDGEweb session, by script in the editor (06:49 to 06:54; 0.0.108) | **Steps 17 and 19 as expected, so all 19 steps have passed.** 17 on the subst drive: the first question, then "could not be moved to the Recycle Bin. Delete it for good?", and Delete for Good removes the mod; the Mods heading goes with the last one; the zips stay. 17 through the Desk's real path: one question, and the mod is in the Recycle Bin. 19: "m" after the distance box; a long path cut at its start; "Save "Talk" first" goes when Talk is saved; the one-line sentence as written. Seen, no fault of the test: a deleted mod's open tab stays, its name struck through, and still offered Pack; **0.0.109** refuses a pack from a mod that is no longer on the Desk (not run) |

## V as an actor

EDGEdirector 0.0.100 with the game app 0.15.0, built 2027-01-01 (VA1 to VA4 of [the plan](v-as-an-actor.html)): V's rig is V's own skeleton (`PlayerRigs` in `src/doc.ts`; a scene from before is read with it), the base body stands in for it in the preview (`baseBodyFor` in `src/core/preview.ts`), `sheet.player` in `src/cues.ts`, and the game app's `takeV` and `freeV` (`director/play.mjs`). `test/vactor.test.ts` and `test/cues.test.ts` have the rules. **Nothing of it has run in the editor, and the preview of a clip for V's skeleton on the base body has not been seen at all** (step 5 is that look). This round is for a script in the editor, with the stand-in for the game.

**Before you start:** REDbridge with the game's files and the animation index read. The stand-in with its channel: `node dist/director-standin.mjs --channel` with a scratch `LOCALAPPDATA`, as for "Play in Game through REDnode"; its V has the feminine body, or the one named with `--body ma`. It prints V's calls as `use-player` (V is taken), `jump "player"`, `free "player"` (V is given back) and `teleport`.

| Step | Do | Expect |
|---|---|---|
| 1 | A new scene. Add an actor track and choose **V, feminine body** | The inspector shows V. In the saved file the actor's `rig` ends `player_woman_skeleton.rig` |
| 2 | With V's track selected, the Animations view with **Fits the actor** on | It lists animations again, fewer than for an NPC: the game's own on V's skeleton (`base\animations\player` among them). An NPC's sets are not in it |
| 3 | Add two of them to V's track: one from 2 s to 5 s, one from 7 s to 10 s | Both land as plain clips, not red |
| 4 | With the fits filter off, add an NPC's animation to V's track | The clip is red; its tooltip and the inspector say it is "for the rig ..., not for V: V needs one made for V's own skeleton (player_woman_skeleton)". **In the game** says it is left out |
| 5 | **Look:** play the preview over V's first clip | V's body (the base body, no head) moves with the clip. *Does V's body play the clip without torn or twisted limbs (hands and feet may sit a little off)?* `window.edgedirectorPreview.state().poses` has V's track with the clip; the viewport's line names no failed file |
| 6 | Select one of V's clips and read **In the game** | A line that the real V plays this, held from V's first clip to the end of V's last, seen through V's own eyes unless a shot is on, standing at the viewpoint, and only when the V in the game has this body |
| 7 | Add an NPC track with a clip over 12 s. Save. **Play in Game** against the stand-in | The stand-in prints two `write` lines (V's has the rig `player_woman_skeleton.rig`), one `spawn`, and at 2 s `use-player` with `entry`, `workspot` and `"tier":3`; at 7 s `jump "player"`; at 10 s `free "player"`. The app's window (http://127.0.0.1:4173/) ends its line with "The scene holds V: Stop gives V back" from 2 s to 10 s and not after |
| 8 | Play again and press **Stop in Game** at about 3 s | `free "player"` comes before the `remove` |
| 9 | In the app's window press on the ruler at about 8 s while the scene plays | `jump "player"` to the second clip at once (or `use-player` with it, when V was free); `free "player"` at 10 s |
| 10 | Start the stand-in again with `--body ma` and play the scene | One `write`, no `use-player`. The window's notes, and the tab's line in the editor, say "V's track is left out: its clips are made for V's feminine body, and the V in the game has the masculine one" |
| 11 | Remove the NPC's track, save, and play with `--body ma` | Not played: the same sentence as the reason |
| 12 | With the feminine stand-in again: give the scene a place in the app (**The Scene Is Here**) and V's track a mark (Right 2). Play from the editor | A `teleport` line with the mark's place in the world before the scene starts. V's **In the game** line says "At Play V is moved to V's mark" |
| 13 | Open a scene saved by 0.0.99 or earlier whose V has an NPC's clips | It opens. V's clips are red with the sentence of step 4; nothing else changed |
| 14 | Start the stand-in with `--fail use-player` and play the scene of step 7 | The NPC plays on. The notes say "V did not start playing: the stand-in was told to fail use-player", once |
| 15 | (0.0.101) Step 10 again: `--body ma`, the scene with the NPC | The tab's line reads "Playing in the game. V's track is left out: its clips are made for V's feminine body, and the V in the game has the masculine one.", in red: one thing left out is said itself, not counted |
| 16 | (0.0.101) Select a clip whose name is long and has no space, in a narrow inspector | Its **In the game** text breaks onto the next line and is not cut at the panel's edge |
| 17 | (0.0.106, the stand-in at 0.15.5) Step 7's scene again against the stand-in: V's clips at 2 s and 7 s | `use-player` comes at about 1.1 s, not 2 s (V is taken 0.9 s early), and its options have `"restrictions":["GameplayRestriction.NoMovement"]` beside the entry, the workspot and `"tier":3`; `jump "player"` at 7.0 s as before; `free "player"` at 10 s; at a Stop while V is held (before 10 s), `free "player" {"now":true}`. V's **In the game** line says "held from about a second before V's first clip" |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2027-01-01 | The EDGEweb session, by script in the editor (0.0.100, the stand-in at the game app 0.15.0, the game's files) | **13 of 14 as expected; step 10 with one difference.** 1: the saved rig ends `player_woman_skeleton.rig`. 2: 7,610 of 146,850 animations fit V, `base\animations\player` among them. 3: two of them as plain clips. 4: a `man_base` clip is red; the inspector, the tooltip and In the game all say it is not for V. **5, the Look too (judged by EDGEweb from 14 pictures over both clips): V's body takes a chip from the neck and bends to pick something up, with no torn or twisted limbs; no failed file. So the base body plays a clip made for V's skeleton, and the preview's route stays.** In the gap between V's clips the preview plays the first clip again. 6: the whole sentence. 7: two writes, one spawn, `use-player` at 2.0 s with the entry, the workspot and tier 3, `jump "player"` at 7.0, `free "player"` at 10.0; the window's "The scene holds V" from 2 to 10 s only; no Pause button in the app's window (0.0.99's change, seen here). 8: free, then remove. 9: a seek to 7.95 s gives `jump "player"` and a free at 10 s (not run: the press while V was free). **10: one write, no `use-player`, the app's window has the sentence in yellow; the editor's tab said only "1 note from the game, 1 of something left out", with the sentence in the output.** 11: "Not played: V's track is left out: ...". 12: the teleport before the start. 13: a hand-written old scene opens, red, the file unchanged on disk. 14: the NPC plays on, the note once; the status reads "Playing; 2 jumps did not land". Small: a long clip name in In the game's text was cut at the panel's edge. **0.0.101** says a single left-out thing itself in the tab's line (step 15) and breaks long words in the inspector's notes (step 16); not run |
| 2 | 2027-01-01 | The EDGEweb session, by script in the editor (0.0.101 at `8aa2bec`) | **Steps 15 and 16 as expected, so every step has passed.** 15: with `--body ma` the tab's line reads, in red, "Playing in the game. V's track is left out: its clips are made for V's feminine body, and the V in the game has the masculine one." 16: the long clip name breaks over three lines in In the game, nothing cut. What is left of V as an actor is Test O, in the game |
| 3 | 2027-01-01 | The EDGEweb session, by script in the editor (23:52; 0.0.106 at `613a616`, the stand-in at 0.15.5) | **Step 17 as expected, so all 17 steps have passed.** `use-player` at 1.11 and 1.07 s in two plays, with the entry, the workspot, `"tier":3` and `"restrictions":["GameplayRestriction.NoMovement"]`; `jump "player"` at 7.0 s; `free "player"` at 10.0 s, and a Stop after that sends no second free; a Stop at about 9.5 s, V held, sends `free "player" {"now":true}` and then the removes. The In the game line and the Play Anyway box say "held from about a second before V's first clip". The step's words on Stop were made exact |

## D6c Camera

EDGEdirector 0.0.87 with the game app 0.13.0, built 2026-12-30 (C1 to C5 of [the plan](d6c-camera.html)): the camera track's shots in the document (`src/shot.ts`), **Shot from View**, **Through the Camera** and the camera shapes in the preview, `sheet.shots`, and the game app's two cameras (`director/play.mjs`, `director/camera.ts`). `test/shot.test.ts` has the rules. The page's side was seen in a headless browser with the harness on 2026-12-30 (a shot made from the view, the shapes, Through the Camera, a drag that changes the selected shot, a glide, the view going back). This round is for a script in VS Code, with the stand-in for the game.

**Before you start:** a scene in front of V with two actors who have clips (the picture kit's scene will do), and REDbridge with the game's files so the bodies show. The stand-in with its channel: `node dist/director-standin.mjs --channel` with a scratch `LOCALAPPDATA`, as for "Play in Game through REDnode". `window.edgedirectorPreview.state()` has `through`, `shot` (the id of the shot's clip under the playhead), `shots` (camera shapes drawn), `fov` and `camera`.

| Step | Do | Expect |
|---|---|---|
| 1 | **Add Track**, Camera. Then **Add Track**, Camera again | A camera lane, pink. **Through the Camera** appears beside **Frame** in the preview. The second try is refused: "A scene has one camera track: the game shows one view at a time" |
| 2 | Select the camera track. Read the toolbar and the inspector | The toolbar's Add Clip reads **Shot from View**; the inspector says what a shot is and has **Shot from View** |
| 3 | Move the preview's view (drag in it), put the playhead at 1 s, and press **Shot from View** | A clip 3 s long at 1 s, reading "Shot 1" with its lens (65.8° from the free view in 0.0.87 and 0.0.88; 40° from 0.0.89, where the lens is the angle over the picture's height). Selected, its inspector has Right, Forward, Height, Aims, Turn, Pitch, Lens and Glide in, and the numbers are where the view was (`state().camera.at` is right, up, back; Forward is the third number with its sign turned) |
| 4 | Move the view somewhere else, put the playhead at 4 s and double-click the camera lane at 4 s | A second shot there, from the new view. With **Through the Camera** off, `state().shots` is 2: two small camera shapes, the one under the playhead yellow, the other grey. The shape the view was just made from is not drawn until the view moves away from it |
| 5 | Select the second shot and choose **Aims**: At the first actor | Turn and Pitch give way to **At height (m)**, 1.6. The shape turns to the actor. Move the actor's mark (Right, in the actor track's inspector): the shape turns with it |
| 6 | Type 1 in **Glide in (s)** on the second shot. Then type 9 | The clip has a ramp over its first second and reads "glides in 1 s". 9 is refused: "A glide is not longer than its shot (3 s)", and the box goes back to 1 |
| 7 | Type 5 in **Lens (°)**, then 30 | 5 is refused ("A lens is from 10 to 120 degrees"); 30 is taken and the shape narrows |
| 8 | Put the playhead at 2 s and press **Through the Camera** | The button is yellow and **Frame** is greyed. The view is the first shot's (`state().camera.at` matches its numbers), and the preview's line starts "Camera: Shot 1" |
| 9 | Press Play in the editor (Space) from 0 | The line reads "Camera: V's own view, from the viewpoint" until 1 s, then Shot 1; at 4 s it reads "Shot 2 30°, gliding in" for a second while the view travels from the first shot to the second and the lens narrows; after the last shot it is V's view again |
| 10 | Stop. Select the first shot's clip, put the playhead inside it, and drag in the preview | The shot's numbers in the inspector follow the view when the drag ends, and the document is marked unsaved. Undo (Ctrl+Z) takes the change back. **From 0.0.91 this is so only with the playhead at the clip's start:** later in the clip the view stays where it was put and the shot does not change (the preview's line says the view is yours), and **Shot from View** in the inspector then makes it the shot's own place |
| 11 | With the first shot still selected, put the playhead inside the second shot and drag in the preview | The view goes back to the second shot when the drag ends; neither shot changed |
| 12 | Press **Through the Camera** again | The button is plain, **Frame** works, and the view is where it was before it was switched on. The shapes are back |
| 13 | Make a shot from a view behind the viewpoint's pink mark that looks at it. Select it and read **In the game** | A line says V's place at the scene's start is in the shot's frame and that the game shows V with no head. The second shot's own **In the game** has the line about the glide being the game's own blend |
| 14 | Rest the pointer on a shot's clip | The tooltip is titled Shot, with When, Lens, From, Arrives (A cut, or Glides in over 1 s), and Aims at for the second |
| 15 | Save. Press **Play in Game**, then **Play Anyway** if asked | The stand-in prints `camera` twice (two cameras at one place), then at each shot's time `shot` (a camera's name, a place, and `{ yaw, pitch, fov }`) followed by `camera-on` with 0 for the first shot and 1 for the second; the two cameras take turns. At the second shot's end: `view-back`, then `camera-off` twice |
| 16 | Press **Stop in Game** during a shot | `view-back`, `camera-off` twice, `camera-remove` twice, before the cast's `remove` lines |
| 17 | In the stand-in's window (http://127.0.0.1:4173/) open the scene, press **Play**, and at a moment inside the first shot press **Pause**, then **Resume** | The camera lane shows the shots as played. At Pause and Resume no new `shot` or `camera-on` is printed for the shot that is on |
| 18 | Remove every actor track's clips but keep the shots, save, and press **Play in Game** | The scene still plays: the cameras are made and the shots printed, with no `spawn` |
| 19 | Mute the camera track (M) and press **Play in Game** | No `camera` line; the scene plays without shots |
| 20 | **Look:** with Through the Camera off, are the two camera shapes easy to see and tell apart (which is under the playhead), and is it clear which way each looks? | The owner's yes or no, from the script's picture |
| 21 | (0.0.88) Zoom the timeline in, and double-click the camera lane between two frames | The new shot's Start is on a frame (a whole number of frames in the inspector's Frames line) |
| 22 | (0.0.88) Type 5 in a shot's **Lens (°)**, then 30 | The red line about the lens is gone as soon as 30 is taken |
| 23 | (0.0.88) Zoom the timeline in, play to the scene's end, and press Stop | The playhead is at 0 and in sight: the timeline has gone back with it |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2026-12-30 | The EDGEweb session, by script in EDGEkit (0.0.87 at `6993336`, the stand-in at 0.13.0, about 12:27 to 12:40) | **20 of 20 as expected.** Step 3: a clip at 1 s, 3 s long, 65.8°; a view at [0.944, 5.327, -3.028] gave Right 0.944, Height 5.327, Forward 3.028, Turn 162.7, Pitch -54.4. Step 9: V's view until 1 s, Shot 1, then "Shot 2 30°, gliding in" from 4.05 to 4.91 s with the lens going from 64.1 down to 33.1 (30 by 5.05 s), and V's view after 7 s. Steps 10 and 11: the drag changed Shot 1 and Ctrl+Z took it back; with the playhead in Shot 2 the view went back and neither changed. Step 15: `camera` twice; `shot` camera 1 at (2.8, 1.2, 1.9), yaw 45, pitch -8, fov 65.8, `camera-on` 0; `shot` camera 2 at (-2.8, 1.4, 1.7), yaw 311.6, pitch -2.4, fov 30, `camera-on` 1; `view-back`, `camera-off` twice. Step 16: `view-back`, off twice, remove twice, then the cast. Step 17: no new `shot` or `camera-on` at Pause and Resume. Step 18: cameras and shots, no `spawn`. Step 19: no `camera` line. **Step 20, the Look, was judged by EDGEweb from its picture and not sent to the owner: yes** (the shapes swap yellow and grey with the playhead, the frame shows which way each looks, the small triangle shows up). Four small things, none failed a step: a double-click on the lane made a shot off the frame grid (Start 4.243 with the playhead at 4.233), and one exactly on a shot's end edge takes the edge and makes nothing; a refusal's red line stayed after the next value was taken; transitions stay on a lane when all of an actor's clips are deleted (the scene was 0.3 s longer for one); after playing to the end in a zoomed-in timeline, Stop put the playhead at 0 out of sight. **0.0.88** has three of them (steps 21 to 23, not run); the transitions left on a lane are as they always were, and stay |
| 2 | 2026-12-30 | The EDGEweb session, by script in EDGEkit (0.0.88 at `225155d`, about 12:43) | **Steps 21 to 23 as expected, so every step has passed.** 21: zoomed in three times, a double-click on the empty lane gave Start 5.3, Frames 159 to 249, with the playhead at the same 5.300 and `state().shot` the new shot. 22: Lens 5 refused with its red line, 30 taken and the line gone at once; the same for the glide (9 refused, 1 taken). 23: zoomed in, played to 8.767 s with the timeline scrolled to 6 s; Stop put the playhead at 0 and the timeline went back with it |

## Moving shots

EDGEdirector 0.0.90 with the game app 0.14.0, built 2026-12-30 (keys from the view: MS2 and MS3 of [the plan](moving-shots.html)). `test/shot.test.ts` has the rules and the player's mover. The page's side was seen in a headless browser on 2026-12-30 (the camera's way drawn, Through the Camera half way between keys, Key from View, Go to Key, a drag at a key and between keys, Remove Key, Ease). This round is for a script in the editor with the stand-in at 0.14.0.

**Before you start:** as for [D6c Camera](#d6c-camera): a scene in front of V with an actor, a camera track, and one shot 4 s long from 0 s. `window.edgedirectorPreview.state()` has `keys` (shapes of later keys drawn) beside `shots`.

| Step | Do | Expect |
|---|---|---|
| 1 | Select the shot, switch **Through the Camera** on, put the playhead at 2 s, move the view well to one side, and press **Key from View** | (From 0.0.91) After the move the view stays where it was put: the preview's line reads "The view is yours here: ...", `state().kept` is true, and the shot's own Right, Forward and Height have not changed. After the button the clip has a small diamond at 2 s, and stepping back to 0 s shows the shot's own place, a different one. The inspector has a **Keys** heading with **Key 2 at (s)** 2 and **Key 2 lens (°)**, **Go to Key 2**, **Remove Key 2** and **Ease** (Smooth) |
| 2 | Put the playhead at 0 s, then step to 1 s, then to 3 s | At 0 s the view is the shot's own place; at 1 s it is between the two, and the preview's line reads "Camera: Shot 1 ...°, moving"; at 3 s it is at the key and stays |
| 3 | Play from 0 (Space) | The view travels from the shot's place to the key over 2 s, slow at first and at the end, and holds |
| 4 | Choose **Ease**: Linear, and step to 0.5 s | The view is a quarter of the way to the key (with Smooth it is less: about 16%) |
| 5 | With the playhead at 1 s (between keys), drag in the preview. Then step the playhead one frame on | (From 0.0.91) The view stays where it was put, and no key and no number changed; stepping the playhead puts the camera's view back. (In 0.0.90 the view went back when the drag ended) |
| 6 | Press **Go to Key 2**, then drag in the preview | The playhead is at 2 s. The key takes the new view (the scene is marked unsaved); Undo takes it back |
| 7 | At 1 s press **Key from View** | A second diamond at 1 s; the keys are numbered in time (Key 2 at 1, Key 3 at 2) |
| 8 | Type 9 in **Key 3 at (s)**, then 3.5 | 9 is refused ("A key is inside its shot (4 s)"); 3.5 moves the diamond |
| 9 | Drag the clip's end to 3 s | The diamond at 3.5 s is past the clip; the inspector says Key 3 is past the clip's end and never reached, and **In the game** has the same |
| 10 | Switch **Through the Camera** off | A camera shape at the shot's place, a smaller one at each key, and a line along the camera's way; `state().keys` is 2 |
| 11 | Press **Remove Key 2** | One diamond left; the line now goes straight to the one key |
| 12 | Type a **Lens** of 20 for the key, and play with Through the Camera on | The lens narrows on the way (`state().fov` goes from the shot's to 20) |
| 13 | Set the shot's **Aims** to an actor, and step through the shot with Through the Camera on | The camera travels and keeps the actor in the middle of the picture at every moment |
| 14 | Save. Put the clip's end back at 4 s with the key at 2 s. **Play in Game** against the stand-in | `camera` twice, `shot` and `camera-on` for the shot, then no line for each step; about 2 s later one `moved` line: "The shot at 0 s moved in N steps, about 16 ms apart on average, ... at worst" (from the game app 0.14.1; 0.14.0 took about 47 ms a step there, three timer ticks). `state.json` in the play folder has `moves` with the same numbers |
| 15 | In the stand-in's window press **Play**, and **Pause** at about 1 s; wait; **Resume** | No `moved` line while paused; after Resume the line comes when the key's time is reached |
| 16 | Press **Play** from 1.5 s on the strip | The `shot` line's place is between the shot's and the key's, not the shot's own |
| 17 | **Look:** with Through the Camera off, is the camera's way through a moving shot clear: where it starts, where it goes, and which way it looks at each key? | The owner's yes or no, from the script's picture |
| 18 | (0.0.91) With Through the Camera on, play a moving shot whose lens changes, and read the preview's line | The lens in "Camera: Shot 1 ...°, moving" follows the lens on its way |
| 19 | (0.0.91) With Through the Camera off and a key high above the actors, press **Frame** | The camera shapes and the way are inside the picture |
| 20 | (The game app 0.14.3, with 0.0.98) In the stand-in's window, with a scene open and nothing playing, press on a clip's bar in the strip; then press **Play**. While it plays, press on a clip's bar again | The playhead goes to the pressed moment, and Play starts there. While it plays the stand-in prints the cast's jumps for that moment, as after a press on the seconds above the strip |
| 21 | (0.14.3) Play in Game, from the editor, a scene on a set that the stand-in cannot find by itself (a set in a project folder it does not know). Read the stand-in's window while it plays | No red line says the scene cannot play, and **Start Again** is not greyed. After Stop the line is back |
| 22 | (0.14.3) Play a scene on a set that has a path | The stand-in's `load` line does not name the path, and the window's notes have no line about a path not being in the game |
| 23 | (0.14.3) While a scene plays, hold `state.json` in the play folder open from another program for a moment, several times | No "could not write state.json" line, or at most after a second failure; the file is current a moment later |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2026-12-30 | The EDGEweb session, by script in the editor (0.0.90 from its VSIX, the stand-in at 0.14.0) | **15 of 17 as expected, steps 1 and 14 not.** Step 1: the diamond and the Keys fields came, but done as written the shot did not move: a shot with no key yet followed the view while Through the Camera was on, so moving the view moved the shot's own place too, and Key 2 was made at that same place. With Through the Camera off while the view was moved it worked, and steps 2 to 17 went on from there. Step 14: `camera` twice, `shot`, `camera-on`, one `moved` line after 2 s, and `state.json` agreed, but the move took 43 steps 46.8 ms apart on average, 61 at worst (two more plays: 46.1 and 46.7), not about 15: three timer ticks of 15.6 ms a step, in the stand-in. Small: the Camera line kept the shot's first lens while the lens was on its way (step 2); Frame left the camera shapes out, so a high key was cut off (10); a key's diamond past the clip's end shows only once the clip is long enough (11). Step 17, the Look, was judged by EDGEweb from its picture. **0.0.91 with the game app 0.14.1** mends steps 1 and 14 and the first two small things (steps 18 and 19): a view moved later in the selected shot stays where it was put and waits for Key from View, and the shot changes only with the playhead at its start or at a key; the mover takes one step after another with no timer between, and the lens goes with the move. Steps 1, 2, 5, 14, 18 and 19 are to run |
| 2 | 2026-12-30 | The EDGEweb session, by script in the editor (0.0.91 from its VSIX, the stand-in at 0.14.1) | **Steps 1, 2, 5, 14, 18 and 19 as expected, so every step has passed** (with round 1's 3, 4, 6 to 13 and 15 to 17), and D6c Camera's step 10 as reworded. Step 14: "moved in 124 steps, 16 ms apart on average, 30 ms at worst"; a second play 122 steps, 16.2 and 31. Small: at 3 s the Camera line still said "moving" after the camera had arrived; **0.0.92** says it only until the last key is reached (not run) |
| 3 | 2026-12-31 | The EDGEweb session, by script (0.0.98 from its VSIX with the stand-in at 0.14.3, 21:43 to 21:48; two actors on a made-up project set with a crate and a 3-point path) | **Steps 20 to 23 as expected.** 20: with nothing playing a press on a clip's bar put the playhead there (7.3 s, then 4.8 s), and Play sent `from: 4.8`; while playing, a press at 0.72 s sent a seek and the cast's jumps came. 21: no red line for 4 s of playing on a set the stand-in could not find by itself, and Start Again on; after Stop the line was back and Start Again greyed. 22: `load ["crate"]`, not the path, and no note about a path. 23: `state.json` held open with no sharing 58 times for 110 ms while Pause and Resume were pressed: 11 of 28 writes met a closed file, and each was in the file 177 to 189 ms later (10 to 27 ms otherwise); no "could not write" line, no `.tmp` left. For a script's sake: Play does nothing while paused; Pause's own button resumes |

## Shot from the Clip

EDGEdirector 0.0.95, built 2026-12-31 (MS5 of [the plan](moving-shots.html)): a made clip's camera, keyed in REDcode on the clip's own timeline, becomes a shot in the scene. `test/shot.test.ts` has the rules. The page's side was seen in a headless browser with a made-up camera. This round is for a script in the editor, and it is the first time a record REDcode itself wrote is read. The game app is unchanged (0.14.2).

**Before you start:** REDcode in the same editor with a project that has a made clip whose timeline has an **Action Camera** lane with two or more keys, some seconds apart, applied (**Key Camera** in the animation view, then Apply; REDcode's view of it is **Action**. These were called Key Shot, Shot camera and the Shot view when the steps were first written). Note each key's time, and where the camera stood against the body (behind, in front, to its right). A scene with an actor whose rig the clip is for, the clip on their lane.

| Step | Do | Expect |
|---|---|---|
| 1 | Select the made clip on the actor's lane | The inspector has **Shot from the Clip**, and a line saying the clip has a camera of its own with its count of keys. A game animation, and a made clip with no Shot camera, have neither |
| 2 | Press **Shot from the Clip** | A camera track appears if the scene had none. On it a shot named "From" and the clip's name, over the clip's time, selected. It has a diamond at each later key's time, and **Glide in** is REDcode's (0.2 s when the clip has none of its own) |
| 3 | Through the Camera on; step through the shot | At each key's time the camera stands against the actor's body as it did against the body in REDcode's Shot view: the same side, the same distance, looking at the same part. Between keys it eases as REDcode's view does |
| 4 | Turn the actor (the track's **Turn**) by 90 and press **Shot from the Clip** on the clip again | Before the press the shot's **In the game** says it no longer lines up with the clip: its actor stands or faces elsewhere. After it the shot is made anew in its place (one shot, not two), turned with the actor |
| 5 | Move the clip a second later on its lane | The shot's **In the game** says the clip starts at another time; pressing the button again moves the shot with it |
| 6 | Give the clip **In (s)** 1, and press the button again | The keys come a second sooner in the shot; one before the part played is left out, and the shot starts where the camera is a second into the clip |
| 7 | Put another shot over the clip's time on the camera track (first remove the made one), and press the button | Refused: "Another shot is in the way on the camera track, over the clip's time" |
| 8 | (Reworded for 0.0.96) Select the made shot | The inspector says the shot follows the camera keyed on its clip, has **Key It by Hand**, shows **Lens** as "The clip's own, at each key", and has no place fields, no Shot from View and no Keys list. The clip has a diamond at each of the clip's own keys' times only. A drag in the preview with Through the Camera on does not change it |
| 8b | (0.0.96) Press **Key It by Hand**. Then change a key with Go to Key and a moved view, and the shot's **Lens** | The Keys list is there with one key for each of the clip's own keys, **Ease** Smooth; the place fields and Shot from View are back. The key and the lens are taken: the shot is the scene's own. It still says nothing about lining up, until the clip or the actor moves |
| 10 | (0.0.96) Before Key It by Hand: compare the shot between two keys with REDcode's **Action** view at the same moments of the clip, best where the camera passes close to the body | The place and the look agree between keys as they do at the keys (in 0.0.95 the look differed by up to 30 degrees between keys) |
| 11 | (0.0.96) With **In (s)** 1 on the clip and the button pressed again: compare the shot's start with REDcode's view 1 s into the clip | The same place and the same look, and the move goes on from there as REDcode's does |
| 9 | Save, and **Play in Game** against the stand-in | `shot` at the shot's start with `camera-on` and the glide's seconds, then one `moved` line |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2026-12-31 | The EDGEweb session, by script in the editor (0.0.95 from its VSIX, REDcode's main at `25ab763`, the stand-in at 0.14.2; a made clip `woman_stands_relaxed_pumps`, 4.97 s, its camera keyed in REDcode at 0.5, 2 and 4 s and applied; the actor at Right 1, Forward 2, Turn 180) | **8 of 9 as expected; the reading of REDcode's record was right; step 3's last sentence was not met.** 1, 2: "This clip has a camera of its own, keyed in REDcode (3 keys)."; a made clip without a camera and a game animation have neither; the shot over 0 to 4.967 s, diamonds at 0.5, 2 and 4 s, Glide in 0.2. 3, at the keys: the same side, the same distance (2.77 m), the same part; the place within 1 mm and the aim within 0.1 degree at all three. **3, between keys: the place follows REDcode's within 2 mm, the aim does not**: at 1.23 s REDcode looks down 53.5 degrees at the hips, the shot 23 degrees at the head (30.6 degrees apart); at 3 s 3.3 degrees. The cause: REDcode eases the point the camera looks at, and the shot eased each key's turn and pitch. 4, 5: both sentences there; the press made the shot anew, one shot. 6: the keys at 1 and 3 s, the 0.5 s one left out, the start's place right; the start's aim had the same difference (yaw 352.2, pitch -23, where REDcode has 331.1 and -37.4), and by the code the move from that start eased from rest where REDcode is in the middle of its move. 7: refused with its sentence. 8: the lens and the moved key kept; Lens changed only the shot's start. 9: `shot` at 1.0 s, `camera-on` 0.2, one `moved` (247 steps, 16.1 ms on average, 31 at worst). The steps' words for REDcode's parts were out of date. **0.0.96** makes the shot follow REDcode's own motion: the place and the look-at point are eased as REDcode eases them and worked out into a key every tenth of a second, a start part way into the clip included; such a shot is not keyed by hand until **Key It by Hand** (step 8 reworded, 8b, 10 and 11 new). Steps 3, 6, 8, 8b, 10 and 11 are to run |
| 2 | 2026-12-31 | The EDGEweb session, by script in the editor (0.0.96 from its VSIX; pictures looked at; REDcode's numbers worked out from its saved record, the pictures of its Action view) | **Steps 3, 6, 8, 8b, 10, 11 and the run against the stand-in as expected, so every step has passed.** 3: at 0.5, 2 and 4 s within 1 mm and 0.1 degree. 10: at 1.23 s 2 mm and 1.1 degrees apart (30.6 in 0.0.95); at 3 s 1 mm and 0.04 degree; the worst anywhere 15 mm and 1.2 degrees. 6 and 11: with In 1 the clip's own keys at 1 and 3 s; the start 1 mm and 0.06 degree from REDcode's view at 1 s, and at most 0.05 degree a little after it, so the move goes on with no start from rest. 8: the "follows" words, Key It by Hand, "The clip's own, at each key", three diamonds; drags changed nothing. 8b: keys at 0.5, 2 and 4 s, Smooth, the fields back; a moved key and Lens 30 kept. The run: `shot`, `camera-on` 0.2, one `moved` (247 steps, 16.1 ms on average, 32 at worst); the speed rises and falls once between each pair of keys, with no stop at the tenth-of-a-second keys. Two remarks, mended in **0.0.97** (steps 12 and 13, not run): **Aims** was still offered on a shot that follows its clip, and with **In** 1 the game plays the animation from its beginning while the camera starts a second in |

Steps added for 0.0.97:

| Step | Do | Expect |
|---|---|---|
| 12 | Select a shot that follows its clip's camera | No **Aims** field. After **Key It by Hand** it is back |
| 13 | Give the clip **In (s)** 1 (or a **Speed** of 2), press Shot from the Clip again, and read the shot's **In the game** | A line says the shot is out of step with its clip in the game: the game plays the clip from its beginning at normal speed. With the clip whole and at normal speed the line is gone |

## A shot along a path

EDGEdirector 0.0.93, built 2026-12-31 (MS4 of [the plan](moving-shots.html)): a shot travels a path of the scene's set. `test/shot.test.ts` has the rules. The page's side was seen in a headless browser with a made-up set (Travels chosen, the worked-out keys, Through the Camera half way, Looks, To, Ease, the lens, the path moved and gone in the set, No path). This round is for a script in the editor. The game app is unchanged (0.14.1): the travel is keys in the scene's file.

**Before you start:** a scene on a set whose EDGEbuilder scene has a path of three or more points, two of them with a facing (as for [Paths from a set](#paths-from-a-set); a hand-written scene file will do, format 3), with an actor, a camera track and one still shot 4 s long.

| Step | Do | Expect |
|---|---|---|
| 1 | Select the shot | The inspector has **Travels**: No path, and the set's paths by name with their lengths |
| 2 | Choose the path | **From (%)** 0, **To (%)** 100, **Ease** Smooth, **Looks** As the path's points face. Right, Forward, Height, Turn, Pitch, Shot from View and the Keys section are gone. The clip reads "travels" with the path's name and has no diamonds. The scene's file has the shot's `along`, and `keys` five a second with `ease` linear |
| 3 | With Through the Camera off, look at the preview | The camera's way lies on the path's cyan line, with a camera shape at its start and a smaller one at its end |
| 4 | Through the Camera on; step from 0 to 4 s | The view travels the path: at 2 s it is half way along it. At the first point it looks as that point faced, at the last as the last faced |
| 5 | Choose **Looks**: Along the path | The view looks the way the path goes at each moment |
| 6 | Type 50 in **To (%)**, then 100 in **From (%)** and 0 in **To (%)** | First the travel ends half way along the path. Then it starts at the path's end and travels it backwards, looking the way it travels |
| 7 | Type 50 in both **From (%)** and **To (%)** | Refused: "A travel needs somewhere to go: From and To are the same place" |
| 8 | Drag the clip's end from 4 s to 8 s | The travel takes 8 s: the file has 40 keys, the last at the travel's end |
| 9 | Type a new **Lens** | Every key in the file has it |
| 10 | Set **Aims** to an actor | **Looks** is gone; through the camera the actor stays in the middle all the way |
| 11 | Drag in the preview with Through the Camera on and the playhead inside the shot | The view goes back; the shot does not change |
| 12 | In the set's file move a point of the path, save it, and come back to the scene's tab | The shot follows: its way lies on the new line, and the scene is marked unsaved |
| 13 | Take the path out of the set's file and save it | The shot keeps its travel; **In the game** says the path is no longer in the scene's set; **Travels** reads "A path that is gone" |
| 14 | Choose **Travels**: No path | A still shot again, at the travel's start, with its place fields, Shot from View and Keys back |
| 15 | With a travelling shot, save, and **Play in Game** against the stand-in (0.14.2 from 0.0.94; 0.14.1 said nothing for a travel that ends at its clip's end) | `shot` at the travel's start, then one `moved` line when its last key's time is reached |
| 16 | (0.0.94) With a path of three points whose middle point has no facing and whose ends face ways 90° apart, step through a travel that **Looks** As the path's points face | The look turns evenly from the first point's facing to the last's, with no sudden turn at the middle point |

| Round | When | Who | Result |
|---|---|---|---|
| 1 | 2026-12-31 | The EDGEweb session, by script in the editor (0.0.93 from its VSIX, the stand-in at 0.14.1; a hand-written set "Walk 93" whose path object is turned 90°; 00:18 to 00:31, pictures looked at) | **11 of 15 as expected; 4, 12, 13 and 15 with a fault.** 1, 2, 3, 5 to 11 and 14 as expected: the facings are right in the turned path object's space (225 at the start, 135 at the end); step 8's drag snapped to 7.967 s with 40 keys, the last at the end. 0.0.92's small fix passed with it ("moving" stops at the last key). Step 4: right as written, with a fault beside it: the middle point has no facing, and the look jumped from 225 to 135 between two keys, though the inspector said such a point looks along the path. Step 12: coming back to the tab did not read the set again (watched 14 s, four times); the shot followed at the next edit or save. Step 13: with no path left in the set the note did not come and `gone` was not written (the set's stage leaves `paths` out when empty); with another path left it came. Step 15: `shot` at the travel's start but no `moved` line: the travel's last key is at the clip's end, and the view's return ended the move first. Words out of date: the Paths note ("nothing follows a path yet") and a travelling shot's help. **0.0.94 with the game app 0.14.2** mends all of it: the look turns evenly between the nearest points that have a facing (step 16); the tab that comes to the front reads its set again; an empty list of paths counts as a set with no paths; a move ended within a tenth of a second of its last key is still summed up; the two texts. Steps 4, 12, 13, 15 and 16 are to run |
| 2 | 2026-12-31 | The EDGEweb session, by script in the editor (0.0.94 from its VSIX, the stand-in at 0.14.2; the set and scene kept from round 1) | **Steps 4, 12, 13, 15 and 16 as expected, so every step has passed.** 4 and 16: 225 at the start, 193.3 at 1.6 s, 186.7 at 1.8 s, 180 at 2.0 s (the middle point), 173.3 at 2.2 s, 135 at 4.0 s; about 1.1 degrees a frame in the preview. The scene kept from 0.0.93 worked itself out again on opening and was marked unsaved. 12: the first point edited and saved in another tab, then back: 0.2 s later Travels read 9.64 m (was 9.07), the scene unsaved, the way on the new line. 13: "A path that is gone", `"gone": true` in the file, the keys kept, the note there; with the path back in the set the shot found it by itself and `gone` went. 15, twice: one `moved` line just before `view-back` (a 4 s clip: 244 steps, 16.2 ms on average, 31 at worst; a 5.1 s clip: 315 steps), and `moves` in `state.json` with the same numbers. The two texts are right. A note on looks, left as it is: **In the game** sits between Start and Length, as it does on every clip |

## Paths from a set

EDGEdirector 0.0.71, built 2026-12-22 at the owner's yes: the first step for EDGEbuilder's paths (docs/design.md, "Paths, weapons and effects"). A scene on a set reads the set's `path` objects as paths (they were taken for props), lists them in the inspector and draws each in the preview as a cyan line. Nothing follows a path yet. `src/paths.ts` (`readPath`, `segmentsOf`, `lineOf`, `lengthOf`, the curve by EDGEbuilder's written rule), `paths` on `SetInfo`, `stagePaths` and `Stage.paths` in `src/set.ts`, `setPaths` and `state().paths` in `webview/preview.ts`, the inspector's Paths in `webview/editor.ts`.

**Before you start:** an EDGEbuilder scene with two people and a path or two, in the Library or the open project. EDGEbuilder's paths are not released (its main, test 41 or later, makes them in the game). For a round with no game, a scene file written by hand will do: add to a format 2 scene's `objects` the object from EDGEbuilder's docs/paths.md, "In the scene file", with its `transform.position` near the people, and set `"format": 3`.

| Step | Do | Expect |
|---|---|---|
| 1 | In the Library or Project view, **New Scene on This Set** on that EDGEbuilder scene | The scene opens with a track for each person. The row's count of props does not count the path |
| 2 | Click an empty part of the timeline and read the inspector's Set section | Under it a heading **Paths**, with a row for each path: its name, its length in metres, how many points, and "closed" for a loop. A note says nothing follows a path yet |
| 3 | Look at the preview (**Frame** if needed) | Each path is a cyan line through its points, at its height, where EDGEbuilder has it against the people: a small ball at each smooth point and a small box at each corner. No grey box stands for a path. `edgedirectorPreview.state().paths` is the number of paths |
| 4 | Compare a path with a bend to EDGEbuilder's own drawing of it (a picture from the game, when there is one) | The same curve: it passes through every point; straight between two corners |
| 5 | Change the scene file by hand (move a point), and open the scene again | The line and the length follow |
| 6 | Open a scene on a set with no path, and a scene in front of V | No Paths heading, no line |
| 7 | **Look:** is a path easy to see and tell from the pins' posts and the props, and does its place against the people look right? | Yes or no |

| Round | When | Who | On | Result |
|---|---|---|---|---|
| 1 | 2026-12-24 | The EDGEweb session, by script, in EDGEkit 1.143.4 on a scratch profile, the game closed | 0.0.73 at `9280b3d`, the set "Kit bar" of `tools/picture-kit.mjs` (a path written by hand) | **Steps 1, 2, 3, 5 and 6 as expected.** Step 4 in part: the path is drawn and named, and there was no picture of EDGEbuilder's own drawing to compare it with. Step 7 is the owner's Look, on the Overnight Results page. Seen beside it: after step 5 (the set's file changed by hand) the scene opened marked unsaved; that is as built, since the scene takes the changed set in when it opens, as an edit to save or undo. From the round's other notes, **0.0.74**: a long value in the inspector (a file's name) breaks onto the next line and no longer runs past its edge, and the bar between the preview and the timeline shows the keyboard's place in cyan. **Both as expected in the recheck the same night (EDGEweb, 0.0.74 in EDGEkit):** `wa_default_crowd_reaction.anims` wraps onto a second line with no sideways scroll bar (it breaks inside the word), and two Tabs from the page's title reach the bar, which turns solid cyan |

**The owner's Look (step 7, DR26), 2026-12-25, on the Overnight Results page (relayed by EDGEweb): "Yes".**

Unit tests: `test/paths.test.ts`. **Not tried against a scene file EDGEbuilder itself wrote**, and the curve was checked against EDGEbuilder's rule and code by reading, not by comparing numbers with its own.

## The wiki book

EDGEdirector 0.0.68, built 2026-12-22 (the owner's idea and yes of 2026-12-21/22, passed on by EDGEweb from EDGEkit's session, for every EDGE tool): a book in the tool's top side bar header opens the tool's wiki front page. The header's menu, `viewContainer/title`, is a proposed API that EDGEkit allows for the EDGE tools from its main at `6b5845e` (out with its next release); package.json only names it, with no `enabledApiProposals`.

| Step | Do | Expect |
|---|---|---|
| 1 | (From 0.0.73: with the copy packaged for EDGEkit, `npm run package:edgekit`, installed from `dist/edgekit`; F5 no longer shows the book) In an EDGEkit build with `6b5845e` or later, open EDGEdirector's side bar | A book in the top header, beside the "..."; its tooltip reads Open the EDGEdirector Wiki |
| 2 | Click it | (From 0.0.69, the owner's word to EDGEkit of 2026-12-22) A tab opens in the editor, its integrated browser, with EDGEdirector's wiki front page, https://edgemodders.ai/wiki/edgedirector/; nothing opens in the system's browser. In an editor with no integrated browser, the system's browser opens the page |
| 3 | In VS Code (not EDGEkit), open EDGEdirector's side bar, then the Command Palette, and type `wiki` | No book in the header. **EDGEdirector: Open the EDGEdirector Wiki** is in the palette and opens the same page, in a tab of the editor where it has an integrated browser. From 0.0.73, with F5 or the plain copy: no error notification at the start, and no line naming `viewContainer/title` in the renderer log |
| 4 | Run `npm run package`, then `npm run package:edgekit` | Two `.vsix` files: the plain one at the repo's root has no `viewContainer/title` in its `extension/package.json`; the one in `dist/edgekit` has it. `git status` shows package.json unchanged after both |

From EDGEhack's test with the owner on 2026-12-22 (VS Code 1.151.1, passed on by EDGEweb): `workbench.action.browser.open` works from a tool; in plain VS Code the header entry's only trace is one line in the renderer log ("viewContainer/title is a proposed menu identifier..."); a book that seems dead may be an unresponsive extension host (the renderer log says "unresponsive"): click again before counting a failure. **0.0.70** adds EDGEhack's middle step: where there is no integrated browser, VS Code's Simple Browser opens the page in a tab, and only then the system's browser.

**0.0.73 (2026-12-24, the owner's yes to REDcode's fix for the ten tools with the entry, passed on by EDGEweb):** the header's entry is out of package.json, since VS Code shows an error notification for it at every F5 and logs a line for an installed copy. `tools/package-extension.mjs` writes it into the copy for EDGEkit alone (Open VSX in the Release workflow, and `npm run package:edgekit` for EDGEkit's local builds) and puts package.json back byte for byte. The Marketplace, GitHub and Nexus get the plain copy. A unit test holds the source to no such entry and no `enabledApiProposals`.

Step 4 as expected on 2026-12-24 (this session, 0.0.73: both copies packaged, the entry in EDGEkit's copy only, package.json's hash the same before and after). **Steps 1 and 2 as expected by script on 2026-12-24** (EDGEweb, EDGEkit 1.143.4, the copy packaged for EDGEkit at `9280b3d`: the book in the header, and its page in a tab of the editor). **Step 3 as expected by script the same night** (EDGEweb, plain VS Code 1.151.1, the plain 0.0.74 package loaded as a development extension: no book in the header, no error notification, no line naming `viewContainer/title` in the renderer log; the palette's command opened a tab of the editor's own browser on the wiki's address, where the page did not load because the firewall blocks that test copy from the internet). So every step has passed by script. **The Release workflow's new step, Package it for EDGEkit, has not run: check it at its first run.**

## Search and Filter

EDGEdirector 0.0.63, built 2026-12-20 at the owner's word to EDGEweb the same day, for every EDGE tool: **Search decides what is in a view; Filter narrows whatever the view is showing**, the full list or a search's hits (the rule's full text is in EDGEweb's CLAUDE.md, Conventions). Every one of the five views has **Filter...** (the funnel) and **Clear the Filter**; the Animations view also has **Search...** (the magnifier) and **Clear the Search**. `src/core/viewFilter.ts` (`rowTest`), `src/viewFilter.ts` (`ViewFilter`), `headline` and `found` in `src/animationsView.ts`, `keep` in `src/core/animIndex.ts`.

**Before you start:** the game's files read to the end. A Desk with four scenes or more and a sequence, two of the scenes with a word in common in their names (such as "Alley talk" and "Alley fight"); a scene opened from a folder outside the Desk, so that **Recent** has a row. An EDGE Library with a made animation and an EDGEbuilder scene (as for "The Library and Project views"). No search and no filter on.

| Step | Do | Expect |
|---|---|---|
| 1 | Look at the title of each view: Desk, Project, Library, Sets, Animations | Each has a funnel whose tooltip reads **Filter...**. Animations also has a magnifier, **Search...**. No view has a button called Find |
| 2 | In the Desk click the funnel and type `alley`, slowly | A box titled Filter the Desk. A moment after each key the list narrows to the scenes with `alley` in their name. The view's own line reads Filter "alley": 2 of so many scenes and sequences |
| 3 | Press Enter | The box closes and the filter stays. A second button, **Clear the Filter**, is beside the funnel. New Scene and Refresh are still there |
| 4 | Click the funnel again and type `alley talk`, then `talk alley` | One scene either way: every word must be there, in any order |
| 5 | Type `zzqq` | One row: The filter "zzqq" keeps none of the scenes and sequences here. Clear the Filter shows them again. The Desk's welcome text does not show |
| 6 | **Clear the Filter** | The whole Desk again; the line and the clear button are gone |
| 7 | Filter the Desk by a word from the folder of the scene under **Recent** | That scene stays under Recent (a scene from elsewhere is known by where it is too); a Desk scene is kept only by its own name |
| 8 | In the Library view filter by part of the made animation's name; then by part of the EDGEbuilder scene's name | Only the matching row under its heading, with the heading's count as kept; the line says how many of how many rows. The eye still shows and hides the Library's other kinds, and the filter narrows those too |
| 9 | In the Sets view (with a set in use and two scenes on it) filter by one scene's name; then by the set's name | First: the set with only that scene under it. Then: the set with all its scenes |
| 10 | In Animations click the funnel and type `walk*` | As before 0.0.63: the tree keeps its shape, the line reads Filter "walk*": so many files, so many animations |
| 11 | With that filter on, click the magnifier and search `judy` | The view shows the search's hits as a flat list, **narrowed by the filter**: only animations for `judy` whose name starts with `walk`. The line reads both: Search "judy": so many found · Filter "walk*": keeps so many of them. The first row says how many, and that the filter narrowed them |
| 12 | **Clear the Filter** (the search stays on) | All the search's hits; the line reads Search "judy": so many found. Then put the filter back |
| 13 | **Clear the Search** (the filter stays on) | The filtered tree again, with the filter's own line |
| 14 | Search `judy`, then filter by `zzqq` | One row: The filter "zzqq" keeps none of the so many animations for "judy". Clear the Filter shows them again |
| 15 | Clear the filter, and search `zzqqzz` | One row: The search found nothing for "zzqqzz". Clear the Search goes back to the tree |
| 16 | Search a word with over 500 hits (such as `idle`), then filter by a rare word that only hits past the first 500 have | The rare hits show: the filter narrows all the search's hits, not only the first 500 shown |
| 17 | With a search on, switch **Only What Fits the Selected Actor** on (an actor track selected), then filter | The list is the search's hits that fit the actor, narrowed by the filter; the line still reads both states |
| 18 | Open the Command Palette and type `Filter...` | Five commands, told apart by their view: EDGEdirector Desk: Filter..., EDGEdirector Project: Filter..., and so on; and EDGEdirector Animations: Search... |
| 19 | **Look:** with a search and a filter both on in Animations, is it clear from the view's line and its buttons what each is doing, and how to clear each? | Yes or no |
| 20 | (0.0.65) In Animations search `judy sitting`, then `judy sit` | The same hits for both: a search takes loose words, so `sitting` finds what is named `sit`. A filter of `sitting` keeps nothing named only `sit`: a filter matches what was typed |
| 21 | (0.0.65) Set a filter in the Desk and fold the Desk view; in Animations set a search and a filter and fold it | (From 0.0.66) In each view's own name, which the folded view still shows: Desk (filter on); Animations (search and filter on), or (search on) with the search alone. The plain name again when cleared |
| 22 | (0.0.65) In the Library view, with the eye on, filter by a word that only a row under another tool's heading has | That heading is open, with the kept row in sight |
| 23 | (0.0.65) Filter a view that has one row by a word it has not; and the Sets view with one set and two scenes | "The filter ... does not keep the one row here. Clear the Filter shows it again."; in Sets the row and the line count the same things: 0 of 3 sets and scenes, none of the 3 sets and scenes here |

| Round | When | Who | On | Result |
|---|---|---|---|---|
| 1 | 2026-12-21 | The EDGEweb session, by script | 0.0.64 at `0250b98`. The game's folder had lost its `r6` that night, so Read the Game failed; the round used EDGEdirector's own cache of 2026-12-08 for the cast and the animation lists (14,016 files, 146,850 animations) | **Steps 1 to 18 as expected; step 19 is the owner's Look.** Desk: `alley` 2 of 8 scenes and sequences, either word order, `zzqq` gives the one row and no welcome text, a word of the Recent scene's folder keeps it. Animations: `walk*` 408 files, 3,419 animations; with the search `judy` on, the line read Search "judy": 2,183 found · Filter "walk*": keeps 8 of 2,183; each Clear kept the other; the filter reached past the first 500 (`idle` 9,791 found, `wheelchair` keeps 4); with the actor's toggle on 1,954 found, keeps 236. The palette named each command for its view. **Its notes, fixed in 0.0.65 (steps 20 to 23):** the search matched only parts of names (`judy sitting` found 0); a folded view showed nothing of a filter being on; "none of the 1 rows", and Sets counting sets in the row and sets and scenes in the line; a kept row under a shut heading in the Library. Left as it is: the Filter box opens empty after Clear the Filter (the filter was cleared), and the row is cut off in a narrow side bar (its tooltip has the whole text) |

| 2 | 2026-12-21 | The EDGEweb session, by script | 0.0.65 at `ea6c1fd`, the same cached lists | **Steps 20, 22 and 23 as expected; step 21 not.** 20: `judy sitting` found the same 69 as `judy sit` (most of them hold s-i-t inside "transition": a search matches parts of names, as before); the filter `sitting` kept 0 of the 69. 22: the Mesh heading stood open with its kept row. 23: "does not keep the one row here", and Sets with 0 of 3 sets and scenes in both places. **21:** an open view showed "filter on" beside its name, but a folded view showed only its name: this editor does not draw a view's description while the view is folded. **0.0.66** puts the words into the view's own name: Desk (filter on) |

| 3 | 2026-12-21 | The EDGEweb session, by script | 0.0.66 at `cf7b26f`, side bar 300 px | **Step 21 as expected:** a folded view shows the words in its name. The editor draws a view's name with capital initials: Desk (Filter On), Animations (Search On), Animations (Search And Filter On); the plain names after both Clears; no folded name is cut at 300 px. **Seen beside it, no step's:** on an open view the name is cut while the view's buttons show ("Animations (Search ..."); the line under the header still says the search and the filter in full. Left until the owner's Look on the folded names (DR25) |

| 24 | (0.0.67, from EDGEfx's finding of 2026-12-21: VS Code forgets a row's open or closed state once a filter has hidden the row) In Animations open two folders and a file under **Game**, fold nothing else. Set a filter that hides them (`zzqqzz` will not do: use one that keeps other files, such as `wheelchair`), then **Clear the Filter**. Then search a word and **Clear the Search**. In the Library, with the eye on, open another tool's heading, filter by a word it has not, and clear. In the Desk fold **Recent**, filter by a Desk scene's name, and clear. In Sets fold a set, filter by another set's name, and clear | Each time, after the Clear, the rows are as they were left: the two folders and the file open in Animations, the Library's heading open, **Recent** folded, the set folded. While a filter is on, what it kept is open, as before |

| 25 | (0.0.72, the owner's yes to EDGEweb of 2026-12-23, for every tool: one Clear button with one icon) In Animations set a search, then a filter; click the one Clear button in the title; click it again. Then, with both on, run **EDGEdirector Animations: Clear the Search** from the Command Palette | With the search alone the title has one Clear button (the same icon as every Clear, its tooltip Clear the Search). With both on there is still one, and it reads Clear the Filter: the first click clears the filter and keeps the search's hits; the button stays, now Clear the Search, and the second click clears the search. From the palette the search is cleared alone and the filter stays. The order in the title: funnel, Clear, magnifier. **This replaces what steps 11 to 13 say of two Clear buttons** |

**Steps 24 (0.0.67) and 25 (0.0.72): as expected by script on 2026-12-24** (EDGEweb, EDGEkit 1.143.4, 0.0.73 at `9280b3d`). Step 24's fault had been found by reading, not seen: before 0.0.67 a folder opened in Animations, or another tool's heading opened in the Library, would likely have come back folded after a filter or a search was cleared, as EDGEfx saw in its own views. Each view now keeps which rows are open itself (`OpenRows` in `src/viewFilter.ts`).

**Every scripted step up to 25 has passed (1 to 18 and 20 to 25).**

| Look | When | Who | On | Answer, word for word |
|---|---|---|---|---|
| Step 19 (DR24): "With a search and a filter both on in Animations, is it clear from the view's line and its buttons what each is doing, and how to clear each?" | 2026-12-25 | The owner, on the Overnight Results page (relayed by EDGEweb) | 0.0.73, the picture with one Clear button | "In the EDGEmods look above the filter icon was filled in when it was on and here it is still hollow and I'm thinking maybe when filter is on, the icon should be filled in? If you agree then it should be the norm across the tools." Not a plain yes: nothing said against the line or the Clear button, and one change asked for. EDGEweb agreed, so it is the norm for every tool: the filled funnel while a filter is on |

From that answer, and a second rule of the owner's the same day for every tool ("It stays as I left it: folded stays folded, in every tool", of a row folded by hand while a filter is on), **EDGEdirector 0.0.75**:

| Step | Do | Expect |
|---|---|---|
| 26 | (0.0.75) In each of the five views set a filter, look at the funnel, then clear the filter | While the filter is on the funnel is filled in (`$(filter-filled)`), in the same place, with the same tooltip, Filter...; clicking it opens the Filter box with the pattern in it. Cleared, the funnel is hollow again. The Command Palette lists one Filter... for each view, not two |
| 27 | (0.0.77) In the Library, with the eye on, set a filter that keeps a row under another tool's heading (the heading opens), fold that heading by hand, then change something that redraws the view (Refresh). In Animations set a filter narrow enough to open folders (40 files or fewer, such as `walk* player`), fold a folder the filter opened that also has a `*_loop` animation in it, press Refresh; change the filter's words to `*_loop` with no Clear between; then Clear the Filter; then set a new filter that finds something inside that folder (and in the Library one that finds a row under that heading) | The heading folded by hand stays folded while the filter is on, through the redraw. In Animations the folder stays folded under `walk*` and still under `*_loop`. After Clear the Filter the heading and the folder folded by hand under the filter are still folded ("folded stays folded"); every row not touched under a filter is as it was before any filter (step 24). The new filter after the Clear opens the heading and the folder to what it found; cleared again, they are folded as they were left |
| 28 | (0.0.78) Set a filter in the Desk; in Animations set a search and a filter. Then fold both views | Each view's name is unchanged: Desk, Animations, with no words in brackets. While the view is open and the side bar is wide enough, a short grey word follows the name: filter on; search and filter on. The line above the rows says the full state and the funnel is filled in, as before. Folded, the view shows its name only. This replaces step 21's expectation |
| 29 | (0.0.79) In Animations start a search, look at the magnifier, then clear the search. Look: with a search on, is it clear from the magnifier that a search is on? | While a search is on the magnifier is the marked one (`$(search-fuzzy)`), in the same place, with the same tooltip, and a click on it asks for a search as before. With no search it is the plain magnifier. Only one of the two shows. The Command Palette lists Search... once |
| 30 | (0.0.82, the owner's answer to DR28: a filled magnifier, EDGEweb's shared icon) In Animations start a search, look at the magnifier, then clear the search | While a search is on the magnifier is a filled one, in the theme's colour and the size of the plain one, in the same place, with the same tooltip; a click on it asks for a search as before. With no search it is the plain magnifier. The Command Palette lists Search... once. This replaces step 29's marked magnifier |

**Step 30: as expected by EDGEweb's run, two rounds, on 0.0.82 at `bf77d3f` (dated 2026-12-28 by EDGEweb), the pictures looked at: passed.** The outline magnifier, filled while a search is on, the outline again after Clear; the same pixel, size, colour and tooltip; a press opens the box with the last words; the Command Palette lists Search... once. **Every step of Search and Filter has passed, and the owner's Looks are answered.**

**Steps 26 to 29, and step 21 as step 28 rewords it: as expected by script on 2026-12-28** (EDGEweb, installed EDGEkit 1.143.4, REDbridge 0.24.0, no game, 0.0.79 at `f828006`, packaged by EDGEweb). 26: all five views (Desk 2 of 8, Library 1 of 4, Sets 2 of 5, Animations 408 files, Project 1 of 2 with two scratch scenes); the filled funnel opens the box with the pattern in it, and Escape keeps the filter. 27: twice in the Library, and in Animations on three folders: folded stays folded through Refresh, changed words and Clear; a new filter opens it; its Clear folds it. The step's words were at fault: `walk*` keeps 408 files and a filter opens folders only at 40 or fewer, so it opened nothing; the round used a narrower one, and the step now says `walk* player`. 28 and 21: the name unchanged, grey "filter on" or "search and filter on", the full line above the rows; folded, only the name. 29: `search-fuzzy` in the same place with a search on, the plain magnifier after; a click on it with a search already on was not tried. No side findings. **So every scripted step of this test has passed (1 to 18, 20 to 29).** Open: step 29's Look for the owner (DR28, two pictures on the Overnight Results page).

**The owner's Look at step 29 (DR28), on the Overnight Results page, 2026-12-28, relayed by EDGEweb, word for word:** "Yes, but I think the search magnifier should be filled to indicate it is on, like the filter icon gets filled when it is on. This should be the norm." So it is clear that a search is on, and the owner wants a filled magnifier in place of the marked one, in every tool that has a Search. VS Code's icon set has no filled magnifier; EDGEweb works out the wording and the icon for all tools, and nothing is built here before that comes.

Step 29 is the owner's yes of 2026-12-26 to "the search's button changes its icon while a search is on, as the funnel does"; the icon set has no filled magnifier, so the marked one is Claude's pick.

The owner's Look on the folded names (DR25, the Overnight Results page: "Is the view's own name the right place to say that a filter or a search is on, so that a folded view says it too?"), answered on 2026-12-26, relayed by EDGEweb: "No, if possible can we add the search and filter icons after the name to indicate this instead?" EDGEweb relayed with it that the owner said a folded view need not show anything. A view's name and the grey word after it take plain text only (from VS Code's API, not tried), so no icon can sit in the name itself; the icons that follow the name are the view's buttons, where the funnel is filled in while a filter is on. 0.0.78 takes the words out of the name (step 28). Put to the owner: whether the search's button should also change while a search is on.

## Play in Game through REDnode

EDGEdirector 0.0.40 with the game app 0.8.0, built 2026-12-07 ([the plan](play-through-rednode.html), agreed that day). **Play in Game** and **Stop in Game** call the game app's service through REDnode's editor channel; the folder way is gone. Nothing plays in the game here: the stand-in runs the game app's own steps and, with `--channel`, stands in for REDnode's channel too (it writes `REDnode\editor.json` under `LOCALAPPDATA` and answers on 127.0.0.1 with that file's token). It replaces steps 3 to 13 of [D5d Play in game, in VS Code](#d5d-play-in-game-in-vs-code) from 0.0.40 on. Not run in VS Code. The channel, the calls and the check were run by unit tests and by hand against the stand-in on 2026-12-07.

**Before you start:** as for D5d: its scene (Judy with two animation clips end to end, V with one clip) and a second scene with an actor and a clip. The game is not running. **Give the VS Code window and the stand-in the same scratch `LOCALAPPDATA`**, so the stand-in's `REDnode\editor.json` is the one EDGEdirector reads and no real REDnode's file is near. `npm run build` first. The stand-in: `node dist/director-standin.mjs --channel`, with the switches each step names. `edgedirector.gamePath` at a scratch game folder with `bin\x64\Cyberpunk2077.exe`, an empty `red4ext\plugins\REDnode`, and no game app in it, unless a step says otherwise.

| Step | Do | Expect |
|---|---|---|
| 1 | With no stand-in running, click **Play in Game**, then **Play Anyway** | At once (no wait of 8 s): the message that Play in Game needs EDGEdirector's app in the game, naming `EDGEdirector-app-0.8.0.zip`, with **Open the Download**. While the message is up the tab's line stays empty (from 0.0.43; in 0.0.42 the waiting line of step 6 came up under it). **Cancel**: the button reads Play in Game and the line is empty |
| 2 | Run **Copy the Development Game App into the Game** (the scratch folder) and click **Play in Game** again | A warning: the game is not running, or REDnode in it is not, with what to do (start the game, switch EDGEdirector on) |
| 3 | Start the stand-in with `--channel --unlinked`. **Play in Game** | A warning: REDnode runs, and the game is not linked to it yet; load a save |
| 4 | Stop it, start it with `--channel --no-app`. **Play in Game** | A warning: EDGEdirector's app is in the game's folder and is not running, with what to do |
| 5 | Stop it, start it with `--channel --deny`. **Play in Game** | The stand-in prints `editor-request "EDGEdirector" "edgedirector" "Deny"`. A warning in VS Code: you denied EDGEdirector in the game, and it holds until REDnode is started again. The button reads Play in Game |
| 6 | Stop it, start it with `--channel --allow-ms 5000`. **Play in Game** | After about 1.5 s the line reads "Waiting for the game: if REDnode asks there, answer its question". After 5 s it goes on by itself: Writing 1 workspot, Spawning 1 person, Starting the cast, **Playing in the game**; the button reads **Stop in Game**; the playhead runs. The stand-in prints `service "hello"`, `service "play"`, then `write`, `spawn`, `use` and the jumps |
| 7 | **Stop in Game**, then **Play in Game** again | The line says Stopped: the cast is removed; the stand-in prints one `remove`. The second play asks nothing and waits for nothing: the line starts within a second |
| 8 | Wait for the scene's end, then **Stop in Game** | The playhead stays at the end and the line says the scene has ended; then Stopped |
| 9 | While the scene plays, click **Play in Game** in the second scene's tab | The second tab plays. The first tab's button reads Play in Game and its line says another scene plays in the game now |
| 10 | While a scene plays from VS Code, open the stand-in's page (http://127.0.0.1:4173/), open another scene there and press **Play** | In VS Code, within a second or so, the tab's line says another scene plays in the game now, not in red, and its button reads Play in Game |
| 11 | Stop the stand-in, start it with `--channel --fail spawn`, **Play in Game** | The line turns red: Not played, Judy could not be spawned, with the stand-in's reason. The button reads Play in Game |
| 12 | Start the stand-in again with `--channel`, play the first scene, then the second scene from its tab, and stop the stand-in (Ctrl+C or a kill) while it plays | Within about 2 s, with no click, the playing tab's line turns red: the player stopped and its people are gone from the game. Its button reads Play in Game. From 0.0.43 the first tab's line "Another scene plays in the game now" is gone too |
| 13 | With the stand-in running and a scene from the Desk playing from VS Code, look at the stand-in's page | The status line ends "(from VS Code)" and the list marks the scene In the game |
| 14 | Look in the scratch `LOCALAPPDATA\EDGEdirector\play` after the plays | `alive.json`, `state.json`, `roots.json` and `editor.json`; no `request.json` |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-12-08, by script (EDGEweb's nightly; 0.0.42 at `65d36f3` with the stand-in at the game app 0.8.0; one scratch `LOCALAPPDATA` for both) | 1 to 14 | **12 of 14 as expected; steps 1 and 12 each with one fault.** Step 1: the message came 0.1 s after Play Anyway, and 1.6 s later the line under it read "Waiting for the game: if REDnode asks there, answer its question" (the wait was still counted while the message was up). Step 12: the red line came about 1.5 s after the stand-in was killed; the step's last sentence could not be done (no tab has **Stop in Game** then: the step's fault), and the other tab kept its stale "Another scene plays in the game now". Steps 2 to 11, 13 and 14 as expected: the refusals' words, `editor-request "EDGEdirector" "edgedirector" "Deny"`, the waiting line at 1.6 s and the play going on at 5.1 s, one `remove`, the second play with no wait, the end and Stopped, the taken-over tab, "Not played: Judy Álvarez could not be spawned: the stand-in was told to fail spawn", "Playing (from VS Code)", and the four files with no `request.json`. "Spawning 1 person" passed between two looks; it is in the stand-in's log. Each scene asks its own "will not match" question the first time |

| 2 | 2026-12-08, by script (EDGEweb; 0.0.43 at `b5d7f35`, the same trial) | 1, 6, 9, 12 | **As expected.** Step 1: the line stayed empty for the 4 s the message was watched. Step 6: the waiting line at 1.6 s, the play at 5.2 s. Step 9, then **Stop in Game** in the second tab: it read "Stopped: the cast is removed" and the first tab's line was empty. Step 12 as reworded: the second tab red, the first tab's line empty |

**0.0.43** has the fixes: the wait ends with the game's answer, so the waiting line does not come up under a message; a tab told that another scene plays is told when that play is over or its player is gone, and its line is cleared. Steps 12 and 13 are reworded (nothing is left to click after the player is gone; step 13 needs a scene from the Desk).

**Found in round 2, a fault older than this test:** with `edgedirector.gamePath` at a scratch game folder that has no archives, REDbridge processes piled up under the editor: 25 after about ten minutes of these steps (2 with the real game's folder), 68 at the end of round 1. The cause, by reading: a bridge EDGEdirector started that then could not load the game was never stopped, and every body and clip the preview asked for started another. **0.0.44** stops such a bridge, lets every caller wait for one start, and does not start another for the same folder for 30 s (**Read the Game** tries at once).

**The count on 0.0.44 (2026-12-08, by script, EDGEweb, at `911a109`): the pile-up is gone.** The same scratch folder, about ten minutes, two scenes open, 56 Play in Game and Stop in Game, 56 Frame clicks and scrubbing; REDbridge.exe counted every 20 s, 29 times: 1 at 26 of them and 2 at 3. The constant one is REDcode's own bridge, so EDGEdirector's own was 0 or, for a moment, 1. The log had one line about every 34 s: "REDbridge could not read … It is stopped" (with two full stops before "It is stopped", since taken out; the log line only, no new version). With the real game's folder: 2 at each of six counts, as before. One slip of the script, for the record: with the real game's folder set it pressed **Play in Game** once; EDGEdirector answered that the app in the game's folder is older than it needs (0.8.0), and Cancel was pressed. Nothing was written to the game's folder; only the installed app's version was read.

## The viewpoint

EDGEdirector 0.0.48 with the game app 0.9.0, built 2026-12-08 at the owner's word, from Test E's E5 (docs/design.md, "The viewpoint"): where V stands and looks when a scene starts in front of V. `viewOf`, `setView`, `keptView` in `src/doc.ts` (`anchor.view`); `frameOf` in `director/play.mjs` puts the scene so that V is at the viewpoint; the inspector's **Viewpoint** in `webview/editor.ts`; the pink mark, `look` and `viewNow` in `webview/preview.ts` (`edgedirectorPreview.state().view` and `.camera`). 120 unit tests. Seen in a headless browser with the harness (the boxes, the mark, both buttons). Not run in VS Code; in the game it is the owner's (Test E, E15 and E16).

**Before you start:** as for D3 Preview. A scene on the Desk in front of V (no set, no place) with one actor already chosen, from before this build if there is one. No game running.

| Step | Do | Expect |
|---|---|---|
| 1 | Open the scene and click an empty part of the timeline | The inspector has **Viewpoint** under Set: a note, Right 0, Forward -3, Turn 0, and the buttons **Look from Viewpoint** and **Viewpoint from View**. The preview has a pink mark 3 m behind the origin: a ring on the ground, a post, a small frame and an arrow that point at the actors. `state().view` is `{ x: 0, y: -3, yaw: 0 }`. The scene is not marked unsaved |
| 2 | Type Right 1, Forward 2, Turn 180 | The mark moves with each: 1 m right, 2 m ahead of the origin, pointing back at the actors. The scene is unsaved; its file, once saved, has `"view": { "x": 1, "y": 2, "yaw": 180 }` in `anchor`. Ctrl+Z takes each back |
| 3 | Click **Look from Viewpoint** | The preview looks from the mark, at eye height, the way it points; the pink mark is not drawn while the view is there. `state().camera.at` is `[1, 1.7, -2]` for step 2's numbers. Orbit away: the mark is drawn again |
| 4 | Click **Frame**, orbit to a view you like, click **Viewpoint from View** | The viewpoint's three numbers change to where the view's camera is over the ground and the way it looks; the mark is under the camera (not drawn until the view moves off it) |
| 5 | Add an actor track and choose an actor for it | The new actor's Turn is the viewpoint's Turn plus 180 (180 with the viewpoint's Turn at 0): it faces against the way V looks. The actor from before keeps its Turn |
| 6 | Look: is the pink mark clear as "where V stands and looks", and does Look from Viewpoint show the scene as you would expect V to see it? | A picture of the preview with the mark, and one from the viewpoint |
| 7 | Choose a set for the scene (or give it a place at a pin); then take it off again | With a set or a place: no Viewpoint section, no pink mark. Taken off: both are back; after a place (not a set) the viewpoint's numbers are as they were |
| 8 | Open a sequence's tab | No Viewpoint section and no pink mark |
| 10 | (0.0.49) Rest the pointer on an EDGEbuilder scene's row in the Library or Project view; click its **+** and read the name box; make the scene and read the inspector's Set section | The row's tooltip, the name box's prompt and the Set section's note each say that the scene plays where the EDGEbuilder scene is in the world, and that **Remove Set** frees it |
| 9 | With the stand-in (`node dist/director-standin.mjs`, as in DR1), open the scene of step 2 in its window and press Play | The stand-in's printed spawns put the actors so that the stand-in's V is at the viewpoint. With the viewpoint at Right 1, Forward 2, Turn 180 and V facing north, an actor at the scene's origin is spawned 1 m east and 2 m north of V, and an actor with Turn 0 faces south. Say the places printed, and V's |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-08 | **By script (EDGEweb's nightly, 0.0.51 at `2a8998c`, the stand-in at the game app 0.9.0): 10 of 10 as expected**; step 6's two pictures go to the owner as a Look. Step 2's file had `"view": {"x":1,"y":2,"yaw":180}`; step 3's camera was at `[1, 1.7, -2]`; step 5: a new actor got Turn 79 with the viewpoint's at 259, and the older actor kept 0; step 7: a set and a place at a pin each take the section away, and after the place the numbers were back; step 9: the stand-in spawned the actor at the scene's origin 1 m east and 2 m north of V, facing south. Seen: when a scene opens with the viewpoint nobody set, the mark is close to the preview's camera, so its post and frame filled the left foreground: 0.0.52 draws only the ring and the arrow on the ground while the view is within 2.5 m of it |
| The owner's Look, step 6 | 2026-12-09 | On the Overnight Results page, from EDGEweb's two pictures of 0.0.51 (relayed by EDGEweb): "Looks good." Step 6 passes |
| The owner, by eye | 2026-12-08 | In the F5 window on 0.0.48, six steps given in chat (the section and the mark; typing Forward and Turn; Look from Viewpoint; Viewpoint from View; a new actor's Turn; none on a set or in a sequence): "V1-V6 all pass." These are steps 1 to 5, 7 in part and 8 of this test. The owner asked whether the viewpoint needs a gizmo to turn and tilt it: answered in chat, nothing built |

**0.0.49 (2026-12-08), at the owner's word:** plainer words for what the **+** on an EDGEbuilder scene does (it fixes where the scene plays), in the row's tooltip, the name box's prompt and the inspector's Set note. Step 10. It passed by script with round 1.

## Lines, in the editor

EDGEdirector 0.0.54, built 2026-12-12 on the owner's yes to [the lines plan](lines.html) (LN1, with the picker of LN2): an actor's track gets a line lane under it, and one of the game's own lines is picked onto it from a voice of the game. `src/line.ts`, `src/linePicker.ts`, `src/core/lipsyncLines.ts` (REDcode's, copied), the rules in `src/doc.ts`; 8 unit tests in `test/line.test.ts`. The page was seen in a headless browser with the harness, and the line list was read from the real game (2.51) by a script. Not run in VS Code. Lines do not play in the game, and the preview does not speak them yet.

**Before you start:** as for D2 Clips, part 2 (the game's files and REDbridge 0.14.0 or later; no game running). A scene with two actor tracks: Judy with two animation clips, and a second track with no actor. A second scene open in another tab.

| Step | Do | Expect |
|---|---|---|
| 1 | Select Judy's track (click its name) | The inspector has **Add Line Lane** under Change Actor |
| 2 | Click **Add Line Lane** | A lane named Lines stands right under Judy's track, tagged "Line · Judy Álvarez", selected. Its inspector has Speaker Judy Álvarez, Voice "Not chosen yet", and **Add Line...**, **Choose Voice...**, **Remove Line Lane**. The toolbar has **Add Line** in place of Add Clip. Judy's track no longer offers Add Line Lane. **Add Track**'s menu has no Line |
| 3 | Put the playhead at 1 s and click **Add Line** | A list "Whose voice for Judy Álvarez?" opens with the game's voices; the first row is `judy`, marked "fits Judy Álvarez", with its number of scenes |
| 4 | Choose `judy` | A list "A line of judy" opens and fills as the game is read: each row has a line's words, its length in seconds, and its scene's file name. Typing words narrows it |
| 5 | Type a few words of a line and choose one | A clip lands on the lane at 1 s, as long as the line, labelled with its words, selected. The inspector has Says (the words), Speaker, Line id, Voice file, Lip sync, and under **In the game** "Lines do not play in the game yet". The lane's Voice reads judy |
| 6 | Put the playhead half a second after that line's end and add a second line (double-click the lane there works too) | The voice is not asked for again. The second line lands; its **In the game** also says it is too soon for the game, with the gap in seconds and "about 3 s". Rest the pointer on it: the tooltip has Says, Speaker, When, and a line "Too soon after the line before it" |
| 7 | Drag the second line right until it starts more than 3 s after the first one's end | The "too soon" note is gone |
| 8 | Try to drag a line's end edge; select a line and look at **Split**; try the inspector's Length | The edge does not move and the line says a line is as long as its voice; Split is greyed; Length is a fact, not a box |
| 9 | Drag Judy's track's name below the second actor's track | Judy's track and its lane move together. Then drag the lane's own name: it does not move, and the line says it stays under its actor |
| 10 | Select Judy's track (no clip selected), press Ctrl+C, go to the second scene's tab and press Ctrl+V | The line says the track is copied with 2 clips and 2 lines. The second scene gets Judy's track with its lane under it and both lines |
| 11 | Save, close the tab and open the scene again | The lane, its voice and its lines are as they were |
| 12 | Select Judy's track and click **Remove Track**; then Ctrl+Z | The track and its lane go together, and come back together |
| 13 | Select the lane and click **Change Voice...**; choose another voice; click **Add Line** | The list shows `judy` first as "chosen now". After the choice the lane's Voice is the new one, and Add Line lists that voice's lines. The lines already on the lane stay |
| 14 | Add a line lane to the track with no actor, and a line to it | The voice list has no "fits" row. The line's **In the game** says it has nobody to say it |
| 15 | Look: are a line lane and its lines easy to tell from the actor's own clips, and do the words read well on the clips? | A picture of the editor with Judy's track, her lane with two lines, and one line selected |
| 16 | (0.0.55) Put the playhead inside a line, then outside it; mute the lane | Inside, the preview's line at the bottom of the view starts with the speaker and the words in quotes (`Judy Álvarez: "..."`), and `edgedirectorPreview.state().said` has one entry with `who` and `text`. Outside, and with the lane muted, it does not |
| 18 | (0.0.86) On one lane put a second line so that it starts 4 s after the end of the first, then move it to 5 s after | At 4 s the second line is marked too soon: its tooltip and **In the game** say the game needs about 4.5 s after a line before the same actor speaks again (it was 3 s before 0.0.86, so 4 s passed unmarked). At 5 s the mark is gone |
| 17 | (0.0.55) Give a lane the voice `takemura` (or another who speaks Japanese) and add one of the Japanese lines | The list, the clip and Says show the translation in plain words, with no `<kiroshi ...>` markup |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-12 | **By script (EDGEweb, 0.0.54 at `1d4abce`, its own REDbridge 0.23.0, no game running): steps 1 to 14 as expected; step 15 pictured for the owner's Look, not judged.** 810 voices; `judy` first with "58 scenes · fits Judy Álvarez"; typing "happy" narrowed Judy's 1,709 lines to 6; the too-soon note read 0.57 s and went when the line was dragged to 3 s after. Timings, the first time: the voices list had its rows 0.3 s after Add Line; Judy's lines showed "Reading the game's lines..." until 2.5 s and were complete at 3.3 s; Panam's (84 scenes, 2,677 lines) first rows at 1.1 s, complete at 2.4 s; no row seen to jump while filling. **Found: Takemura's Japanese lines showed the game's markup as their words** (`<kiroshi l="jpn" o="..." t="Good evening, V." .../>`), in the list, in Says and on the clip: **fixed in 0.0.55** (`plainWords` in `src/line.ts`: the translation is the words; step 17). Seen, left as they are: a voice chosen and then Escape on the line list still sets the lane's voice; no status line after Add Line Lane or Paste; with Snap on a ruler click near a clip's edge lands on the edge (as built) |

| 3 | 2026-12-30 | **Step 18 as expected, by the EDGEweb session's run on 0.0.86 in EDGEkit, with a scratch scene: passed.** With the next line 4.0 s after, the tooltip and In the game both say about 4.5 s; at 5.0 s the mark is gone. Every step of this test has passed |
| 2 | 2026-12-12 | **By script (EDGEweb, 0.0.55 at `ef9beb6`): steps 16 and 17 as expected.** Inside a line the preview read `Judy Álvarez: "Heeeeey, V!"` with one entry in `said`; outside, and with the lane muted, none. Takemura's 1,113 lines listed in plain words ("Good evening, V."), no markup in the list, on the clip or in Says. Seen, as meant: a line on a lane whose actor's track has no character still shows in the preview (the preview shows what the lane holds; **In the game** says it is left out). Every step but the Look has passed |

| The owner's Look, step 15 | 2026-12-12 | On the Overnight Results page, from round 1's picture on 0.0.54 (relayed by EDGEweb): "The one line track seems to be showing markup <kiroshi l="jpn" o="". That is the fault fixed in 0.0.55, seen in the old picture; the question itself is not answered. A fresh picture on the newest build is asked of EDGEweb, with the same question |
| The owner's Look, step 15, again | 2026-12-26 | On the Overnight Results page, on the fresh picture (relayed by EDGEweb): "yes". Every step of this test has passed |

**0.0.55 (2026-12-12):** the fix above, and the preview shows a line's words with who says them while the playhead is in the line (step 16; `state().said`).

## Lines, in the game app

EDGEdirector 0.0.58 with the game app 0.11.0, built 2026-12-13 (LN4 of [the lines plan](lines.html)): the game app swaps a scene's lines archive in, spawns each speaker with a tag, starts each line's scene at its time and lets a line end before its speaker is removed. `director/play.mjs` (`say`, `quiet`, the swap in `play`), `linesFor` in `src/lineFiles.ts`, the stand-in's `swap`, `line` and `line-end`; 5 unit tests in `test/linePlay.test.ts`. Not run in VS Code or against the stand-in by hand. In the game it is the owner's [Test K](#test-k-spoken-lines).

**Before you start:** as for "Lines, the scenes" (EDGEquest's writer in the same VS Code), and the stand-in for the game with its channel: `node dist/director-standin.mjs --channel` with a scratch `LOCALAPPDATA`, as for "Play in Game through REDnode". A saved scene with Judy on a track with an animation of 20 s, a line lane with a line at 3 s and one at 12 s; the output channel says the lines' scenes were written.

| Step | Do | Expect |
|---|---|---|
| 1 | Press **Play in Game** | The stand-in prints `swap ["edgedirector_lines.archive"] {"refresh":false}` before any `spawn`; Judy's `spawn` has `"tags":["edgedirector_t1"]` (her track's id); about 2 s into the scene (a second before the line) it prints `line "edgedirector_line_01"` with her id, then `line-end`; the second line follows as `edgedirector_line_02`. The game app's notes (its window at http://127.0.0.1:4173/) say the scene speaks lines and not to save the game while one is said |
| 2 | Press **Play in Game** again when it has ended | No second `swap`: the game has this scene's lines already |
| 3 | Start the stand-in with `--line-ms 6000`, play, and press **Stop in Game** just after the first `line` | The window reads "Waiting for a line to end"; `remove` is printed only after `line-end`; then Stopped |
| 4 | Add a third line, save (the output says 3 lines' scenes are written), and play | A new `swap`, and three `line` prints |
| 5 | Change a line (delete it and add another) and press **Play in Game** without saving | The scene plays without lines: the notes say the scene's lines changed since their game scenes were written, and to save. No `swap`, no `line` |
| 6 | Start the stand-in with `--no-lines` and play the saved scene | The notes say the lines are left out and need REDnode 0.92.3 or later; the cast plays; the `spawn` has no tags |
| 7 | Open the scene in the game app's window (the stand-in's page) and press **Play** there | The same as step 1: the swap, the tag, the lines |
| 8 | Select a line in VS Code and look at **In the game** | No "Lines do not play in the game yet" any more. A line too soon after the one before still says so |
| 9 | (0.0.59, the game app 0.11.1) Play the saved scene and look at the stand-in's page, at the tab's line in VS Code and at the output channel; then repeat step 5 (the lines changed and not saved) | The page's **In the game** list has the play's notes first, in yellow: that the scene speaks lines and not to save while one is said. The tab reads "Playing in the game; 1 note from the game: see EDGEdirector's output, or the game app's window", and the output has the note after "In the game:". With the lines left out the tab's line is red and says "1 of something left out"; the page and the output have the reason |
| 10 | (0.0.59) With `--line-ms 6000`, press **Stop in Game** during a line | The tab reads "Waiting for a line to end in the game" until the line has ended, then Stopped |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-13 | **By script (EDGEweb, 0.0.58 with the game app 0.11.0 at `39fd11b`, against the stand-in with its channel; EDGEquest's main at `e2242a3`): steps 1 to 8 as expected, but for the play's notes.** The swap came before the spawn; Judy's spawn had `"tags":["edgedirector_t1"]`; `line "edgedirector_line_01"` 2.0 s after the first jump for a line at 3 s, the second at 11.0 s for one at 12 s; a second play made no swap; with `--line-ms 6000` Stop waited ("Waiting for a line to end"), and `remove` came at the line's end; a third line saved gave a new swap and three lines; lines changed and not saved, and `--no-lines`, played without tags, swap or lines. **Found: the play's notes were written to the play's state and shown nowhere**, neither in the app's window nor in VS Code, so "This scene speaks lines..." and "The lines are left out..." were not seen: **fixed in 0.0.59 with the game app 0.11.1** (steps 9 and 10). Seen: the VS Code tab kept "Playing in the game" while the app waited for a line (step 10 now); the stand-in started the line the editor marks too soon, since its made-up line had ended by then (the game decides that by whether the first scene still runs) |
| 2 | 2026-12-14 | **By script (EDGEweb, 0.0.59 with the stand-in at the game app 0.11.1, at `84147aa`): steps 9 and 10 as expected.** Step 9: the window's In the game list has the play's note first, in yellow ("This scene speaks lines. Do not save the game while a line is being said..."), the tab reads "Playing in the game; 1 note from the game: see EDGEdirector's output, or the game app's window", and the output has the note. With a line changed and not saved, the tab's line is red and counts "1 of something left out", the window and the output say the lines are left out and to save the scene, and the stand-in printed a spawn with no tags, no swap and no line. Step 10 (`--line-ms 6000`): Stop 2.4 s into a line gave "Waiting for a line to end in the game" for 3.4 s, then "Stopped: the cast is removed"; the stand-in's remove came with the line's end. So every step has passed by script; in the game it is the owner's Test K |

## Lines, the scenes

EDGEdirector 0.0.56, built 2026-12-12 (LN3 of [the lines plan](lines.html)): when a scene with lines is saved, each line is written as a small game scene by EDGEquest's writer and packed into `lines` beside the scene's file. `src/lineScenes.ts`, `src/lineFiles.ts`, `writeSceneLines` in `src/extension.ts`; 5 unit tests in `test/lineScenes.test.ts`. The request was tried against EDGEquest's real writer and the game's files by a script. Not run in VS Code.

**Before you start:** as for "Lines, in the editor", and **EDGEquest with its speaking scene writer** in the same VS Code (EDGEquest's main at `7ca0b72` or later, which looks a line up through REDcode's bridge too; its 0.2.0 when released). With that EDGEquest step 1's output names no warning for one of the game's own lines. A scene saved on the Desk with Judy on a track with an animation clip.

| Step | Do | Expect |
|---|---|---|
| 1 | Add a line lane to Judy's track and a line at 2 s. Save | Within a few seconds the output channel (EDGEdirector) has "Lines: 1 line's scene is written and packed". The scene's folder on the Desk has `lines` beside the scene's file, with `archive\mod\edgedirector\lines\slot_01.scene`, `packed\edgedirector_lines.archive` and `lines.json` (`"lines": 1`) |
| 2 | Run **EDGEdirector: Write the Lines' Scenes** from the Command Palette | A message says the lines' scenes are up to date. Nothing in `lines` changed (the files' times) |
| 3 | Drag the line to 5 s and save | Nothing is written: a line that only moves keeps its scene. `lines.json` has the same `at` |
| 4 | Add a second line 10 s later and save | The output says 2 lines' scenes are written and packed; `slot_02.scene` is there; `lines.json` says 2 |
| 5 | Select the clip of the second line and look at **In the game**; then delete Judy's animation clip and look again | With the animation: only "Lines do not play in the game yet". Without it: also "its actor has no clip the game can play, so nobody is there to say it". Undo |
| 6 | Change something that is not saved, and run **Write the Lines' Scenes** | A warning: save the scene first |
| 7 | Delete both lines and save | The output says the scene has no line the game can speak. `lines\archive` and `lines\packed` are gone; `lines.json` says 0 |
| 8 | Disable EDGEquest (or use a window without it), add a line and save; then run the command | The output says the lines' scenes were not written and that it needs EDGEquest with its speaking scene writer; the command says the same in a warning. The line stays on the lane |
| 9 | Open a scene whose line was added with 0.0.54 or 0.0.55 (round 1's "Line one") and select that line | **In the game** says it was picked by an older EDGEdirector and to delete it and add it again |
| 10 | (0.0.57) Add a line to a scene and save; look in `lines\archive\mod\edgedirector\lines` and at the output | 32 scene files, `slot_01.scene` to `slot_32.scene`, and `slots.questphase`. The output's line names no warning about scenes with no lines. `lines.json` says 1 line |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-12 and 13 | **By script (EDGEweb; steps 1 to 9 on 0.0.56 at `3da4ab4`, step 10 on 0.0.57 at `8fe0ce4`; its own REDbridge 0.23.0, EDGEquest's main at `e2242a3`): all ten as expected.** One line: `slot_01.scene` 8,352 bytes, the packed archive 8,192 bytes, `lines.json` with `"lines": 1`, a second or two after the save; a moved line wrote nothing; two lines wrote `slot_02.scene` too; the command said up to date, or to save first; no lines left removed `archive` and `packed`; without EDGEquest the output and the command said what is needed. Step 10: 32 scene files (the empty ones 3,525 bytes each) and `slots.questphase` (53,360 bytes), the archive 69,632 bytes, within 165 ms. **Found, EDGEquest's (told to its session by EDGEweb):** with REDcode in the same window EDGEquest's writer is handed REDcode's shared bridge, which has no `locLines`, so every write warns that the line "has no subtitle entry in the game (it could not be looked up)" though it is one of the game's own lines. The scenes are written all the same; EDGEdirector passes the warning on as EDGEquest's |
| 2 | 2026-12-14 | **By script (EDGEweb, 0.0.59 at `84147aa`, EDGEquest built from `7ca0b72`, REDcode's main 0.10.19 in the same window): step 1 as expected, with no warning.** The output has "Lines: 1 line's scene is written and packed" and no "EDGEquest says"; `lines.json` has `"warnings": []`; EDGEquest's own log has only its note for the 31 slots with no line, which EDGEdirector does not pass on |

## Made animations in the game

EDGEdirector 0.0.63 with the game app 0.12.1 (0.0.62 with 0.12.0 and five fixes from a review, before anything ran), built 2026-12-20 (MA1 to MA3 of [the plan](made-animations-in-the-game.html)): a scene carries its own packed copy of the game files of the made clips it uses, in `clips` beside its file, and the game app swaps that archive in before it writes the workspots. `src/clipFiles.ts`, `gameFileOf` in `src/core/made.ts`, `cuesOf(doc, made)` in `src/cues.ts`, the swap in `director/play.mjs`. This is the VS Code part, against the stand-in; in the game it is the owner's Test L.

**Before you start:** REDcode in the same VS Code, with a project open that has a made clip (REDcode's Add a Clip from GLB makes one with no key; its `.anims` must be under the project's `source/archive`), and REDbridge with the game's files, for the pack. The stand-in for the game with its channel: `node dist/director-standin.mjs --channel` with a scratch `LOCALAPPDATA`, as for "Play in Game through REDnode". A saved scene on that Desk with an actor of the clip's rig and one of the game's animations on their track.

| Step | Do | Expect |
|---|---|---|
| 1 | In the Animations view (or the Project view) add the made clip to the actor's track, after the game's clip. Select it and read **In the game** in the inspector | No "Left out of the game" line for it. Its tooltip counts no note for it |
| 2 | Save the scene. Read the output channel | "Made clips: 1 made clip's game file is copied and packed for the game". Beside the scene's file: `clips/archive/<mod>/anims/<name>/<name>.anims`, `clips/packed/edgedirector_clips.archive`, and `clips/clips.json` naming the clip's id with its `set` and `anim` |
| 3 | Save again with nothing changed | No new line in the output; the archive's time is as it was |
| 4 | Press **Play in Game**, then **Play Anyway** if asked | The stand-in prints `swap ["edgedirector_clips.archive"]` before `write`, and (from 0.0.65) the `write` line names each clip with its set and its animation, `c2 = <mod>\anims\<name>\<name>.anims : <name>`. The question, if it came, has no line about a made animation |
| 5 | Stop, and play again | No second `swap` of the clips archive |
| 6 | Overwrite the clip's `.anims` in the project with other bytes (a copy of another made clip's file will do), and press **Play in Game** without saving the scene | The output says the clip was copied and packed again, and the stand-in prints the swap again |
| 7 | In the stand-in's window (http://127.0.0.1:4173/) open the same scene and press **Play** | It plays the made clip too: the strip shows it as played, and no note says it is left out |
| 8 | Delete the folder `clips` beside the scene's file. In the stand-in's window go back to Scenes, open the scene and read its notes | A note says the made animation is left out because its game file is not with the scene, and says to save the scene in VS Code |
| 9 | In VS Code run **EDGEdirector: Write the Scene's Made Clips** | A message says the clip's game file is copied and packed; the folder is back |
| 10 | Close the REDcode project (the clip is not in the Library). Select the clip in the scene, then save the scene, then press **Play in Game** | **In the game** still has no "Left out" line: the scene has its own copy. The save changes nothing in `clips`. The play still names the made clip's set in the workspot, with no new `swap` |
| 10b | With the project still closed, delete `clips/archive` (leave `clips.json`), and save the scene | The output says a made animation is left out because it is not in the open project or the Library; `clips/packed` is gone and `clips.json` names no clip. **In the game** on the clip now says it is left out, in the open tab, with no need to open it again (from 0.0.65; the tooltip counts the note too) |
| 10c | (Not a hand step any more: a pack that fails leaves the scene's copy as it was. It cannot be made to fail from the settings, since a bad `edgedirector.bridgePath` is passed over for REDcode's own. `test/clips.test.ts` covers it with a packer that fails) | |
| 11 | Remove the made clip from the scene and save | `clips/archive` and `clips/packed` are gone; `clips.json` names no clip |
| 12 | (0.0.65) With the scene's tab open and the clip showing no Left out line, close the REDcode project (the clip not in the Library, and `clips` deleted beforehand); then open the project again | The clip's **In the game** gains the Left out line when the project closes, and loses it when the project is open again, with the tab left open |

| Round | When | Who | On | Result |
|---|---|---|---|---|
| 1 | 2026-12-21 | The EDGEweb session, by script, against the stand-in with its channel (never the game), with a clip REDcode made on an earlier night | 0.0.64 at `0250b98`, the stand-in at the game app 0.12.1 | **Steps 1 to 3, 5 to 10 and 11 as expected; 4 in part, 10b and 10c not.** As expected: the made clip with no In the game part; "Made clips: 1 made clip's game file is copied and packed for the game" with the three files beside the scene; nothing written again when nothing changed; `swap ["edgedirector_clips.archive"]` before `write`, and none at a second play; a changed `.anims` copied and packed again at Play with no save; the stand-in's page played both clips; with `clips` deleted its page said the made animation is left out and to save the scene in VS Code; the command put the files back; with the project closed the clip kept playing from the scene's copy; the clip removed cleared the folder. **Step 4:** the stand-in's `write` line named the clips `c1`, `c2` only, so the made clip's set could not be read there: the stand-in prints each clip's set and animation from 0.0.65. **Step 10b:** the files and the output were as expected, but the open tab's inspector did not gain the Left out line until the tab was opened again: fixed in 0.0.65 (the open tabs are told when a scene's copy changes, and when the project opens or closes; step 12). **Step 10c:** the pack did not fail, since a bad `edgedirector.bridgePath` is passed over without a word for REDcode's own REDbridge: the step was wrong, and is a unit test now |

| 2 | 2026-12-21 | The EDGEweb session, by script, against the stand-in | 0.0.65 at `ea6c1fd`. The project was closed by taking its folder out of a two-folder workspace, so the tab stayed open | **Step 4 as expected** (the `write` line named `c1 = base\...\wa_mantisblade_finisher.anims : finisher_mantis_blades_01` and `c2 = dirproj\anims\woman_stands_relaxed_pumps\woman_stands_relaxed_pumps.anims : woman_stands_relaxed_pumps`). **10b and 12 in part:** the open tab's tooltip gained and lost the note by itself within seconds, but the inspector, with the clip still selected, kept its old text until the clip was clicked again. **0.0.66** draws the page again when the made animations at hand change |

| 3 | 2026-12-21 | The EDGEweb session, by script, against the stand-in | 0.0.66 at `cf7b26f` | **Steps 10b and 12 as expected.** With the clip left selected and no click, the inspector gained the Left out line 0.17 s after the save (10b), 0.18 s after the project closed, and lost it 0.16 to 0.17 s after the project was opened again (12, twice each) |

**Every hand step has passed by script against the stand-in** (10c is a unit test). In the game it is the owner's Test L.

## Button states

EDGEdirector 0.0.60. The scene editor's buttons answer as EDGEfx's do: `media/buttons.css` is EDGEfx's file, taken as it is (the owner's word to EDGEweb, 2026-12-19, for every tool). No feature changed. The game app's window keeps REDnode's UI kit. F5, **Run EDGEdirector**, a scene open with an actor and two clips.

| Step | Do | Expect |
|---|---|---|
| 1 | Point at **Split**, at the play button, and at a button in the track's inspector (**Copy Track**, **Change Actor...**) | Each gets a yellow border and yellow text with a faint yellow fill, at once, with no shadow and nothing moving |
| 2 | Click the snap button, then the loop button | Each flashes a stronger yellow fill for a moment at the click, and stays yellow (border and text) while it is on. It was cyan before |
| 3 | Press and hold a button | The stronger fill stays while it is held |
| 4 | Select nothing and point at **Split** (greyed) | Faded, and it does not answer the pointer |
| 5 | Open the **+ Track** menu and point at its rows | A row gets yellow text and a faint fill, with no frame round it; its kind's coloured stripe stays at the left |
| 6 | Have a script call `click()` on the play button (the harness, or the page's console) | The same flash as a real click |
| 7 | Switch VS Code to a light theme and point at a button | The yellow is a dark yellow that reads on white |
| 8 | **Look:** do the editor's buttons answer clearly, and fit the rest of the page? | Yes or no |
| 9 | (0.0.61) Have a script call `click()` on the play button with the scene stopped, and read the button's classes every few milliseconds | `hit` is on the button for about 100 ms after the first frame drawn, though starting the preview takes longer than that |
| 10 | (0.0.64, EDGEfx's file at `f48c8db`, the owner's yes of 2026-12-20) Click in the page, then press Tab until a toolbar button has the keyboard's focus | The button has a cyan ring, 1 px, 2 px off it (`#19f3ff`; `#007f99` in a light theme). A click with the mouse shows no ring |

| Round | When | Who | On | Result |
|---|---|---|---|---|
| 1 | 2026-12-19 | The EDGEweb session, by script (real pointer moves; values read from the page) | 0.0.60 at `a3f0b5d`, the theme REDnode HUD, a scene "Button Test" | Steps 1 to 5 and 7 as expected: pointed at, the border and text are `rgb(252,238,10)` with a faint fill and no transition; held or hit, a stronger fill; on, a yellow border and text; disabled, opacity 0.45 and no answer; the menu's rows with no frame and their stripe; `#7a6b00` in a light theme. The inspector's buttons kept their flash (no redraw). **Step 6 nearly failed:** on the play button `hit` showed for about 2 ms, since starting the preview took longer than the flash. Step 1's words were wrong (a clip's inspector has no button): reworded. Step 8's Look is on the owner's page |

| 2 | 2026-12-20 | The EDGEweb session, by script | 0.0.61 at `73f182c`, the same scene | Step 9 as expected: on Play, `hit` stayed for about 104 ms after the first frame (which came 111 ms after the call in one run, 2 ms in another). A fast real click on Snap: about 106 ms, twice |

| Look (step 8) | 2026-12-20 | The owner, on the Overnight Results page (relayed by EDGEweb, word for word) | 0.0.61, a picture of the toolbar | "Do the editor's buttons answer clearly, and fit the rest of the page?": **"Yes"** |

**EDGEdirector 0.0.61** counts the flash from the next frame drawn (step 9): passed in round 2. **Passed:** every step by script, and the owner's Look. **EDGEdirector 0.0.64** takes EDGEfx's file again for the cyan keyboard focus ring (step 10): not run.

## Copy and paste across scenes

EDGEdirector 0.0.46, built 2026-12-08 at the owner's ask during Test D: what is copied in one scene's tab can be pasted in another's, and a whole track can be copied. Until then Copy was kept in each tab by itself. The extension now holds what was copied and tells every open scene's tab (`held`, `tellHeld`, `heldFor` in `src/editor.ts`; page messages `copy`, `clipboard`, `paste`); `pasteTrack` and `isHeld` in `src/doc.ts` (1 unit test). Sound files of a copied clip are copied into the other scene's `audio` folder at Paste. Not run in VS Code or in a browser.

**Before you start:** as for D2 Clips, part 2. Two scenes on the Desk, both open in tabs: scene 1 with an actor track for Judy holding two animation clips, with a mark typed in (Right 1), and an audio track with a sound file clip; scene 2 with one empty actor track for Judy. No game running.

| Step | Do | Expect |
|---|---|---|
| 1 | In scene 1 select one of Judy's clips and press Ctrl+C. Go to scene 2's tab, select Judy's track, put the playhead at 2 s and press Ctrl+V | The line says the clip is copied and can be pasted in another scene's tab. In scene 2 the clip lands on Judy's track at 2 s, selected, with its In, Out, Speed and Loops as they were. Scene 1 is unchanged. Ctrl+Z in scene 2 takes it back |
| 2 | In scene 1 select both clips (Ctrl+click), Ctrl+C; in scene 2 Ctrl+V at 0 | Both land, keeping their distance from each other |
| 3 | In scene 1 click the name of Judy's track, so that no clip is selected, and press Ctrl+C (or click **Copy Track** in the inspector). In scene 2 press Ctrl+V | The line says the track is copied with 2 clips. Scene 2 gets a new track at the bottom, named "Judy Álvarez 2" (the name was taken), with Judy as its actor, Right 1, and both clips. It is selected |
| 4 | In scene 1, Ctrl+V straight after step 3 | The track is pasted in its own scene too, as another new track |
| 5 | In scene 1 select the sound file clip, Ctrl+C. In scene 2 add an audio track, select it, Ctrl+V | The clip lands with its waveform drawn. Scene 2's folder on the Desk has an `audio` folder with the file in it |
| 6 | Give a track in scene 1 the actor V and copy the track. Paste it in scene 2 twice | The first paste adds V's track. The second is refused: V is already in this scene |
| 7 | In scene 1 select a clip and press Ctrl+D. Then in scene 2 press Ctrl+V | Ctrl+D makes a copy after the clip in scene 1. Scene 2's paste is still what was last copied with Ctrl+C (V's track of step 6), not the duplicated clip |
| 8 | Open a sequence's tab and press Ctrl+V with a track copied; then copy an animation clip in a scene and paste it in the sequence | The track is refused: a sequence has one track. The clip lands on the sequence's lane |
| 9 | Close scene 2's tab and open it again from the Desk; press Ctrl+V without clicking in the page first | What was last copied is still pasted: a tab opened later is told too, and (0.0.50) a scene just opened has the keyboard, so no click is needed first. Space plays the same way |
| 10 | (0.0.52) In scene 1 give a track an actor and type no place for it, so it stands by its track's order (the second actor track: Right 0.8). Copy the track and paste it in a scene with no actor tracks | The pasted actor stands at Right 0.8, where it stood in scene 1, not at Right 0 by its order in the new scene |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-08 | **By script (EDGEweb's nightly, 0.0.51 at `2a8998c`): 9 of 9 as expected.** The desktop clipboard was not written. Seen: a pasted track whose place was never typed (saved with a turn alone) took its place from its order in the new scene, so it could stand elsewhere than where it came from: 0.0.52 copies a track with its place as numbers (step 10). The owner's C1 to C5 passed by hand the same day (Test A, part 2) |
| 2 | 2026-12-09 | **By script (EDGEweb, 0.0.52 at `20a98ce`): step 10 as expected** (the pasted actor reads Right 0.8 and the file has `at: {"x":0.8,"y":0,"yaw":0}`). With it, 0.0.52's other changes as expected: the viewpoint's post and frame are gone within 2.5 m and back beyond it; a number box's arrow keys go 1, 1.033, 1.067, 1.1. Every step has passed |

## The clip tooltip

EDGEdirector 0.0.39, built 2026-12-07 at the owner's ask during Test B: a quick look at a clip's properties when the pointer rests on it, short, without repeating what the clip already shows. `src/tip.ts` says what is in it (8 unit tests, `test/tip.test.ts`); the page shows it (`#tip` in `webview/editor.ts`; for a round by script, `document.getElementById("tip")` has `hidden` and `data-clip`). Seen in a plain browser with the page harness on 2026-12-07 (a headless Chrome with real pointer moves: an animation, a transition, a clip with a note on the game; nothing before the wait; gone at a press). Not run in VS Code.

**Before you start:** as for D2 Clips, part 2: a scene with an actor who has two animations end to end and a transition over the join. No game running.

| Step | Do | Expect |
|---|---|---|
| 1 | Rest the pointer on an animation clip wide enough to show its name | After about half a second a box by the pointer: **Animation**, **When** (start to end and the length), **From** (the animation file's name). The clip's name is not repeated. Nothing shows while the pointer keeps moving |
| 2 | Zoom out until the clip is too narrow for its name, and rest on it | The box now starts with **Animation** and the animation's name |
| 3 | Set the clip's In to 0.5, Speed to 2 and Loops to 2, and rest on it | **Plays** (the part of the animation), **Speed** 2 and **Loops** 2 are added (until 0.0.46 one line, **How**: speed 2, 2 loops), and a line that says how many notes on the game the inspector has |
| 4 | Change the actor to one of another rig and rest on the clip | A line starting **Unfit:** with the two rigs |
| 5 | Rest on the transition. Then change the actor back to one the clips fit, and rest on it again | With the unfit actor: **Transition: Blend, smooth**, When, and "It joins no two clips yet" (no clip fits, so the game plays none). With the fitting actor: **Joins** with the two clips' names |
| 6 | With a tooltip up: move to the next clip; move off the clips; come back, wait, and press the mouse button | It changes to the next clip's at once; it goes; it goes at the press, and the clip is selected and drags as before |

| Round | Date | Result |
|---|---|---|
| 1 | 2026-12-08, by script (EDGEweb's nightly; 0.0.42 at `65d36f3`, in VS Code) | **6 of 6 as expected.** Step 1: nothing at 350 ms or while the pointer moved; at 550 ms "Animation, When 0:00.00 to 0:02.87 (2.87 s), From wa_mantisblade_finisher.anims". Step 3 added "Plays 0.5 to 2.87 s of 2.87 s", "How speed 2, 2 loops" and "In the game: 2 notes in the inspector". Step 4: "Unfit: This animation is made for the rig woman_base; Takemura's rig is man_base". Step 5 read "It joins no two clips yet" straight after step 4's unfit actor, and **Joins** with both names once a fitting actor was back: the step's order was at fault, reworded above. Step 6: the next clip's box within 60 ms. Pictures of the box on a wide and a narrow clip were taken for the owner's look (S16) |

## D1 Timeline

EDGEdirector 0.0.3, built 2026-11-16. Round 1 ran on 0.0.2.

**Before you start:** open the EDGEdirector folder in VS Code, run `npm run build`, then press F5 (**Run EDGEdirector**). The steps are done in the window that opens. No game and no other EDGE tool is needed.

| Step | Do | Expect |
|---|---|---|
| 1 | Click the EDGEdirector icon in the activity bar. In the Desk view click **New Scene** and name it `Test one` | The scene opens in the scene editor with no lanes yet. The Desk lists `Test one` |
| 2 | **Add Track** three times: Actor, Audio, Camera | Three lanes, each with its name, its kind in its own colour, and M and L buttons |
| 3 | Click the Actor lane's head, then **Add Clip** twice. Double-click an empty place in the Audio lane | Two clips on the Actor lane, one after the other, each a second long. One clip on the Audio lane where you clicked |
| 4 | Drag the second Actor clip to the right, then back until it meets the first | It moves with the mouse, snaps to the first clip's end (a cyan line shows), and cannot be pushed onto it |
| 5 | Drag the right edge of the first clip, then its left edge | The clip gets longer and shorter by frames. The edge stops at 0 and at the next clip |
| 6 | Click a clip. In the inspector change its Name, then its Length | The name shows on the clip. The clip takes the new length |
| 7 | Click the ruler inside a clip, select that clip, press **S** | The playhead goes where you clicked. The clip is cut in two there |
| 8 | Select a clip, press Ctrl+C, press End, press Ctrl+V. Then press Delete | A copy lands at the scene's end and is selected. Delete removes it |
| 9 | With the Actor lane selected, **Add Transition** near the join of two clips | A thin dashed band lies over the join, along the top of the lane, and may overlap both clips |
| 10 | Hold Ctrl and turn the wheel over the lanes. Hold Shift and turn it. Click **Fit** | The timeline zooms at the pointer, scrolls sideways, then shows the whole scene |
| 11 | Press Space. Press it again. Turn **Loop** on and play to the end | The playhead runs in real time and stops. With Loop it starts again from 0 |
| 12 | Click **L** on the Actor lane, then try to drag one of its clips | The clip does not move, and the top right says the track is locked. Click **L** again to unlock |
| 13 | Drag the Camera lane's head above the Actor lane | A cyan line shows where it will land. The lanes change order |
| 14 | Press Ctrl+Z five times, then Ctrl+Y five times | Each change goes back, and comes again |
| 15 | Press Ctrl+S. Close the editor tab. Click `Test one` in the Desk | The tab's unsaved dot goes on save. The scene opens as it was left |
| 16 | Open the same file as text beside the scene editor (right-click the tab, **Reopen Editor With...**, **Text Editor**, in a split). Change a clip's `start` in the text | The clip moves in the scene editor |
| 17 | In the text, delete a `{` so the JSON breaks. Then undo | The scene editor says the file cannot be read, with the reason. After undo the timeline is back |
| 18 | Make a change in the scene editor and do not save. Run **Developer: Reload Window** | After the reload the scene is open with the change still there, unsaved, and a note says it was put back |
| 19 | In the Desk, right-click `Test one`: **Rename...** to `Test two` (save it first if it has unsaved changes) | The Desk shows `Test two`. If it was open it opens again, and the editor's title says `Test two` |
| 20 | Right-click `Test two`: **Reveal in File Explorer** | Explorer shows `Test two.edgedir` in `%LOCALAPPDATA%\EDGEdirector\desk\Test two.act.asset\source\raw\edgedir` |
| 21 | Copy that `.edgedir` file to your Desktop and open the copy in VS Code (File, Open File) | It opens in the scene editor. The Desk lists it under **Recent** |
| 22 | Right-click `Test two` in the Desk: **Delete**, and confirm | The scene leaves the Desk, its tab closes, and its folder is in the Recycle Bin |
| 22a | Only if the Desk is on a drive with no Recycle Bin (a network or `subst` drive): **Delete**, and confirm | A second question says the scene could not go to the Recycle Bin and asks to delete it for good. **Delete for Good** removes it; Cancel keeps it on the Desk |
| 23 | With an installed build (not F5), and the editor already running: pass a `.edgedir` file to it on the command line, or use File, Open File | It opens in the scene editor, not as text, and the Desk lists it under **Recent**. (Named on the command line of a cold start it opens as text: VS Code's limit, see round 2) |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-16 | 1 to 22, on 0.0.2 at `0ab6667` | **Pass, 22 of 22**, run by the EDGEweb session by script at the owner's request: real mouse and key events in a trial EDGEkit 1.140.6 window with only EDGEdirector loaded and a scratch Desk; read from the page, the saved file and screenshots. Nobody watched it live. Step 21's copy went to a scratch folder, not the Desktop |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Step 22: with the Desk on a `subst` drive, Delete failed ("Failed to move ... to the recycle bin") and the scene stayed. On its real `C:` path the step passed | Fixed in 0.0.3: Delete asks again, then deletes for good. Step 22a. Passed in round 2 |
| Step 21: opened with File, Open File the copy opens in the scene editor. Passed on the command line at launch it opened as JSON text and was not under Recent. Unverified whether that is only because an extension loaded by a development path loads late | Open. Step 23 checks it with an installed build |
| Step 4: the inspector's Start kept its old value during a drag | Fixed in 0.0.3: Start, Length and Frames follow the drag. Passed in round 2 |
| With the editor at half width the toolbar wraps to two rows | Left as it is |

| Round | Date | Steps | Result |
|---|---|---|---|
| 2 | 2026-11-16 | 4, 5, 22a and 23, on 0.0.6 at `17ee24d` | **4, 5 and 22a pass; 23 fails as VS Code's own limit.** By script, as round 1. 4 and 5: the inspector's Start, Length and Frames follow while the mouse is down. 22a: on a drive with no Recycle Bin the second question comes; Cancel keeps the scene, Delete for Good removes it |
| 3 | 2026-11-16 | 22a, on 0.0.7 at `683ce55` | **Pass**, by script in the EDGEweb session, as before; nobody watched it live: after Cancel at the second question the scene's tab is open again; Delete for Good removes the scene, its tab and its folder |

What round 2 found, and what was done:

| Found | Done |
|---|---|
| Step 23, with an installed build: a `.edgedir` file given on the command line when the editor starts cold opens as JSON text and is not under Recent. With File, Open File, and with the editor already running, it opens in the scene editor | **A known limit, left.** VS Code opens a file named at start before it has read the extensions' editors. EDGEwave found the same with `.edgewave` files (its docs/release.md). Opened from the Desk, the Explorer, Quick Open or File, Open File, a scene gets its editor. A double-click in File Explorer with the editor closed was not tried |
| Step 22a: the scene's tab is closed before the second question, so after Cancel the scene was on the Desk with its tab gone | Fixed in 0.0.7: a scene kept after all opens again. Passed in round 3 |

## D2 Cast, part 1

EDGEdirector 0.0.8 (first built as 0.0.4). It covers D2.1 to D2.4: the game's files, the actor picker with V, and the Animations view's file list.

**Before you start:** the game installed (not running), and REDbridge 0.13.0, which comes with REDcode. Open the EDGEdirector folder in VS Code, run `npm run build`, press F5 (**Run EDGEdirector**). To see the first read, delete `%LOCALAPPDATA%\EDGEdirector\cache` if it is there.

| Step | Do | Expect |
|---|---|---|
| 1 | Click the EDGEdirector icon and open the **Animations** view | It says the game's animations are listed here, with **Read the Game** |
| 2 | Click **Read the Game** | A note at the bottom right, "EDGEdirector is reading the game": first the characters (about 15 s), then the animation files (about 2 minutes with REDbridge 0.13.0, counting game files; a second or two with 0.14.0). Then the view shows **Game** with about 14,000 animation files |
| 3 | Open **Game**, then `base`, then `animations`, and a folder below | Folders with their counts, then animation files by name |
| 4 | Click the search button in the view's title, type two words from a name you saw | A line with the count, then the matching files, each with its folder. The clear button brings the folders back |
| 5 | Right-click an animation file: **Copy Path**. Paste somewhere | The file's game path, ending `.anims` |
| 6 | New Scene `Cast test`. **Add Track**, Actor. Click its head | The lane head says `ACTOR · nobody yet`. The inspector says nobody acts on the track, with **Choose Actor...** |
| 7 | **Choose Actor...**, type `judy`, pick Judy Álvarez, then an appearance | A search box over the characters with V's two entries on top. Then the appearances, with "Any: the game picks" first. The track is renamed to the actor, the head says who, and the inspector shows Record, Appearance and Rig (`woman_base`) |
| 8 | Add two clips to the track. **Change Actor...** and pick another woman | The clips stay. The name and the inspector follow |
| 9 | Press Ctrl+Z, then Ctrl+Y | The actor goes back to the one before, and forward again, in one step each |
| 10 | Add a second actor track. Choose **V (the player), feminine body** | The head says `V, feminine body`, the rig is `woman_base`, and a line says it is your own V in the game. No appearance is asked for |
| 11 | On the first track, **Change Actor...** | V's two entries are not offered |
| 12 | On V's track, **Change Actor...**, pick the masculine body | It changes; the rig is `man_base` |
| 13 | **Change Actor...**, pick **Nobody** | The track has nobody; its clips and its name stay as they are |
| 14 | Save, close the window opened by F5, press F5 again, open `Cast test` from the Desk | The actors are as saved. The Animations view fills by itself, without **Read the Game** and without the two-minute wait |
| 15 | In settings set `edgedirector.bridgePath` to a file that is not there and clear REDcode's bridge path if set (or run with REDcode disabled), then **Developer: Reload Window** | The Animations view says REDbridge was not found, with its two links. The scene still opens and edits. Choosing an actor offers V only, and says the characters could not be read. Put the setting back after |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-16 | 1 to 15, on 0.0.6 at `17ee24d`, REDbridge 0.13.0 | **Pass, 15 of 15**, run by the EDGEweb session by script at the owner's request (real mouse and key events in a trial EDGEkit 1.140.6 window, scratch Desk, cache and Library, the real game folder read only; nobody watched it live). Reading the game took 85 s; 6,586 characters; 14,016 animation files. A second start filled the view by itself in about 5 s |
| 2 | 2026-11-16 | The two fixes of 0.0.7 (the picker's names, the empty picker), at `683ce55` | **Pass**, by script in the EDGEweb session, as before; nobody watched it live: after Read the Game Again no row is named just "V", `!OBSOLETE` or `[No Data]`; with no bridge and V taken, a track with nobody gets the message and no picker, and a track with an actor gets the picker with Nobody alone |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| A broken copy of REDbridge on the test rig: the view said the game could not be read, with Show Log and Try Again, and worked after the path was put right | Nothing: the failed state works |
| Typing `judy` in the picker also listed a row named just "V" (photo mode's copy of Judy), and the list began with rows named `!OBSOLETE` and `[No Data]` | Fixed in 0.0.7: such rows are listed by their record's own name. It takes effect when the game is read again (**Read the Game Again**). Passed round 2 |
| Step 15, on a track other than V's in a scene that has V: the picker was empty while its line said V can still be chosen | Fixed in 0.0.7: a message says there is nobody to choose just now, and the line no longer offers V when V is taken. Passed in round 2 |
| After the editor was stopped by force, a reopened scene showed the unsaved dot though its text matched the file | Seen once, after a forced stop. Not looked into |
| Clear the Search shows the Game group closed again, not as it was opened | Left as it is |

## D2 Clips, part 2

EDGEdirector 0.0.8 (first built as 0.0.5). It covers D2.5 and D2.6: the animations inside each file, search and filters, and real clips on the lanes.

**Before you start:** as for part 1, and **REDbridge 0.14.0** (released 2026-11-16; it has `anims.info`; REDcode's **Install REDbridge** fetches it). With 0.13.0 the view lists files only, and steps 2 on cannot be done. Run part 1 first, or at least its steps 1 and 2.

| Step | Do | Expect |
|---|---|---|
| 1 | Open the Animations view after **Read the Game** | The status bar says "EDGEdirector: Animations: ... of 14,016 files read", counting up for about four minutes. The **Game** line's count of animations grows. The view can be used meanwhile |
| 2 | When it is done, open `base`, `animations`, a folder, and an animation file | The file shows its count and rig, and opens to its animations, each with its length. Hover one: its frames, file and rig |
| 3 | Search `sit chair` | A count, then animations whose name or file has both words, each with its file's name |
| 4 | New Scene `Clip test`, add an Actor track, choose Judy Álvarez. In the Animations view click the person button in the title (**Only What Fits the Selected Actor**) | The count drops to the animations made for `woman_base`, and the line says they fit Judy |
| 5 | Click the **+** on an animation in the list | A clip with the animation's name lands on Judy's track at the playhead, as long as the animation. The inspector shows In, Out, Speed, Loops, and the animation's file, length and rig |
| 6 | Press End, add a second animation | It lands after the first, at its own length |
| 7 | Drag the first clip's right edge left, then right as far as it goes | It gets shorter; back out it stops at the animation's full length, or at the next clip |
| 8 | Drag the first clip's left edge right | The clip starts later and In is above 0: the animation's start is cut, its end stays in place |
| 9 | On the last clip set Speed to 2, then Loops to 3 | The clip is half as long, then three times that, with two small marks where it starts again |
| 10 | Drag that clip's right edge left by about a third. Then try its left edge | Loops becomes 2. The left edge does not move, and the top right says to set Loops to 1 |
| 11 | Put the playhead inside the first clip, select it, press S | Two clips; the second's In is the first's Out |
| 12 | Turn the fits filter off, search `walk`, and add an animation whose rig is `man_base` (hover to see) | A warning says which rig it is made for. The clip is on the track, hatched red, and the inspector says Unfit and why |
| 13 | **Change Actor...** to another woman, then to a man | With the woman every clip is as before. With the man the red hatch moves to the other clips; nothing is removed |
| 14 | Choose V, feminine body, on a new actor track, select it, turn the fits filter on | The same `woman_base` animations are offered for V |
| 15 | In the view's `...` menu turn on **Only the Selected Actor's Own Files** with Judy's track selected | Only animations from the files Judy's entity lists |
| 16 | Press Ctrl+Z a few times, then save, close and reopen the scene | Each change goes back. Reopened, the clips, their lengths and the red hatch are as saved |
| 17 | Close the window opened by F5 during step 1's reading on a fresh cache, and open it again | Reading goes on from where it stopped, not from the start |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-16 | 1 to 17, on 0.0.6 at `17ee24d`, REDbridge 0.14.0 | **Pass, 17 of 17**, run by the EDGEweb session by script at the owner's request (real mouse and key events in a trial EDGEkit 1.140.6 window, scratch Desk, cache and Library, the real game folder read only; nobody watched it live). The animations were read in about 2.5 minutes: 146,814 in 14,016 files |
| 2 | 2026-11-16 | The three fixes of 0.0.7 (the save at every 500 files, the new clip selected, the nearest loop), at `683ce55`, REDbridge 0.14.0 | **Pass**, by script in the EDGEweb session, as before; nobody watched it live: closed 21 s in at 1,000 files, the next start went on from there; the + shows the new clip in the inspector at once; an edge at 1.93 loops gives 2, at 1.4 gives 1, and it does not grow into the next clip. Found: Loops typed as 4 with no room was refused, but the box showed 4 until the clip was selected again. Fixed in 0.0.8 (a refused change puts the inspector back); not run yet |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Step 17: closed 40 s into the first read, nothing was on disk and the next start began from 0 (the first save came at 2,000 files) | Fixed in 0.0.7: what is read is saved at every 500 files. Passed in round 2 |
| The status bar counts "of 14,028 files" while the view says 14,016 | Left: REDbridge counts 12 files that are in two archives twice; the view counts each path once |
| Step 5: the new clip was not selected, so the inspector still showed the track | Fixed in 0.0.7: Add to Track selects the new clip. Passed in round 2 |
| Step 10: a looping clip's end edge rounded down, so a drag to just under two loops gave one | Fixed in 0.0.7: it goes to the nearest whole loop there is room for. Passed in round 2 |
| An actor's own files can hold a set made for another rig (the game's data) | Nothing: it is why the two filters together give fewer than the second alone |

## D2 Made animations, part 3

EDGEdirector 0.0.8 (first built as 0.0.6). It covers D2.7. EDGEfab stores no animations yet, so the test uses a sample item written by a small tool. It needs an EDGE Library (set up in EDGEfab or EDGEbuilder), and neither the game nor REDbridge.

| Step | Do | Expect |
|---|---|---|
| 1 | In the EDGEdirector folder run `node tools/made-anim-sample.mjs` | It says where it wrote `Sample wave.anim.asset`, in a folder `EDGEdirector test` in your Library |
| 2 | Press F5, open the Animations view, click **Refresh** in its title | A **Library** group with `Sample wave`: 2.40 s, `woman_base`, and a note that its file is missing (the sample has no clip file) |
| 3 | Open a scene with an actor track, select the track, click the **+** on `Sample wave` | A clip `sample_wave`, 2.4 s long, on the track. The inspector says it is a made animation |
| 4 | With a woman as the track's actor, turn on **Only What Fits the Selected Actor** | `Sample wave` is still listed, above the game's animations. With a man as the actor it is not |
| 5 | With a REDcode project open in the same window (REDcode running) | A **Project** group with the project's name, saying it has no made animations |
| 6 | Run `node tools/made-anim-sample.mjs --remove`, then **Refresh** | The Library group is gone. The clip stays on its track |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-16 | 1 to 6, on 0.0.6 at `17ee24d` | **Pass, 6 of 6**, run by the EDGEweb session by script at the owner's request (real mouse and key events in a trial EDGEkit 1.140.6 window, scratch Desk, cache and Library, the real game folder read only; nobody watched it live) |
| 2 | 2026-11-27 | A clip REDcode itself made (not a hand-written item), on 0.0.34 at `0c75051` | **As expected, 4 of 4**, by script in the EDGEweb session (its nightly round; a trial EDGEkit 1.143.2, REDcode's main at `d21b9a6`, REDbridge 0.19.0, a scratch REDcode project). REDcode's **Add a Clip from GLB** made `t4_clip` on `man_base`; its record had `kind: "anim"`, an `id`, `anim { rig, seconds 4.967, fps 30, rootMotion, loop, name }`, `madeBy`, `source`, `license`. The Animations view listed it under **Project** with its length and rig and the tooltip's lines. **Add to Track** on a `man_base` actor gave a clip 4.967 s long, From "A made animation", with In the game saying it is left out of the game. On a `woman_base` actor the clip landed hatched, with the unfit notice. No error in the log. So `src/core/made.ts` has now read a real project record; a Library item REDcode made is still unread. Two notes: In the game said "The clip before it goes on looping" though the clip was the track's only one (fixed in 0.0.35, unit tested, not run); and the scratch Desk's scene opened already marked unsaved before any change (not explained; see D5a's round 2 for a like case) |
| 3 | 2026-11-28 | 0.0.35's wording fix, and a made clip in the Library, on 0.0.35 at `58f4049` | By script in the EDGEweb session (its nightly round; a trial EDGEkit, REDcode 0.10.17, REDbridge 0.19.0, a scratch Library). **The fix: pass.** A made clip that is its track's only clip reads "Left out of the game: ... cannot reach the game yet." with no sentence after it; after a game clip on the same track it ends "The clip before it goes on looping." The scene opened clean, and clean again after a save and a reopen. **A made clip in the Library: not read, stopped at its third step.** REDcode's **Add to Library** is offered on the clip's `.anims` game file only, and writes `t4_clip.anims.asset` with `kind: "anims"`, the `.anims` file inside, a new id, and no `anim` facts and no `.glb`. EDGEdirector reads `<name>.anim.asset` of kind `anim` (the shape agreed on EDGEfab #7), so with no project open there was no Library group and a search found nothing. With the project open the clip was listed once, from the project. Asked of REDcode as a request (see CLAUDE.md) |
| 4 | 2026-11-29 | A made clip in the Library again, with REDcode's main at `59b8115` (its answer to REDcode #39, unreleased), on 0.0.35 at `58f4049` | By script in the EDGEweb session (its nightly run; a trial EDGEkit, a scratch Library, a window with no REDcode project). **As expected for the three steps run; one step not run.** REDcode's Add to Library wrote `<name>.anim.asset` with `kind: "anim"`, an id, the `anim` facts and `main` at the clip's `.glb` under `source/raw`. With no project open the Animations view had a **Library** group with the clip, "4.97 s · man_base", and the tooltip's "A made animation, in the Library". **Add to Track** gave a clip 4.967 s long, From "A made animation"; with an actor of its rig the body in the 3D preview stood arms down at 0 s and arms crossed at 4 s, so the page loads the Library's `.glb`. **Not run:** the same id in an open project and the Library (listed once, the project's); Play; the In the game line with the actor set. Notes: two Library items of one name (REDcode's Add Another) read alike in the list, told apart only by the tooltip's path; with `EDGE_LIBRARY_CONFIG` set to a file that is not there EDGEdirector finds no Library, as built (the variable replaces the usual place) |
| 5 | 2026-11-30 | Round 4's gaps: the same clip in an open project and the Library, on 0.0.35 at `58f4049`, with REDcode's main at `da96b9c` (unreleased), REDbridge 0.21.0 | **As expected, all four**, by script in the EDGEweb session (its nightly run; a trial EDGEkit, a scratch Library and Desk). With the project open and the clip also in the Library under the same id, a search by name listed it once, the project's. A scene with the clip, added from the Project row and saved, opened in a window with no project: the clip was on the lane at 4.97 s and Play moved the body through it, from the Library's copy. REDcode's Add Another gave a second item `<name>_2` with its own id, and the Library group showed two rows that read apart. With an actor set, In the game read "Left out of the game: ... a made animation cannot reach the game yet." So every step for made animations, project and Library, has run by script; the Library route needs REDcode's next release |
| 6 | 2026-12-03 | The Library route with the released REDcode 0.10.18, on 0.0.38 at `22b03f3` | **As expected, every step.** By script in the EDGEweb session (its nightly run; a trial EDGEkit, REDcode 0.10.18 from the release's own file, REDbridge 0.21.0, a scratch Library; no game started). REDcode's **Add to Library...** on a made clip's `.anims` wrote `<name>.anim.asset`: kind `anim`, an id, `main` the clip's `.glb`, the `anim` facts (rig `man_base`, 4.967 s, 30 fps), `madeBy` "REDcode". With no project open the Animations view had a Library group with the clip, "4.97 s · man_base". **Add to Track** on a `man_base` actor's track gave one clip of 4.967 s; the inspector said a made animation, left out of the game. The preview played it through, the body moving. To know: the scene's file was written by hand; the body loaded once `edgedirector.gamePath` named the real game folder |

## D3 Preview

EDGEdirector 0.0.11 (first built as 0.0.9, 2026-11-16). It covers D3: the 3D view above the timeline.

**Before you start:** the game installed (not running) and REDbridge 0.14.0. Open the EDGEdirector folder in VS Code, run `npm run build`, press F5 (**Run EDGEdirector**). Let **Read the Game** finish first (parts 1 and 2), so the Animations view has animations to add. To see the first export, delete `%LOCALAPPDATA%\EDGEdirector\cache\preview` if it is there.

| Step | Do | Expect |
|---|---|---|
| 1 | New Scene `Preview test`. Look at the area above the timeline | A dark view with a grid and a small yellow ring at its middle, a **Frame** button at the top right, and a line saying to add an actor track and choose an actor |
| 2 | **Add Track**, Actor. **Choose Actor...**, pick Judy Álvarez and an appearance | The line says a file is loading from the game. In a few seconds a grey body stands on the grid, arms out, with a cyan ring at its feet, and the view fits it |
| 3 | With her track selected, turn on **Only What Fits the Selected Actor** in the Animations view and add two animations with the **+**, one after the other | Clips on the lane. With the playhead in the first, the body is in that animation's pose |
| 4 | Drag the playhead along the ruler, through both clips | The body takes the pose under the playhead, and changes animation where the second clip starts |
| 5 | Press Home, then Space. Press Space again | The body plays in time with the playhead and stops with it |
| 6 | Add a second Actor track and choose another character | A second body stands 0.8 m to the right of the first. The ring of the selected track is cyan, the other grey |
| 7 | Select the second track. In the inspector set **Right (m)** to 2, **Forward (m)** to 1 and **Turn (°)** to 180 | The body moves right and away, and turns to face the other way. Ctrl+Z takes each back |
| 8 | Drag in the view with the left button, with the right button, and turn the wheel. Click **Frame** | The view orbits, pans and zooms. Frame fits both bodies again |
| 9 | Drag the splitter under the view down and up | The view gets taller and shorter, and the bodies keep their shape (not stretched) |
| 10 | Move the second clip of the first track a few seconds to the right, and put the playhead in the gap. Press Space | In the gap the body goes on with the first clip, looping, until the second clip starts |
| 11 | Select a clip and set **Speed** to 2, then **Loops** to 2; drag the playhead through it. Drag its right edge shorter | The body moves twice as fast, and runs the part twice. The preview follows the trim |
| 12 | Add a third Actor track and choose **V (the player), feminine body** | A grey body without a head, and the line says the game's base body stands in for your V. Add an animation to it: it plays |
| 13 | On the first track, turn the fits filter off and add an animation whose rig is `man_base`. Put the playhead in that clip | The clip is hatched red. The body does not play it, and the line says it is passed over, made for another rig |
| 14 | Click **M** on the second track | Its body is gone from the view. Click **M** again: it is back |
| 15 | Hover the line of notes at the bottom of the view | A tooltip says what each body is: its appearance, how many meshes and joints, and what was left out |
| 16 | Save. Close the scene's tab and open it from the Desk | The bodies are back within a second or two, without the wait of step 2. The playhead is at the start again, and the bodies are in the pose there |
| 17 | In settings set `edgedirector.bridgePath` to a file that is not there and clear REDcode's bridge path if set, **Developer: Reload Window**, and open a scene with an actor whose body was never shown (or delete the `preview` folder first) | The view says there is no body, and why (REDbridge was not found). The timeline works as before. Put the setting back after |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-16 | 1 to 17, on 0.0.9 at `16b9c2f`, REDbridge 0.14.0 | **Pass, 17 of 17**, run by the EDGEweb session by script at the owner's request (real mouse and key events in a trial EDGEkit 1.140.6 window, scratch Desk and cache, the real game folder read only; judged from `edgedirectorPreview.state()`, the inspector, the saved file and screenshots; nobody watched it live, so how smooth play and orbit are is not judged). The page loads the bodies inside VS Code with no content-rule or fetch errors. The first body stood about 7 s after its appearance was picked (12.2 MB); a reopened scene had three bodies standing in 480 ms. V's masculine base body also passed (an extra try). The fix of 0.0.8 passed: Loops typed with no room is refused and the box goes back |
| 2 | 2026-11-16 | The four fixes of 0.0.10, at `dd6dc95`, REDbridge 0.14.0 | **Pass, 4 of 4**, by script in the EDGEweb session, as before; nobody watched it live. The splitter: in a 480 px editor the view opens at 216 px, drags, and stops at 350. Failed files: with no bridge 5 failed and stayed failed after their own retry; with the bridge back, Frame loaded all 5 in 4.7 s. The line: one reason once, not cut at 1,082 px, and the tooltip has it. The fit: a second body fitted the view; after an orbit by hand a third did not, and Frame fitted all three. Found: two full stops after a reason that ends with its own. Fixed in 0.0.11; not run |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Step 9: in a short editor (480 px, with the bottom panel open) the splitter could not be dragged down at all: the cap equalled the view's first height | Fixed in 0.0.10: the view starts at 260 px or 45% of the editor, whichever is less, and can be dragged to 130 px from the bottom. Passed round 2 |
| A file that failed was never asked for again while the tab stayed open. Seen once, after the bridge's setting changed just before a reload: the view kept "no body" for minutes though the bridge was up. Closing and opening the scene brought the bodies | Fixed in 0.0.10: a failed file is asked for once more by itself after 5 s, and **Frame** asks again for everything that failed. Passed round 2 |
| With no REDbridge the line gave the same reason five times, cut off after the first | Fixed in 0.0.10: one reason is said once, with what it stopped ("Not loaded: Judy Álvarez's body, ... REDbridge was not found ... Frame tries again"), and the tooltip has the whole line. Passed round 2 |
| The view fitted the first body only: a second actor's ring was cut off until Frame, and a clip that lies down dropped under the edge | Fixed in 0.0.10: each new body fits the view again until the view is moved by hand, and the fit leaves room for arms out and for lying down. Passed round 2 |
| Step 16: a reopened scene has the playhead at 0 and the view at its first height, not as left | Left: neither is kept with the scene yet. The step now says so |
| Bodies 0.8 m apart pass through each other in the arms-out rest pose | Left as it is: a mark moves them apart |
| Step 15: the tooltip was read from the page, not seen drawn | Nothing: a script cannot see a native tooltip |

## D4a Transitions

EDGEdirector 0.0.15 (first built as 0.0.12, 2026-11-16). It covers D4a: transitions in the 3D preview.

**Before you start:** as for D3 Preview: the game installed (not running), REDbridge 0.14.0, F5 (**Run EDGEdirector**), **Read the Game** done.

| Step | Do | Expect |
|---|---|---|
| 1 | New Scene `Join test`. Add an Actor track, choose Judy Álvarez. With the fits filter on, add two animations one after the other, so the second starts where the first ends | Two clips end to end, and her body in the view. Select the second clip: the inspector says no transition leads into it, the preview cuts here and the game will blend it |
| 2 | Drag the playhead across the join | The body jumps from the first clip's pose to the second's |
| 3 | Put the playhead near the join and click **Add Transition** | A dashed band 0.4 s long lies at the start of the second clip, selected. The inspector shows Method Blend, Ease Smooth, **Joins** with the two clips' names, and says it starts where the game makes its own join |
| 4 | Drag the playhead slowly through the transition, then press Home and Space | No jump: at the transition's start the body is still in the first clip's last pose, and it moves from there into the second clip's. Played, the two clips view as one movement. (Use two clips whose end and start poses clearly differ, such as one that ends lying down and one that starts standing) |
| 5 | Set **Length (s)** to 1.2 and play again. Set **Ease** to Linear, then Ease in | The change takes longer. The preview follows each ease |
| 6 | Set **Method** to Inertial and drag the playhead through | At the second clip's start the pose is the same as just before it, then the second clip's own movement takes over. The inspector says what Inertial does |
| 7 | Open the Method list | **AI (no provider yet)** is there, greyed, and cannot be chosen |
| 8 | Set Method back to Blend. Drag the transition 0.3 s to the left, so it lies over the join | A yellow bar shows at the transition's start. The inspector says **Preview only** and why. The preview still blends: before the second clip starts, it is mixed in at its first pose |
| 9 | Drag the transition to the middle of the first clip | It is dimmed. The inspector says it joins nothing. The preview plays the first clip as if it were not there |
| 10 | Drag it back to the start of the second clip. Press Ctrl+Z several times, then Ctrl+Y | Each change goes back and comes again, the method and ease too |
| 11 | Move the second clip 1 s to the right, leaving a gap, and put the transition at its new start. Play | Over the transition the first clip, still looping in the gap, blends into the second |
| 12 | Add the same animation twice, end to end, with a transition between | It blends from the animation's end into its own start, without an error |
| 13 | **Change Actor...** to a man | The clips are hatched red, and the transition is dimmed: it joins nothing on this actor. Change back: as before |
| 14 | Save, close the tab, open the scene from the Desk | The transition is there with its method, ease and length, and the preview blends |
| 15 | Open a scene from before this version that has a transition (or delete `"method"` and `"ease"` from one in the text) | It reads as Blend, Smooth |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-16 | 1 to 15, on 0.0.13 at `a73af0e` (and on 0.0.12 before, the same) | **12 of 15: steps 3, 4 and 6 fail.** run by the EDGEweb session by script at the owner's request (real mouse and key events in a trial EDGEkit 1.140.6 window, scratch Desk and cache, REDbridge 0.14.0, the real game folder read only; judged from `edgedirectorPreview.state()`, the inspector, the saved file and screenshots; nobody watched it live). Steps 4 and 6: the mix was worked out right (the shares ran as they should) but the body on screen jumped at the join all the same, with both methods. Step 3: a transition put by Add Transition was called Preview only and marked. The other twelve pass, 5, 8 and 11 by the numbers only |
| 2 | 2026-11-16 | 3, 4, 5, 6, 8, 11 and 12, on 0.0.14 at `69281ac` | **Pass, 7 of 7**, by script in the EDGEweb session, as before; nobody watched it live. By sight too: across a Blend from a clip that ends lying down into one that starts standing, the body is lying at share 0.98, rising at 0.84, half up at 0.62 and standing at 0.16. With Inertial the frame after the join is the same pose as the frame before it. Add Transition lands on the join and is not called Preview only. With a gap the first clip still loops through it |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Steps 4 and 6, the main fault: with the second clip starting where the first ends, the first clip was mixed in at its **first** pose, not its last. It was treated as looping on past its end, so at the join it wrapped round to its start. A clip that ends lying down, joined to one that starts standing, mixed standing into standing: a jump. The browser check before the round had used a join with a gap, and a join whose two poses look alike, so it did not show | **Fixed in 0.0.14:** when the second clip starts where the first ends, the first holds its last pose under the transition. With a gap between them it goes on looping, as in the gap. Unit tested, and seen in a browser with a join from standing to lying down: the pose at the start of the transition is the first clip's last, with Blend and with Inertial. Passed round 2 |
| Step 3 (and 12): Add Transition put the transition on the frame (2.866667 s) while the clip starts at its animation's length (2.8667 s), so it was taken as off the join: "Preview only", and the yellow mark. A typed Start snapped to the frame too | **Fixed in 0.0.14:** Add Transition puts it on the clip's own start, and a transition within a thousandth of a second of the clip's start is on the join. Passed round 2 |

## D4b Sequences

EDGEdirector 0.0.15 (first built as 0.0.13, 2026-11-16). It covers D4b: sequences on the Desk and as blocks on a lane.

**Before you start:** as for D3 Preview. A scene with two actor tracks whose actors share a rig (two women), the first with three animation clips end to end and a transition at one join.

| Step | Do | Expect |
|---|---|---|
| 1 | Select the first track. Look at the toolbar with no clip selected, then click the second clip | **Save as Sequence** is there, greyed; with a clip selected it can be clicked |
| 2 | Select the second and third clips (Ctrl+click) and click **Save as Sequence**. Name it `Sit down`, choose **Keep the clips on the lane** | A note says the sequence is on the Desk. The Desk has a **Sequences** heading with `Sit down`. The lane is unchanged |
| 3 | Select the second track. In the Desk click the **+** on `Sit down` | One block named `▸ Sit down` lands on the second track at the playhead, selected, as long as the two clips. The inspector says Sequence block, its sequence, 2 clips, its rig, and that it is linked |
| 4 | Drag the playhead through the block, then play | The second actor plays the same movement the first does over those two clips, with the transition if it lay between them |
| 5 | Try to drag the block's right edge. Select it and press **S** with the playhead inside | It does not trim, and the top right says why. Split is greyed |
| 6 | Drag the block along the lane; Ctrl+C, End, Ctrl+V | It moves like a clip. A second block lands at the end |
| 7 | Double-click the block (or **Open Sequence**) | `Sit down` opens in its own tab: one lane with the two clips starting at 0, a grey base body in the view, no **Add Track**, no M and L on the lane. The inspector says Sequence, its rig, and what a sequence is |
| 8 | In the sequence's tab, with the fits filter on in the Animations view, add a third animation at the end. Save (Ctrl+S) | The Desk's `Sit down` says just now. Back in the scene's tab, every block that has room is longer and plays the third clip (move the pasted block away first, so both have room); the status bar said how many blocks were updated; the scene shows as unsaved |
| 9 | In the scene press Ctrl+Z | The blocks go back to their older copy. The inspector of a block now says the sequence on the Desk has changed |
| 10 | Close the scene without saving and open it again from the Desk | The blocks are up to date again, by themselves |
| 11 | Put a clip right after the first block, so there is no room. In the sequence's tab add another animation and save | The second block follows. The first keeps its copy, and its inspector says the new length does not fit |
| 12 | Select a block and click **Unpack** | The block becomes plain clips (and transitions) on the lane, selected. They play the same. The other block is unchanged |
| 13 | Select the first track's clips again, **Save as Sequence**, name it `Whole`, choose **Replace them with the sequence's block** | The clips are gone and one block stands in their place. It plays as they did. Ctrl+Z brings the clips back |
| 14 | **Change Actor...** on the second track to a man | Its block is hatched red, the inspector says Unfit and why, and the body does not play it |
| 15 | In the Desk click the **New Sequence** button in the view's title, name it `Empty one`, choose the feminine base rig | It opens in its own tab with an empty lane and the base body. Its **+** on the Desk, with a scene's track selected, says the sequence has no clips yet |
| 16 | In the Desk right-click `Sit down`: **Rename...** to `Sit slowly`. Then reopen the scene | The Desk shows the new name. The scene's block is named `▸ Sit slowly` |
| 17 | Right-click `Sit slowly`: **Delete**, confirm. Select the scene's block | The sequence leaves the Desk. The block still plays; its inspector says the sequence is not on this PC's Desk and it plays its copy. **Open Sequence** says the same |
| 18 | Save the scene, close it, open it again | The block is there and plays |
| 19 | With a sequence's tab in front and its lane selected, click the **+** on a sequence in the Desk | A message says a sequence cannot hold another sequence |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-16 | 1 to 19, on 0.0.13 at `a73af0e` | **Pass, 19 of 19**, run by the EDGEweb session by script at the owner's request (real mouse and key events in a trial EDGEkit 1.140.6 window, scratch Desk and cache, REDbridge 0.14.0, the real game folder read only; judged from `edgedirectorPreview.state()`, the inspector, the saved file and screenshots; nobody watched it live). The Desk's sequences, the commands, a `.edgeseq` in the editor and the link's refresh all work inside VS Code. A scene opened with nothing changed on the Desk is not unsaved |
| 2 | 2026-11-16 | The five fixes of 0.0.14, at `69281ac` | **Pass, 5 of 5**, by script in the EDGEweb session, as before. Found: after a Rename the status bar said 1 block was updated when two took the name; with the last sequence deleted the Desk kept an empty Sequences heading. Both looked at in 0.0.15 (the count now includes a block that only took a name; the Desk is read once more a moment after a Delete); both passed with D5b's round on 2026-11-17 |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| A block that was up to date said it was out of date when another block of the same sequence was held back for room | Fixed in 0.0.14: how a link stands is kept for each block, not each sequence. Passed round 2 |
| After Ctrl+Z took an update back, the block said its new length does not fit, though it had room | Fixed in 0.0.14: a block whose sequence has changed and would fit says so in its own sentence; "does not fit" is only for one with no room. Passed round 2 |
| Rename did not reach a block held back for room | Fixed in 0.0.14: a block held back keeps its clips and takes the sequence's new name. Passed round 2 |
| Right after Delete, with the scene open, a block still said the sequence on the Desk had changed | Fixed in 0.0.14: open scenes are told again after a Delete or a Rename on the Desk. Passed round 2 |
| Save as Sequence with a name the Desk already has said so only after the second question | Fixed in 0.0.14: the name box refuses it. New Sequence too. Passed round 2 |
| Step 8's text: with the pasted block of step 6 at the end, the first block has little room, so "both blocks are longer" is not always true | The step now says to move the pasted block away first |

## D5b The cue sheet

EDGEdirector 0.0.18 (first built as 0.0.16, 2026-11-17). It covers D5b: what a scene will not play in the game as the preview shows it, said in the inspector. Nothing plays in the game yet.

**Before you start:** as for D3 Preview. A scene with an actor track (Judy Álvarez) with two animation clips end to end, and a second actor track with V and one clip.

| Step | Do | Expect |
|---|---|---|
| 1 | Select Judy's first clip | The inspector has no **In the game** heading |
| 2 | Type 1 in **In (s)** | **In the game** appears, with one line: in the game the clip starts from the animation's beginning, not from 1 s |
| 3 | Type 2 in **Speed** | A second line: in the game it plays at normal speed, not at 2 |
| 4 | Ctrl+Z twice | Both lines and the heading are gone |
| 5 | Select Judy's second clip | The line from D4 says the preview cuts here and the game blends by itself. No **In the game** heading |
| 6 | **Add Transition** at the join, and select the transition | Under **In the game**: the game joins the first clip to the second with its own blend, about half a second, not measured; the method, length and ease are the preview's |
| 7 | Select V's clip | Under **In the game**: V does not play in the game yet, V's track is left out |
| 8 | Add an Actor track with no actor, put a clip on it with a typed name (no animation), and select it | No **In the game** heading: a block with no animation plays nowhere |
| 9 | Select Judy's two clips and the transition, **Save as Sequence**, replace them with the block. Select the block | Under **In the game**: the transition's line. Open the sequence in its own tab and select a clip: no **In the game** heading there (changed in 0.0.18; before, every clip said a sequence plays in the game on an actor, in a scene) |
| 10 | Mute Judy's track and select the block | No **In the game** heading: a muted track is not played |
| 11 | (0.0.80) Put an animation made for another rig on an actor's track (a man's on Judy's: turn the fits filter off to find one) and select it | The clip is red, and under **In the game** a line says it is left out of the game and why: it does not fit the actor, with both rigs named |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-17 | 1 to 10, on 0.0.16 at `18404f8` | **Pass, 10 of 10**, run by the EDGEweb session by script at the owner's request (real mouse and key events in a trial EDGEkit 1.140.6 window, scratch Desk and cache, REDbridge 0.14.0, the real game folder read only; judged from the inspector's headings and its `p.game` lines, the saved file and screenshots; nobody watched it live). The two unrun changes of 0.0.15 passed with it: after a Rename the status bar counted both blocks, and the Sequences heading went with the last sequence |
| 2 | 2026-12-30 | 11, on 0.0.86 in EDGEkit | **As expected, by the EDGEweb session's run: passed.** The clip is red, and In the game says "Left out of the game... made for the rig man_base; Judy Álvarez's rig is woman_base". The clip was put in through the scene's file, not with the picker, so the picker's side is not covered |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| With a clip's full list of fields, **In the game** was below the fold of the inspector in a 1440 by 900 window: a tester may not see it appear | Changed in 0.0.18: the section sits near the top, under Name and Start. Passed with D5a's round |
| In a sequence's own tab every clip said the same line (a sequence plays in the game on an actor, in a scene), which reads as a warning about that clip | Changed in 0.0.18: that line is not shown in a sequence's own tab. Step 9's last part now expects no **In the game** there. Passed with D5a's round |
| On V's track only the line about V shows; In and Speed add none | As meant: the track is left out first |

## D5a Sets

EDGEdirector 0.0.20 (first built as 0.0.17, 2026-11-17). It covers D5a: EDGEbuilder's scenes as sets, a scene made on one, and the link.

**Before you start:** as for D3 Preview, and an EDGE Library on this PC (`%APPDATA%\EDGE\library.json` names its root; a scratch one for a scripted round). In a folder of the Library, an EDGEbuilder scene `alley.scene.json` named `My Alley` with two people from `Character.*` records a few metres apart, one of them turned, and two meshes with `bounds`. EDGEbuilder's [scene format](https://edgemodders.github.io/EDGEbuilder/scene.html) has the shape; a file written by hand is fine. Put a copy in a folder ending `.bake` too.

| Step | Do | Expect |
|---|---|---|
| 1 | Open the EDGEdirector side bar | A **Sets** view between Desk and Library. Under **Library**: `My Alley`, with "2 people, 2 props". One row only: the copy in the `.bake` folder is not listed |
| 2 | Click the **+** on `My Alley`. Accept the name it offers | A scene `My Alley` opens, with two actor tracks named after the two people, empty. The Desk lists it; in the Sets view it shows under `My Alley` |
| 3 | Look at the 3D preview and click **Frame** | Both bodies stand apart as the set has them, one turned. Two grey boxes stand where the meshes are. `edgedirectorPreview.state()` says 2 bodies and 2 props |
| 4 | Click an empty part of a lane so no clip is selected, and look at the inspector | Under **Set**: `My Alley`, "2 people, 2 props", and the buttons **Choose Set...** and **Remove Set**. No Add button |
| 5 | Select the first actor track | Right, Forward and Turn are shown as plain facts, not boxes, with the line "Placed by the set". Actor, Record and Rig are filled |
| 6 | Add an animation to the first track from the Animations view | It plays on the body in the preview, at the set's place |
| 7 | Save and close the scene. In `alley.scene.json`, move the second person 2 m and add a third person. Open the scene again | The second body stands in its new place; the status bar says 1 actor moved with the set; the scene shows as unsaved. Under **Set**: "3 people", and a button **Add 1 Person from the Set** |
| 8 | Click **Add 1 Person from the Set** | A third actor track, with its body in the preview. The button is gone. Ctrl+Z takes the track away again; redo it |
| 9 | Close the scene (save). Remove the first person from `alley.scene.json`. Open the scene | The first track is still there with its clip. Selected, it says the person is no longer in the set and keeps its place |
| 10 | Close the scene. Rename `alley.scene.json` to `lane.scene.json`. Open the scene | It opens. Under **Set**: the set's file is not there any more, and the scene keeps the places it last read. The bodies stand where they stood. No boxes |
| 11 | Click **Choose Set...** and pick `My Alley` | The set is linked again: boxes are back. The tracks of the people the set still has stay placed by it (facts, not boxes), and no Add button is offered for them |
| 12 | Click **Remove Set** | Under **Set**: no set, the scene plays in front of V. The tracks stay; a track that was placed by the set has boxes for Right, Forward and Turn again, and they can be typed in |
| 13 | **New Scene** on the Desk (no set). Add an Actor track, choose an actor. Under **Set**, **Choose Set...**, `My Alley` | A message says the set's people can be added. The actor chosen by hand keeps boxes for its place. **Add 2 People from the Set** adds two tracks |
| 14 | Put a file `bad.scene.json` holding `{` in the Library and click **Refresh** on the Sets view | `bad` is listed as "cannot be read", with a warning icon and no **+** |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-17 | 1 to 14, on 0.0.18 at `49c92a2` | **11 of 14: steps 2, 7 and 9 each missed one expectation.** Run by the EDGEweb session by script at the owner's request (real mouse and key events in a trial EDGEkit 1.140.6 window, scratch Desk, cache and EDGE Library, REDbridge 0.14.0, the real game folder read only; judged from the Sets view's rows, the inspector, `edgedirectorPreview.state()`, the saved file, the status bar and screenshots; nobody watched it live). By sight in step 3: two bodies about four metres apart, one turned a quarter turn, and two boxes on the floor as light grey outlines, one of them turned 45 degrees. The Sets view, its commands and a real set file all work inside VS Code. With it, 0.0.18's two changes passed: In the game is in view under Name and Start, and a sequence's own tab shows none |
| 2 | 2026-11-17 | 2, 7, 9 and 11, on 0.0.19 at `0d62e8f`, with a fresh scene | **Pass, 4 of 4**, by script in the EDGEweb session, as before; by the numbers, not by sight. The new scene shows under its set at once. With one person moved and one added, the status bar says 1 actor moved, and nobody else's mark changes. A track whose person is gone keeps its mark. The same set chosen again under its new file name keeps the tracks of the people it still has, and offers nothing to add. Every step has now passed |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Step 2: the new scene was not shown under its set. The set's row had a twistie but stayed shut, also after Refresh | Fixed in 0.0.19: a set's row that gets its first scene is a new row to VS Code, so it shows open. Passed round 2 |
| Steps 7 and 9, one cause: the scene's origin was the middle of the set's people as they are now, so a person added, moved or removed moved the origin and with it every mark. Step 7 said 2 actors moved when one had. In step 9 the person who was gone kept an old mark against a new origin, and so stood 1.4 m from where the set had her | **Fixed in 0.0.19:** the origin is set when the set is chosen and stays there. A mark changes only when its person moves in the world, and a track whose person is gone keeps its place. Passed round 2 |
| Step 11: the same set chosen again under its new file name unlinked every track and offered to add its people a second time | Fixed in 0.0.19: a set of the same name picks the link up where it was. Tracks keep the person they came from when the set still has them, and the origin stays. Step 11 now expects that. Passed round 2 |
| With a track selected, the Set section is the last thing in the inspector and below the fold at 1440 by 900 | Left: the section is in view with no track's fields above it only in a short scene. To look at with D5d, which adds to the inspector |
| The scene made on a set is offered the set's name, so both are "My Alley" in two views | Left as it is |

What round 2 found, and what was done:

| Found | Done |
|---|---|
| After a scene's set was chosen and the scene saved, the Sets view did not list the scene under the set until Refresh | Changed in 0.0.20: the view is read again when a scene is saved. Passed with D5d's round on 2026-11-17 |
| Once, after step 11's pick, a message said the scene's unsaved changes were put back from before the window reloaded, though the window had not reloaded. Before it the scene had been opened unsaved (a new hash), saved, closed, and opened again with the set's file renamed | **Open.** Not reproduced and not explained from the code: the page puts unsaved edits back when its kept copy differs from the saved file it was based on, and here a kept copy seems to have outlived a save and close. Nothing was lost. To watch for in later rounds |

## D5d Play in game, in VS Code

**From 0.0.40 on (2026-12-07) VS Code reaches the game app through REDnode, not this folder: [Play in Game through REDnode](#play-in-game-through-rednode) has the steps for that, and replaces steps 3 to 13 here.** Steps 1, 2, 8 (the question's count), 10 and 11 still hold, run with the stand-in started as `--channel`. The rounds below are the record of the folder way.

EDGEdirector 0.0.23 (first built as 0.0.21, 2026-11-17). It covers D5d's part in VS Code, and D5c's steps against a stand-in: the button, the list before the play, the ask before the player is copied, the line, the playhead, Stop. Nothing plays in the game: a stand-in for EDGEdirector (`node dist/director-standin.mjs`, after `npm run build`) runs the Director's own steps and prints each call it would make. Since 0.0.24 the player is EDGEdirector, its own download: EDGEdirector copies nothing into the game's folder, so step 3 changed; steps 3 and 4 as they are now have not run.

**Before you start:** as for D5b The cue sheet, with its scene (Judy with two animation clips end to end, V with one clip), and D5a's scene on a set. The game is not running. A terminal in the repo's folder for the stand-in, with the same `LOCALAPPDATA` as the VS Code window.

| Step | Do | Expect |
|---|---|---|
| 1 | Open the scene. Then open a sequence from the Desk | The scene's toolbar has **Play in Game** after the transport's buttons. The sequence's tab has none |
| 2 | With no stand-in running, click **Play in Game** | A question: the game will not match the preview in 2 places, listing that the game blends where the preview cuts and that V does not play in the game yet. **Cancel**: nothing happens |
| 3 | Click it again and choose **Play Anyway** | When the game's folder has no EDGEdirector: a message that Play in game needs EDGEdirector's app in the game, naming its zip and how to install it, with **Open the Download**. **Cancel**: nothing is opened and nothing is copied, the button still reads Play in Game. (When the Director is in the game's folder: a warning that it is not running, with what to do. When it is older than EDGEdirector needs: the message says so. Without REDnode in the game's folder: a warning that says so) |
| 4 | Start the stand-in: `node dist/director-standin.mjs`. Click **Play in Game** | No question this time. The line at the right of the toolbar reads Writing 1 workspot, Spawning 1 person, Starting the cast, then **Playing in the game**. The button reads **Stop in Game**. The playhead runs from the scene's start. The stand-in prints one `write` with Judy's two clips, one `spawn` of Judy's record 3 m north of 0, 0, one `use`, and a `jump` at each clip's start |
| 5 | Press Space while it plays | The status says the game is playing this scene; the preview's own play does not start |
| 6 | Wait for the scene's end | The playhead stays at the end. The line says the scene has ended and the cast holds its last clips until Stop. The button still reads Stop in Game |
| 7 | Click **Stop in Game** | The line says Stopped: the cast is removed. The button reads Play in Game. The stand-in prints one `remove` |
| 8 | Select Judy's first clip, type 1 in **In (s)**, click **Play in Game** | The question comes again, now with 3 places. **Play Anyway**: it plays, and the stand-in prints no `write` (the line says the workspots are as they were) |
| 9 | While it plays, click **Play in Game** in a second scene's tab that has an actor with a clip | The stand-in prints a `remove` for Judy before the new scene's `spawn`. The second tab's button reads Stop in Game. The first tab's button reads Play in Game again, and its line says another scene plays in the game now |
| 10 | Stop it. Make a new scene with one empty actor track and click **Play in Game** | A warning: nothing to play in the game. Nothing is sent |
| 11 | Open D5a's scene on its set, give one of the set's people a clip, and click **Play in Game** | The stand-in prints a `write`, then a `load` that lists the set's objects without that person, named `edgedirector-set`, then that person's `spawn` at the place the set has them. **Stop in Game**: a `remove` and an `unload` |
| 12 | Stop the stand-in (Ctrl+C) and start it again with `--fail spawn`. Click **Play in Game** in the first scene | The line turns red: Not played, Judy could not be spawned, with the stand-in's reason. The button reads Play in Game |
| 13 | Start the stand-in again without `--fail`, play the scene, and stop the stand-in with Ctrl+C while it plays | Within about 7 s, with no click, the line turns red and says the player stopped and its people are gone from the game. The button reads Play in Game |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-17 | 1 to 13, on 0.0.22 at `62ce1c3` | **Pass, 13 of 13.** Run by the EDGEweb session by script at the owner's request (real mouse and key events in a trial EDGEkit 1.140.6 window, scratch Desk, cache and Library, REDbridge 0.14.0, the real game folder read only, the stand-in at player 0.1.0; judged from the button, the line and its colour, the time, the status, the questions' text and the stand-in's output, the page sampled about every 120 ms; nobody watched it live). Step 3 met the no-player case: the question named the game's REDnode apps folder, Cancel was chosen, and nothing was written into the game's folder. In step 11 the set was loaded without the directed person, who was spawned at the set's place for her. In step 13 the line turned red 2.8 s after the stand-in was killed. With it, 0.0.20's change passed: a scene is listed under its set right after it is saved |
| 2 | 2026-11-17 | 9, on 0.0.23 at `ee1f349` | **Pass.** By script in the EDGEweb session, as before. The first tab's button reads Play in Game and its line says another scene plays in the game now, not in red; the second tab plays and stops as it should. Nothing was written to the game's folder |
| 3 | 2026-11-21 | 3, as changed in 0.0.24, on 0.0.30 | **Pass, both cases.** By script in the EDGEweb session. With EDGEdirector in the game's folder and not running: a warning that says to start the game and switch it on; no question. With no EDGEdirector (`edgedirector.gamePath` at a scratch folder with an empty `Cyberpunk2077.exe` and an empty REDnode apps folder): the message that Play in game needs EDGEdirector, naming `EDGEdirector-0.6.1.zip`, with **Open the Download** and Cancel. Cancel: nothing opened, nothing copied. Open the Download was not pressed |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Step 9: after a second scene took the play over, the first scene's tab still read Stop in Game and Playing in the game | Fixed in 0.0.23: the tab whose scene was playing is told that another scene plays in the game now, and its button reads Play in Game. Step 9 now expects that. Passed round 2 |
| Round 2: after the second scene was stopped, the first tab's line still said another scene plays in the game. Its playhead stood where it was when the tab was left | Left: the line is replaced at the tab's next play, and a hidden tab's page does not run |
| Spawning 1 person and The workspots are as they were went by too fast for the sampling; both are in the stand-in's output | Left: the stand-in answers in 30 ms, the game does not |
| A scene on a set: the workspots are written before the set is loaded | As meant. Step 11's text says so now |
| Step 2's list has the cut before V's line | The step's text follows the list now |

## D5 in the game

The in-game test of D5c, D5d and DR1 is the owner's [Test E](#test-e-edgedirector-in-the-game-play), and DR2's is [Test F](#test-f-edgedirector-in-the-game-adjust), under [The owner's tests](#the-owners-tests). Test E was partly run on 2026-11-20 (E1, E2, E3 and E5 pass); Test F is not run yet.

## DR1 The Director's window

EDGEdirector 0.0.24 with the game app 0.2.0 (2026-11-18). The window and its steps with no game: `node dist/director-standin.mjs` (after `npm run build`) runs the Director's own code against a made-up world that prints every call, and serves the window's page at `http://127.0.0.1:4173/` to a browser on this PC only. The page there has no REDnode kit, so it is plain: this test is about what it shows and does, not how it looks. `window.edgedirector.state()` in the page gives what it shows, for rounds by script.

**Before you start:** a scratch `LOCALAPPDATA` shared by the stand-in and a VS Code window (F5, **Run EDGEdirector**). On the Desk: a scene "Talk" with two actors of the game, the first with three animation clips end to end, the second with two and a gap between them; an empty scene; a sequence. The stand-in running, and its page open in a browser.

| Step | Do | Expect |
|---|---|---|
| 1 | Look at the page | **Scenes** lists Talk and the empty scene, the last changed first, with how long ago; the sequence is not listed. The line reads Ready, and the game app 0.2.0 at its right |
| 2 | Click Talk | The scene's name, "in front of V", **Play** and **Start Again** on and **Stop** off, the time 0:00.0 of the scene's length. The strip has a lane for each track with its clips' names at their places; the actors' clips are lit. **In the game** lists a cut for each join |
| 3 | Click **Play** | The line reads Writing 2 workspots, Spawning 2 people, Starting the cast, Playing. Play is off and Stop on. The playhead and the time run. The stand-in prints two `write`, two `spawn`, two `use` and a `jump` at each clip's start |
| 4 | Look at **Cast** while it plays | Each actor with the clip they play now, which changes at each clip's start, and a distance in metres |
| 5 | Press down on the ruler at about two thirds and let go | The time goes there and runs on. The stand-in prints one `jump` for each actor to that moment's clip, and no `spawn` |
| 6 | Click **Start Again** | The time starts from 0. A `jump` for each actor to their first clip; no `spawn` |
| 7 | Switch **Loop** on and wait for the end; then switch it off and wait again | At the end the scene starts again by itself. With Loop off, the line says the scene has ended and the cast holds its last pose until Stop, and the playhead stays at the end |
| 8 | Click an actor's row; click it again; click **Go There** on the other | The row and the actor's lane are lit, and the stand-in prints a `pin` with the actor's name; again, an `unpin`. Go There prints a `teleport` 1.8 m in front of that actor, and the distances change |
| 9 | Click **Stop** | The line reads Stopped: the cast is removed. A `remove` for each actor. Cast says nobody is in the game |
| 10 | Press down on the ruler at a third, then click **Play** | The play starts there: the `use` of each actor names that moment's clip, and the time starts from that moment |
| 11 | Click **Scenes**, then the empty scene | A red box says why it cannot play. Play and Start Again are off |
| 12 | In VS Code, open Talk, move a clip and save. Then click **Play in Game** | Within about 3 s the strip in the browser shows the moved clip. Play in Game: no question about a player; VS Code's line reads Playing in the game and its playhead runs; the browser's line reads Playing (from VS Code), its playhead runs too, and the scene's row in Scenes says In the game. **Stop in Game** stops both |
| 13 | Stop the stand-in and start it with `--fail spawn`; reload the page, open Talk, click **Play** | The line turns red: Not played, the actor could not be spawned, with the stand-in's reason. Play is on again |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-21 | 1 to 13 | **12 of 13; step 12 missed one expectation.** Run by the EDGEweb session by script at the owner's request, on 0.0.29 at `355bd66` with the stand-in at the game app 0.6.0 (a trial EDGEkit 1.143.1 window, scratch Desk, cache, Library and `%APPDATA%`, REDbridge 0.14.0, the real game folder read only; the Director's page in a headless Edge with the stand-in's `--kit`, real pointer events, judged from the page, `edgedirector.state()` and the stand-in's output; nobody watched it live). The scene: Judy with three clips end to end, Panam with two and a gap before each; the stand-in printed a hold in each gap and at Panam's wait before her first clip. In step 12 the strip showed VS Code's saved change after 1.3 s, and the play from VS Code ran in both; the scene's row had no In the game tag |
| The name | 2026-11-30 | A check of the new name, not the 13 steps | **As expected.** Run by the EDGEweb session by script on 0.0.36 at `8471bd5` with the stand-in at the game app 0.7.2 (a scratch copy, a trial EDGEkit window, a scratch game folder with an empty `bin\x64\Cyberpunk2077.exe`; nothing in the real game folder). The stand-in's page has the title EDGEdirector and no "EDGE Director" anywhere (read in a headless Edge, so REDnode's own window frame was not there to read); the manifest has id `edgedirector`; the draft zip has the app at `red4ext/plugins/REDnode/apps/edgedirector/`; Play in Game's messages name EDGEdirector and `EDGEdirector-0.7.2.zip` in the three cases (none in the game's folder, there and not running, running); a folder with the old name `apps\edge-director` counts as none, as built; the developer's copy command names `apps\edgedirector` (Cancel chosen). With no `red4ext` folder at all the message is about REDnode instead, as built |

What the name check noted: the developer's command still read "Copy the Development Director into the Game"; it reads **Copy the Development EDGEdirector into the Game** since: as expected by script on 2026-12-01 (EDGEweb session, 0.0.36 at `70aed82`; the palette's title, the modal's texts, Cancel copies nothing). With the tool's rename on 2026-12-02 it reads **Copy the Development Game App into the Game** (not run). The release zip is not made while the app's changelog has lines under Unreleased, as its rule says; `--draft` makes one for a look.

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Step 12: the scene's row in Scenes had no In the game tag for a play from VS Code. VS Code names the file with a small drive letter and the Desk's list with a capital, and the two were compared as text | Fixed in the game app 0.6.1: a play from VS Code takes the Desk's own spelling of the file. Passed its rerun by script on 2026-11-21 (EDGEweb session, 0.0.30 at `4905e85`, stand-in 0.6.1) |
| Start Again and the loop's start printed a waiting actor's first jump twice | Fixed in the game app 0.6.1: after a seek the actor is at the clip's start already and is only held. Passed by script on 2026-11-21 (EDGEweb session, stand-in 0.6.1): one jump, then hold, at Start Again and at the loop's start |
| Step 10: for a moment the clock showed about 0.3 s before the chosen moment | Left: the play starts a short lead after the cast is ready, and the clock counts up to it |
| Step 7: the line says the cast holds its last pose; the step said last clips | The step's text follows the line now |
| Step 1: without the stand-in's `--kit`, Loop's switch fires no change in a plain browser | Left: run the stand-in with `--kit` for this test |

## DR2 Adjust

EDGEdirector 0.0.25 with the game app 0.3.0 (2026-11-18). Adjust with no game, as [DR1's test](#dr1-the-directors-window) is run: the stand-in (`node dist/director-standin.mjs`), its page in a browser, and a VS Code window (F5) on the same scratch `LOCALAPPDATA`. In the stand-in V stands at 0, 0 facing north, and **Go There** moves V.

**Before you start:** DR1's Desk. Talk is saved and open in VS Code. A scene on a set with one of the set's people directed (D5a's), saved.

| Step | Do | Expect |
|---|---|---|
| 1 | In the page open Talk and click the second actor's name at the left of the strip | The lane's name is lit. **Adjust** shows the actor's name and Right, Forward and Turn as VS Code's inspector has them, with Move to V, Left, Right, Forward, Back, Turn -15, Turn +15 |
| 2 | Click **Right** | Right is 0.1 more. In VS Code, within a moment and with no click, the track's inspector shows the same number, the body in the preview moved, and the tab is not marked unsaved |
| 3 | In VS Code press Ctrl+Z | The mark goes back to what it was, and the tab is now unsaved. (Unverified until this round: that VS Code takes the file's change as an edit Undo reaches.) Then save, or revert the file |
| 4 | With nothing playing, click **Move to V** | The line turns red: the scene plays in front of V, so press Play first, or The Scene Is Here. Nothing changes |
| 5 | Click **Play**; when it plays, click **Go There** on the first actor, then **Move to V** with the second chosen | The stand-in prints one `move` of the second actor to V's place, with V's turn. Adjust's numbers change; VS Code follows |
| 6 | Click **Turn +15** | One `move` to the same place with the turn 15 more |
| 7 | Click **The Scene Is Here** | No `move`. The header reads "at" and three numbers, and **In Front of V** shows. In VS Code the file has `"anchor": { "mode": "world", ... }` |
| 8 | Click **Stop**, then **Move to V** | It works with nobody in the game: the numbers change, no `move` is printed |
| 9 | Click **In Front of V** | The header reads "in front of V" again and the button goes |
| 10 | In VS Code move a clip and do not save | Within about 4 s the page shows a yellow box about unsaved changes in VS Code; Adjust's buttons and The Scene Is Here are off. **Play** plays the scene as it was last saved (the box says so; the moved clip is not in it). Clicking an Adjust button does nothing |
| 11 | Save in VS Code | Within about 4 s the box goes and the buttons are on |
| 12 | Open the scene on a set and click the directed person's name on the strip | Adjust says the actor is placed by the set, with no buttons. The header has no The Scene Is Here |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-21 | 1 to 12 | **Pass, 12 of 12.** Run by the EDGEweb session by script at the owner's request, on 0.0.29 at `355bd66` with the stand-in at the game app 0.6.0 (a trial EDGEkit 1.143.1 window, scratch Desk, cache, Library and `%APPDATA%`, REDbridge 0.14.0, the real game folder read only; the Director's page in a headless Edge with the stand-in's `--kit`, real pointer events, judged from the page, `edgedirector.state()` and the stand-in's output; nobody watched it live). VS Code showed an Adjust change in the open scene with no click (under 100 ms at the first look), the tab not unsaved, and Ctrl+Z took it back: this supersedes "unverified" for both. The yellow box came 0.87 s after an unsaved change and went 0.76 s after the save |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Step 10: with unsaved changes in VS Code, Play in the window plays the saved file, not VS Code's version; the step read as if the unsaved version played | As meant: the window reads the file. The box now says "It plays here as it was last saved" (the game app 0.6.1), and the step's text follows. Passed its rerun by script on 2026-11-21 (EDGEweb session, 0.0.30 at `4905e85`, stand-in 0.6.1): the saved file played |

## DR3 Pins

EDGEdirector 0.0.26 with the game app 0.4.0 (2026-11-18). The Director's pins with no game, as [DR1's test](#dr1-the-directors-window) is run: the stand-in and its page in a browser. V stands at 0, 0 until **Go There** moves V. The stand-in prints a `pin` for each pin it would draw and an `unpin` for each it takes away.

**Before you start:** DR1's Desk, with Talk saved, in front of V, with no pins. Nothing playing.

| Step | Do | Expect |
|---|---|---|
| 1 | Open Talk. Under **Pins** click **Drop a Pin Here** with the box empty; then type `Stairs` and press Enter | Empty: nothing happens, and the box takes the cursor. With the name: a row Stairs, 0 m, with Go There, Actor Here (off), Scene Here, Drop Again, Remove. The stand-in prints a `pin` Stairs. Beside the scene's file on the Desk there is `Talk.pins.json` with `"format": "rednode-pins"` and the pin; the scene's file has `"pins"` with the path `Talk.pins.json` |
| 2 | Click the second actor's name on the strip, then that actor's **Here** on Stairs | The line turns red: the scene plays in front of V, so a pin is no place in it. Nothing changes |
| 3 | Click **Scene Here** on Stairs | The header reads "at the pin Stairs". The row has a tag "the scene". The scene's file has `"anchor"` with `"mode": "world"`, the pin's place and `"pin": "Stairs"` |
| 4 | Click **Play**, then **Go There** on the first actor in Cast, then type `Door` and drop it | A second row Door. Its distance is 0 m and Stairs's is more |
| 5 | Click the second actor's **Here** on Door | Adjust reads the mark with "at the pin Door"; Door's row has the actor's name as a tag. The stand-in prints one `move` of that actor to the pin's place |
| 6 | Click **Go There** on Stairs, then **Drop Again** on Door | V goes to Stairs (a `teleport`). Door is at V's place now: an `unpin` and a `pin` Door, and one `move` of the actor there. The mark in the file changed |
| 7 | Click **Stop**. In a text editor change Door's `x` in `Talk.pins.json` by 2 and save | Within about 3 s the actor's mark in Adjust is 2 m different, with no click, and the scene's file has it |
| 8 | Click **Left** in Adjust | The mark moves 10 cm and no longer says "at the pin"; Door's row loses the actor's tag |
| 9 | Click **Remove** on Stairs | The row goes and an `unpin` is printed. The header reads "at" with the three numbers the pin had: the scene stays there and follows nothing |
| 10 | Click **Scenes** | An `unpin` for each pin still drawn |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-21 | 1 to 10 | **Pass, 10 of 10.** Run by the EDGEweb session by script at the owner's request, on 0.0.29 at `355bd66` with the stand-in at the game app 0.6.0 (a trial EDGEkit 1.143.1 window, scratch Desk, cache, Library and `%APPDATA%`, REDbridge 0.14.0, the real game folder read only; the Director's page in a headless Edge with the stand-in's `--kit`, real pointer events, judged from the page, `edgedirector.state()` and the stand-in's output; nobody watched it live). Run twice from a reset scene (the first run clicked a wrong button). In step 7 the mark followed the pin file 1.3 s after it changed, with no click |

## DR3 Pins in the editor

EDGEdirector 0.0.27 (2026-11-18). Pins in VS Code: the inspector's Pins section, a pin for the scene's place and for a mark, the posts in the preview, and the scene following its pin file. No game and no stand-in.

**Before you start:** F5 (**Run EDGEdirector**) with a scratch `LOCALAPPDATA` and `APPDATA`. On the Desk a saved scene Talk with two actors of the game, in front of V. Beside Talk's file, a pin file `Talk.pins.json` with two pins 4 m apart (write it by hand in REDnode's format, or drop them with the stand-in, [DR3 Pins](#dr3-pins), steps 1 and 4). In `%APPDATA%\@rednode\overlay\pins`, a second pin file with one pin.

| Step | Do | Expect |
|---|---|---|
| 1 | Open Talk and click an empty part of the timeline | The inspector has a **Pins** section: a note that the scene has no pins, and **Choose Pins...** |
| 2 | Click **Choose Pins...** | A list with Talk's own file ("Beside this scene") and the second file ("Your pins in the game (REDnode)"), each with its number of pins, and Browse for a pin file |
| 3 | Pick Talk's own | Pins shows the name and "2 pins", a row for each pin with its place in the world, **The scene's place** set to In front of V, and a note that the pins are not in the preview while the scene plays in front of V. No posts in the preview |
| 4 | Set **The scene's place** to the first pin | Two yellow posts with the pins' names stand in the preview, the first at the origin. The pins' rows read Right and Forward from the origin, and the first names "the scene" |
| 5 | Select the second actor's track and set **At pin** to the second pin | The body stands at the second post. Right and Forward are that pin's. The pin's row in the scene's Pins names the actor |
| 6 | Type another number in **Right (m)** | The body moves, and At pin reads None |
| 7 | Set At pin to the second pin again and save. In a text editor move that pin 2 m in `Talk.pins.json` and save | Within about 3 s the post and the body move 2 m with no click; the status bar says the scene follows its pins; the tab is unsaved |
| 8 | Ctrl+Z | The body and the post go back |
| 9 | Click **Remove Pins** | The Pins section says no pins. The bodies stay where they are, the posts go, and At pin is gone from the track |
| 10 | Ctrl+Z, then **Choose Pins...** and pick the file from the game | The scene has that file's one pin; the actor's At pin shows the old pin as gone and keeps its place. A scene whose place was at a pin that is gone reads "The pin <name> (gone)" in The scene's place |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-21 | 1 to 10 | **Pass, 10 of 10.** Run by the EDGEweb session by script at the owner's request, on 0.0.29 at `355bd66` with the stand-in at the game app 0.6.0 (a trial EDGEkit 1.143.1 window, scratch Desk, cache, Library and `%APPDATA%`, REDbridge 0.14.0, the real game folder read only; the Director's page in a headless Edge with the stand-in's `--kit`, real pointer events, judged from the page, `edgedirector.state()` and the stand-in's output; nobody watched it live), steps 4, 5 and 7 by sight too. The pins folder was a scratch `%APPDATA%\@rednode\overlay\pins`, not the owner's. In step 7 the inspector followed the pin file 0.44 s after it changed |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Step 10: after another pin file was chosen, The scene's place read "In front of V" though the scene kept its place in the world: the gone pin had no entry in the list | Fixed in 0.0.30: it reads "The pin <name> (gone)". The step's text has it. Passed its rerun by script on 2026-11-21 (EDGEweb session, 0.0.30 at `4905e85`, stand-in 0.6.1), with the whole round, 10 of 10 |

## D6a Weather

EDGEdirector 0.0.28 with the game app 0.5.0 (2026-11-18). The weather track in VS Code, and the calls the Director would make, with the stand-in (`node dist/director-standin.mjs`). The stand-in prints `weather` with the state and the blend for a weather set, and `weather-back` when it is given back.

**Before you start:** F5 (**Run EDGEdirector**) with the game's files and REDbridge 0.14.0, as for D5b. A saved scene with one actor of the game with a clip 10 s long. The stand-in running on the same `LOCALAPPDATA`.

| Step | Do | Expect |
|---|---|---|
| 1 | **Add Track**, Weather; then again | A Weather lane. The second time: a message that a scene has one weather track, and no new lane |
| 2 | Add a clip on the Weather lane at 2 s, 4 s long, and select it | The inspector has **Weather** and **Blend (s)** (5). Within about 15 s the first time, Weather is a list of the game's weathers by plain name (Cloudy, Fog, Heavy clouds, Rain, Sunny, and more); before that, or without the game's files, a text box with a note. A note says the clip has no weather yet |
| 3 | Choose Rain | The clip reads Rain on the lane. **In the game** says the change starts at the clip's start and is asked to take 5 s, and that the weather goes back at the clip's end |
| 4 | Set Blend (s) to 6, then to 61 | 6: a note that the blend is longer than the clip. 61: refused with a message, and the box goes back to 6 |
| 5 | Drag the playhead to 3 s, then to 7 s | At 3 s the viewport's line starts with "Weather: Rain" and the view has a grey tint (`edgedirectorPreview.state().weather` is "Rain"); at 7 s neither |
| 6 | Add a second weather clip from 6 s to 8 s (touching the first) and choose Sunny | The first clip's note about going back at its end is gone; the second has it |
| 7 | Click **Play in Game**, **Play Anyway** | The stand-in prints, with the actor's calls: `weather` "WeatherPresets.Rain" with blend 6 about 2 s after the start, `weather` "WeatherPresets.Sunny" at 6 s, and `weather-back` at 8 s |
| 8 | Play again and click **Stop in Game** at about 4 s | A `weather-back` with the `remove` |
| 9 | Mute the Weather track and play | No `weather` is printed |
| 10 | Unmute it. Make a new scene with only a Weather track and one Rain clip, and click **Play in Game** | It plays: no `write` and no `spawn`, a `weather`, and at the clip's end `weather-back` and "The scene has ended" |
| 11 | In the stand-in's page (http://127.0.0.1:4173/) open the first scene | The strip has the Weather lane with Rain and Sunny on its clips, lit. The lane's name says in its tooltip that each clip holds its weather in the game |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-21 | 1 to 11 | **8 of 11; steps 3, 4 and 6 each missed the inspector's In the game lines.** Run by the EDGEweb session by script at the owner's request, on 0.0.29 at `355bd66` with the stand-in at the game app 0.6.0 (a trial EDGEkit 1.143.1 window, scratch Desk, cache, Library and `%APPDATA%`, REDbridge 0.14.0, the real game folder read only; the Director's page in a headless Edge with the stand-in's `--kit`, real pointer events, judged from the page, `edgedirector.state()` and the stand-in's output; nobody watched it live), step 5 by sight too. The list had the game's 15 weathers at once. In the stand-in the weather was set at each clip's start and given back at the last clip's end, at Stop, and not at all with the track muted; a scene with only weather played with no write and no spawn |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Steps 3, 4 and 6: a weather clip's inspector had no In the game heading and none of its lines (the change and its blend, going back at the end, a blend longer than the clip). The lines were in Play in Game's question and in the Director's window | Fixed in 0.0.30: the inspector shows In the game for a weather clip as for an actor's. Passed its rerun by script on 2026-11-21 (EDGEweb session, 0.0.30 at `4905e85`, stand-in 0.6.1): steps 3, 4 and 6 |
| Step 11: the weather lane's name in the Director's window had the tooltip "weather tracks do not play in the game yet" | Fixed in the game app 0.6.1: it says each clip holds its weather in the game. Passed by script on 2026-11-21 (EDGEweb session, stand-in 0.6.1) |
| Step 2: the text box of before the list was not seen | Left: the game had been read earlier in that window, so the list was there at once |
| Rerun: in a freshly started window the first scene with a weather track kept the text box ("not read yet") for 25 s; opened again, it had the list. A failed read was asked again only when the scene was next sent to the page | Changed in 0.0.31: asked again by itself every 5 s, six times. By script on 2026-11-25 (EDGEweb session, 0.0.31 at `63cdcef`, REDbridge 0.19.0, a trial EDGEkit window on a scratch profile; nobody watched): **missed.** A scene opened while the game's records were still loading kept the text box for 3 minutes; opened again it had the list. Found: the list did arrive, and the page did not draw the inspector again for it (it draws again only when the scene changes). Fixed in 0.0.32: the page draws again when the list comes, and an empty answer is asked for again. **Passed its rerun** (EDGEweb session, by script on 2026-11-25, 0.0.32 at `f1994ac`): the text box became the list of 15 by itself 11.5 s after the clip was selected, nothing touched, as the game's records finished loading |
| Rerun: on a scene's last weather clip a long blend said "the next change starts before this one is done", where the next change is the going back | Changed in 0.0.31: there it says the weather starts to go back before this one is done. By script on 2026-11-25 (EDGEweb session, 0.0.31 at `63cdcef`, REDbridge 0.19.0, a trial EDGEkit window on a scratch profile; nobody watched): **pass**, on a scene of one clip and on a last clip; a clip with another touching its end keeps "the next change starts" |
| Rerun: an `edgedirector.gamePath` that is not a game folder (no `bin\x64\Cyberpunk2077.exe`) was passed over for REDcode's without a word | Changed in 0.0.31: a warning says the setting is not used, once for each value, and the log has it. By script on 2026-11-25 (EDGEweb session, 0.0.31 at `63cdcef`, REDbridge 0.19.0, a trial EDGEkit window on a scratch profile; nobody watched): **pass** for what it does (one warning for each value, none for the same value again, the game read through REDcode's folder), with a fault in its words: the path read "bindCyberpunk2077.exe", its backslashes lost. Fixed in 0.0.32. Rerun (EDGEweb session, by script on 2026-11-25, 0.0.32 at `f1994ac`): the log's line reads `bin\x64\Cyberpunk2077.exe`; **the warning's own text was not read** (it had gone from the screen before the script looked). Read on 2026-11-26 (EDGEweb session, by script, 0.0.34 at `ad3faae`, `edgedirector.gamePath` at an empty folder): the Notifications centre held one warning, "EDGEdirector: the setting edgedirector.gamePath is not a Cyberpunk 2077 folder (no bin\x64\Cyberpunk2077.exe in it), so it is not used:" and the folder, **pass**; the game was read through REDcode's folder. After a second Reload Window with the same value the warning came again: as built, since "once for each value" is kept for one window only and a reload starts a new one |
| That run: an `edgedirector.bridgePath` with no REDbridge in it is passed over for REDcode's in the same silent way | Left, for the owner's word: the same warning could be said there |
| That run: EDGEdirector's log lines carry UTC times, REDbridge's lines beside them local time | Left |
| The rig of both runs of 2026-11-25, as EDGEweb corrected it afterwards: EDGEkit 1.143.1's built-in REDcode 0.10.13 was running in those windows (its built-in extensions are not switched off by `--disable-extensions`), though this checkout's REDcode was left out. The results stand: what the page showed and when | Noted. No run of EDGEdirector without REDcode beside it has been made on that rig |

## D6b Audio

EDGEdirector 0.0.33 with the game app 0.7.0 (2026-11-26). The audio track in VS Code, and the calls the Director would make, with the stand-in (`node dist/director-standin.mjs`). The stand-in prints `sound` with the copied file's name and its settings, `sound-stop` with the fade, and `game-sound` and `game-sound-stop` with the name.

**Before you start:** F5 (**Run EDGEdirector**). A saved scene on the Desk with one actor of the game with a clip 10 s long. Two sound files of a few seconds, one a WAV (any made-up tone will do) and one an MP3 or OGG. The stand-in running on the same `LOCALAPPDATA`. In the page's developer tools, `edgedirectorSound.state()` says which files are read, and what play started.

| Step | Do | Expect |
|---|---|---|
| 1 | **Add Track**, Audio, and select the track | The toolbar has **Add Sound File** and **Add Game Sound**, and no Add Clip; the inspector has the same two buttons and a note that sounds are heard flat in the game |
| 2 | Put the playhead at 2 s and click **Add Sound File**; pick the WAV | A clip at 2 s as long as the file, selected, labelled with the file's name on the lane (its Name box is empty), with its waveform. The file is in `audio` beside the scene's file. The inspector has **File** (`data-state` "found"), its length, **Volume** 1, **Fade in (s)**, **Fade out (s)**, **Follows**, and under **In the game** that it is heard flat, as if at V. `edgedirectorSound.state().loaded` has the file |
| 3 | Add the same file again at 12 s; then the MP3 or OGG at 20 s | The `audio` folder has the WAV once, and the second file. Each clip has a waveform (say if the MP3 or OGG has none: **File** then says why) |
| 4 | Drag the first clip's start edge 1 s to the right; then drag it left as far as it goes | The clip starts 1 s later and is 1 s shorter, the waveform loses its start, and the inspector says it plays from 1 s of the file. Dragged left it stops where the file starts. The end edge stops at the file's end the same way |
| 5 | Set **Volume** to 0.5, then to 3; **Fade in (s)** to 99 | 0.5 is taken and the waveform is lower. 3 and 99 are refused with a message, and the box goes back |
| 6 | Put the playhead at 1 s and press Space; stop after the clip. Then put it inside the clip and press Space | The sound is heard when the playhead reaches the clip; started inside, it is heard from that point of the file (`edgedirectorSound.state().started` has the file with its offset). Dragging the playhead makes no sound |
| 7 | Select the first clip, put the playhead inside it and press **S** | Two clips; the second plays the file from where the first ends. Undo puts it back |
| 8 | Click **Add Game Sound**. With EDGEwave: type a word and pick a sound. Without: type `ui_menu_onpress` | A hatched clip whose second line says "game sound, silent here", with the length the list gave or 2 s. The inspector has **Game sound**, **Hear**, **Change Game Sound...**, and under **In the game** that it is not heard in the preview's play and that the game does not say when it does not know the name |
| 9 | Click **Hear** | With EDGEwave one recording plays; without, a message says Hear needs EDGEwave |
| 10 | Click **Play in Game**, **Play Anyway** | The question lists the sounds' notes. The stand-in prints, with the actor's calls: `sound` with the WAV's copy and `"start"`, `"end"`, `"volume"`, `"fadeIn"` and `"category"` at the clip's start, `game-sound` at its clip's start and `game-sound-stop` at its end, and a `sound-stop` at each file's end |
| 11 | Play again and click **Stop in Game** while a sound plays | `sound-stop` with `"fadeOut":300`, with the `remove` |
| 12 | Mute the Audio track and play | No `sound` and no `game-sound` is printed |
| 13 | Unmute it. In Explorer rename the WAV in the `audio` folder; close the scene and open it again | The WAV's clips have no waveform; **File** has `data-state` "missing" and a note that the file is not in the scene's folder. **Play in Game**: a warning says the file is not in the scene's folder and is left out of the play, and the other sounds are printed. Rename the file back after |
| 14 | In the stand-in's page (http://127.0.0.1:4173/) open the scene and press **Play**, then drag the playhead into a file's clip | The strip has the Audio lane with the sounds' names on its clips, lit; its name's tooltip says each clip is a sound heard in the game. After the drag: a `sound-stop`, then `sound` with a later `"start"` |

| Round | Date | Steps | Result |
|---|---|---|---|
| 1 | 2026-11-26 | 1 to 14 | **14 of 14, with four small findings.** Run by the EDGEweb session by script, on 0.0.33 at `61074f9` with the stand-in at the game app 0.7.0 (a trial EDGEkit 1.143.1 on a scratch profile, real mouse and key events; window A with no EDGEwave and no REDcode, window B with both; a scene with one actor and three clips to 10.9 s; a 3 s WAV tone and a 2.892 s OGG; the Director's page in a headless Edge). Nobody watched and nobody listened: screenshots timed out, so the lane was read from the canvas's pixels, and whether sound came out of the speakers is **not checked**. The page read the WAV and the OGG from the scene's `audio` folder inside VS Code (step 2, 3: `loaded` has both, `failed` is empty, the clips' pixels vary as a waveform); MP3 and FLAC were not tried. Step 8 passed in both windows (an input box without EDGEwave; with it a list, where a picked sound of 1.42 s gave a clip 1.4 s long). Step 9: without EDGEwave the message; with it, Hear gave no refusal in 8 s, and **that a recording played is not confirmed**; Hear on a name the game does not have was answered with EDGEwave's reason. Not read: the words "game sound, silent here" on the clip (canvas text) |
| 2 | 2026-11-26 | 4, 10, 13, 14, on 0.0.34 at `38b3193` with the stand-in at 0.7.1 | **Pass: the four fixes hold.** By script in the EDGEweb session, on the same rig, in the window without EDGEwave. Still no pictures and nothing heard |
| 3 | 2026-11-26 | 3, with an MP3 and a FLAC, on 0.0.34 at `ad3faae` | **Pass.** By script in the EDGEweb session (its nightly round, a trial EDGEkit). A 4 s MP3 and a 5 s FLAC were each copied into the scene's `audio` folder, each clip as long as its file with a waveform, the inspector's File, length and Plays right, and `edgedirectorSound.state()` listed both as read with none failed. Nothing heard |

What round 1 found, and what was done:

| Found | Done |
|---|---|
| Step 4: after the start edge was dragged right (to 2.8667, a snap to another clip's edge) and then far left, the clip started at 1.9997, not 2: the start point was kept to a thousandth of a second, the lane's times finer | Fixed in 0.0.34: the start point is kept as fine as the lane's times, and a unit test drags in and out again. **Passed its rerun** (round 2): in to the snapped edge and far left gave 2 s and 3 s long; in by 0.73 s with Snap off, the same |
| Numbers went to the Director unrounded (`"end":2.8919999999999995`, `"start":1.1999999999999993`), and so did `edgedirectorSound.state().started` | Fixed in the game app 0.7.1 and 0.0.34: rounded to a tenth of a millisecond. **Passed its rerun**: no number with more than 4 decimals in a whole play's sound lines |
| Step 13: with a file missing, the Play Anyway question still listed the notes of that file's clips, though they are left out of the play | Fixed in 0.0.34: their notes are left out of the question; the warning says the file is left out. **Passed its rerun**: 8 places with the file away (12 with it there), none of them the missing file's, and the warning still comes |
| Step 14: the stand-in's page logged one 404 at load | Probably the browser's own request for an icon: the stand-in answers it with nothing since 0.7.1. **Passed its rerun**: no console error at load or during a play, so it was the icon |
| Step 2: the clip's Name box is empty | As meant: the lane labels the clip with the file's name until it is given a name of its own. The step's words changed |
