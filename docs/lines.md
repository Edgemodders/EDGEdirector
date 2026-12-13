---
title: Lines
---

# <span class="y">Lines</span>: an actor speaks

**Status: agreed by the owner on 2026-12-12, all seven questions as recommended** (L1 to L7, at [the end](#questions-for-the-owner)). Written the same day. What is built of it is at [What is built](#what-is-built). It answers [EDGEdirector #4](https://github.com/Edgemodders/EDGEdirector/issues/4), which the REDnode session filed at the owner's word.

The owner asked for spoken lines on 2026-12-08: an actor says a line, lips moving, while their body plays its clips. The design's section [Lines: an actor speaks](design.html#lines-an-actor-speaks) proposed a line track beside the actor's and left the game's side open until REDnode's spike. The spike has answered. This plan is the whole feature on that answer.

## What it ends with

Judy stands with her arms crossed and, two seconds in, says one of her own lines from the game. In the editor the line is a clip on a lane under Judy's; the preview plays her voice and shows the words. In the game her lips move with the voice and the subtitle shows, while her body goes on with its clips.

## What it rests on

| Fact | Source |
|---|---|
| A person REDnode spawned, playing a written workspot, spoke one of the game's lines with voice, lips and subtitle; a jump to another clip played while she spoke | REDnode #69 round 3, passed in the game on 2026-12-12 (game 2.51); REDnode's docs/world.md |
| Lips come only from a line inside a `.scene`. A dialog line event, a voice tag, a face event in the workspot and the lip clip as a body clip all gave voice and no lips | The same |
| The scene finds the person by an entity tag, set at the spawn: `world.spawn({ tags, workspot })` | The same; built |
| A scene is started by a fact that a quest phase waits on. The phase is added through ArchiveXL's `quest` key and **merged only when a save loads** | The same |
| A `.scene` swapped into the running game is read again: a new line played after a swap of about 100 ms | The same (REDswap). A swap while that scene plays is untested |
| A scene with no body event leaves the body to the workspot | The same |
| The rules a scene must keep, each a crash or dead lips when missed: its own actors numbered from 0 and V after them; never a line whose speaker is not there; no spawns of its own; each speaker's lip sync set listed; a facial idle and no body idle; each line's words in the scene's own text store | REDnode's docs/world.md, "#69 next"; EDGEquest #12 |
| EDGEquest is asked for a scene writer other tools call: actors by tag, lines by string id, a fact that starts the scene and a second fact set at its end | EDGEquest #12, filed 2026-12-12, not built; no EDGEquest session was running that day |
| REDcode's `lipsync_lines` names a game line by its lip sync set's path, the clip's name in it, the string id, the voice file (`.wem`), the words and the length | REDcode, 2026-12-08 |
| REDnode plans, not built: starting a scene by its fact and telling when it ends; refusing to start a scene whose tagged people are not in the world | EDGEdirector #4 |

**REDnode's answers on #4 (2026-12-12, from its runs in the game that day):**

| Asked | Answer |
|---|---|
| Slots | **They hold.** REDnode's spike is one phase with four scenes, each on its own fact, merged once at a save's load; each scene file was rewritten and swapped six times in one session with no load and no fault, and the new version played each time. Swap a slot only while it is not playing. An unused slot keeps a valid scene with no line; no file at all is untested |
| A scene that ends (S1) | **Passed.** The scene ended 3 s after its line and gave the person back to her workspot, and it played again |
| Two scenes on one person | They work one after the other. The second must wait until the first has ended: a person is in one scene at a time. So two lines of one actor need a gap as long as the scene's end takes (3 s in the spike; how short it can be is not known) |
| Stopping a line part way | Untested. Let the line end, then remove the person |
| The call | Not built; proposed as `scenes.play(fact, { people, timeoutMs })`: it refuses unless every tagged person is in the world, sets the fact, and resolves when the phase sets `<fact>_done`. REDnode raises it with the owner |
| Where the voice comes from | From the speaker in every run so far; not checked by walking round her |
| A made line | **REDcode's made lip clip played (P-line), on a line whose string id was registered** in EDGEquest's voice-over and subtitle maps. An unregistered line shows only the speaker's name. So a made line needs EDGEquest's registration as well as its set |

**Still unverified:** a speaker other than Angie (S2); lines from two of the game's scenes in one of ours (S3, which one scene for each line avoids); stopping part way; how short a scene's end can be.

## The shape

| Thing | Proposed |
|---|---|
| The lane | A **line** lane that belongs to one actor track, drawn under it with the actor's name. An actor has none or one. It mutes, moves, copies and is removed with its actor |
| A line clip | One line: `clip.line = { id, set, clip, voice, text, seconds }`, the names REDcode gives for a game line (the string id, the lip sync set's path, the clip's name in it, the voice file's path, the words, the length). Its length is the voice's and cannot be stretched. Line clips do not overlap on a lane, and the game needs a gap after each for its scene to end (3 s in REDnode's spike): a line that starts sooner is marked, with a note under **In the game** |
| One scene for each line | Each line clip becomes one small `.scene` with one actor and one line, started by its own fact. The timeline keeps the time: the game app sets the fact at the clip's start, as it sends a jump. So a line is edited, moved and swapped by itself, and the open question of two game scenes' lines in one scene (S3) does not arise |
| The actor's tag | Each speaking actor is spawned with a tag of the play (`edgedirector_<track>`); every scene of that actor finds them by it |
| Slots, while authoring | A phase is merged only at a save's load, so a new line cannot bring a new phase into a running game. The game app's own download carries one phase with a fixed number of slots (say 32): slot `n` waits on the fact `edgedirector_line_<n>` and plays the scene file `edgedirector\lines\slot_<n>.scene`. A scene's lines take slots in time order; writing a line means swapping its scene into its slot. The phase never changes. REDnode's spike works this way and held (above); an unused slot keeps a scene with no line |
| Where the scenes are kept | Written by the extension into `lines` beside the scene's file, with the packed archive, when a line is added or changed. The game app swaps that archive in when it opens or plays the scene and its copy is older, so a scene with lines also plays with VS Code closed |
| In the cue sheet | A cast member gains `tag`; `sheet.lines = [{ t, track, slot, seconds }]`. Notes: a line whose scene is not written yet; a line on an actor who is left out |
| In the game app | At a play: the lines' archive swapped in if needed (never while a line plays), speaking actors spawned with their tags, each line's fact set at its time through REDnode's call, which refuses when the speaker is gone. Stop, a seek and the loop let a line that has started end before its speaker is removed, until REDnode has a tested way to stop one |
| In the preview | The voice is heard at the clip and the words show as a subtitle in the view. The face is not drawn |
| In a packed mod (D7) | The same scenes with the mod's own names and one phase of exactly its lines, in the mod's archive. Not in this plan's build: D7 packs nothing yet |

## The parts

| Part | What | Waits on |
|---|---|---|
| **LN1 The lane and the clip** | The line lane under an actor, the clip in the document (pure, in `src/line.ts`), the inspector (the words, the speaker, the length), copy and paste, the tooltip. A line is added by its string id typed in, to start with | Nothing |
| **LN2 Choosing a line, hearing it** | **Add Line**: a search of the game's lines for the track's actor (the words, the length), through REDcode's line list. The preview plays the voice and shows the words | How EDGEdirector reaches the line list and the voice as sound (below) |
| **LN3 The scenes** | Each line's scene written through EDGEquest's writer, packed, kept beside the scene's file; rewritten when the line changes | EDGEquest #12 |
| **LN4 The game** | The slots' phase in the game app's download; the swap; tags at the spawn; facts at the lines' times; Stop | REDnode's start-by-fact call; S1 (a scene that ends); the slots tried in the game |
| **LN5 The owner's test** | **Test L**, in the game: one actor, one line; a line through a clip change; two actors who speak in turn; a line changed in VS Code and played again with no reload; Stop in the middle of a line | LN4 |

LN1 can be built at once and run by script. LN2 to LN4 each wait on another tool, named in the table.

## What is built

**LN1 The lane and the clip, with the picker of LN2: EDGEdirector 0.0.54 with the game app 0.10.0 (2026-12-12). 128 unit tests; the page seen in a headless browser with the harness; the line list read from the real game (2.51) by a script. Not run in VS Code.**

| Part | Where |
|---|---|
| The line lane and the line clip: `track.of`, `track.voice`, `clip.line`; `lineOf`, `lineLabel`, `lineTrackOf`, `speakerOf`, `voiceOf`, `addLineTrack`, `setVoice`, `addLineClip`, `guessVoice`, `lineNotes`, `SceneTail` (3 s) | `src/line.ts` (pure) |
| The document's rules: the track kind `line`; a lane names an actor's track and is read back under it; it goes with its actor at Remove, at a move and at a copy (`pasteTrack(doc, track, line)`, `Held.line`); a line is not trimmed, split or made empty; Add Track does not offer the kind | `src/doc.ts` |
| The notes under **In the game**: lines do not play in the game yet (once for a lane); a line too soon after the one before; a line with nobody to say it. The cue sheet carries no lines yet | `src/cues.ts` (note kind `line`) |
| The tooltip: the words in full, the speaker, the time | `src/tip.ts` |
| The page: the lane's head (Line · the speaker), the clip's inspector (Says, Speaker, Line id, Voice file, Lip sync), the lane's inspector (Speaker, Voice, **Add Line...**, **Choose Voice...**, **Remove Line Lane**), **Add Line Lane** on an actor's track, **Add Line** in the toolbar, a double-click on the lane | `webview/editor.ts`, `media/editor.css`, `src/editor.ts` (`#addLine`, the page message `line`, `LineHost`) |
| The pickers: whose voice (the game's 810 voices, the one that fits the actor's name first), then a line of that voice (its words, its length, its scene), filled scene by scene as the game is read | `src/linePicker.ts`, the `lines` host in `src/extension.ts` |
| REDcode's line list, copied unchanged from its `packages/lipsync-core/src/lines.ts` at `195e5d3`: the game's lip sync map, each scene's set, the words and the voice file, through REDbridge (`anims.info`, `loc.lines`, `hash.resolve`) | `src/core/lipsyncLines.ts` |
| The game app reads a scene with line lanes and shows them in its strip; it plays none | `director/floor.ts`; the app's version 0.10.0 |

Found on the real game (2.51, a script outside VS Code): 810 voices, read in about 4 s the first time; Judy's first 30 scenes of 58 in 3 s (826 lines, 821 with words, 823 with a voice file), the next 30 in under a second.

**0.0.55 (2026-12-12):** the preview shows a line's words, with who says them, while the playhead is in it (`state().said` in `webview/preview.ts`); a line in another language reads as its translation (`plainWords`). LN1's round by script passed steps 1 to 14 on 0.0.54 ([the tests](testing.html#lines-in-the-editor)).

**What the other tools have now (their messages of 2026-12-12; neither has run in the game):**

| Tool | What |
|---|---|
| EDGEquest | The writer of #12 is on its main, not released: `api.writeSpeakingFiles({ outDir, scenes: [{ path, actors: [{ name, tag, from: { scene, actor }, lipsync }], lines: [{ speaker, stringId, ms, at }] }] })` through its extension API (`apiVersion === 1`); `phase: { path, slots: [{ scene, fact }] }` and `xl` for a packed mod; the answer is `{ files, errors, warnings, lines }`, and nothing is written when `errors` is not empty. `from` names a game scene and its actor, for the face idle and the cinematic sets; `lipsync` is the language's own set (`base\localization\en-us\lipsync\...`). Its docs/api.md has the shape. So **LN3 can be built** |
| REDnode | `scenes.play(fact, { people, timeoutMs, startMs })` is built in 0.92.3, not run in the game: it refuses while a person of `people` is not in the world or the same fact still plays, sets `<fact>_done` to 0 and the fact, and resolves `{ ended: true, ms }` when the phase sets `<fact>_done` to 1. So each slot is: wait for the fact, set it to 0, play the scene, set `<fact>_done` to 1, wait again. The slots' phase is EDGEquest's to write. A scene's end shorter than 3 s (0.5 s) is in its next round. A line id the game did not know at its start most likely needs a restart before it plays (unverified); the game's own lines are fine |

**LN3 The scenes: EDGEdirector 0.0.56 (2026-12-12). 134 unit tests; the request tried against EDGEquest's real writer (its main at `e2242a3`) and the game's files by a script outside VS Code. Not run in VS Code.**

| Part | Where |
|---|---|
| The slots: 32, each a scene `mod\edgedirector\lines\slot_<nn>.scene` and a fact `edgedirector_line_<nn>`; the phase `mod\edgedirector\lines\slots.questphase`; a speaker's tag `edgedirector_<track>`. A scene's lines take the slots in time order (`spokenLines`). `speakingScenes` makes the writer's request: one actor named `speaker`, found by the tag, with `from: { scene, voiceTag }`, the record, the voice tag and the line's own lip sync set; one line by its string id, 1 s into the scene (`LeadMs`), its length in ms, its words; `holdMs` 3000. `idleScenes` and `slotsPhase` are the unused slots' scenes and the phase, for the game app's download (LN4) | `src/lineScenes.ts` (pure) |
| A line keeps the game scene it is spoken in and its voice tag's id, from the moment it is picked (`line.scene`, `line.voiceTag`). A line picked by 0.0.54 or 0.0.55 has neither and says so: delete it and add it again | `src/line.ts`, `src/linePicker.ts` |
| The cue sheet: `sheet.lines = [{ t, track, slot, fact, seconds }]`, the fact set `LeadMs` before the line's start (not before 0), and `tag` on a speaker's cast member. A line whose actor has no clip the game can play is left out, with a note. The game app does not read them yet | `src/cues.ts` |
| The `lines` folder beside the scene's file: `archive` (what the writer wrote, at game paths), `packed/edgedirector_lines.archive` (REDbridge's `project.pack`), `lines.json` (the key of what was written, how many, the writer's warnings). Written when the lines differ from what is there; left alone while current (a line that only moves in time changes nothing); kept as it was when the writer refuses; emptied when the scene has no line left | `src/lineFiles.ts` (no VS Code; the writer and the packer are handed in) |
| When: at each save of a scene whose lines changed, quietly, with a line in the output channel; and the command **EDGEdirector: Write the Lines' Scenes**, which also says the outcome in a message. Without EDGEquest's writer it says what is needed and leaves the lines in the scene | `src/extension.ts` (`writeSceneLines`, `edgedirector.writeLines`) |

Found with the real writer and the game (2.51, REDbridge 0.23.0): one of Judy's lines, by her voice tag and its game scene, was written with no error and no warning (8 KB, the line registered, 1000 ms in, 2433 ms long) and packed (8 KB). The 32 placeholders with the phase and its `.xl` were written too: 34 files, each placeholder with the writer's warning that a scene with no actor at all is unverified in the game.

**0.0.57 (2026-12-12), from REDnode's answer on the in-game part:** a scene's archive carries **all 32 slots and the phase** each time (a line's scene where a line is, a scene with no line elsewhere), under the one name `edgedirector_lines.archive`. The game app's own download carries an archive of the same name with 32 scenes with no line and the same phase. So a swap is a plain replacement of one archive by another, and no path is ever in two archives; which archive wins when two hold one path has not been seen in a running game. The phase is never changed by a swap: it is read at a save's load.

**For LN4 (REDnode, 2026-12-12):** `archives.reload([fullPath], { refresh: false })` from the game app copies the file into the game's `archive\pc\mod` (replacing the mounted archive of the same name, or adding it) and swaps it in, in about 110 ms; it answers `{ reloaded, failed: [{ file, why }], via, ms }`, needs the `archives` permission, and throws at the main menu or for a missing file. `refresh: false` keeps REDnode's spawns as they are. Swap only while none of that archive's scenes plays. A slot whose fact is never set is never read by the game.

**Passed in the game on REDnode's side (its messages of 2026-12-12; not run with EDGEdirector):** `scenes.play` through a phase written by EDGEquest's writer answered at the scene's end, replayed, and refused when the person was missing; a scene archive swapped live plays, with a lip clip inside it. **A line id registered while the game runs is not read, even after a save's load: it needs a game restart.** The game's own lines are registered already, so they play at once; this matters for made lines. For those REDnode built `world.speak(person, { set, clip, wem, seconds })` (0.92.4, experimental, not run in the game): it plays a made line at once through REDnode's own slots, with "…" as its subtitle. **It passed in the game on 2026-12-13 (REDnode's message; REDnode 0.93.0, game 2.51; its docs/world.md, "world.speak: results"):** after `world.speakSetup({ slots, line })` and a game restart, a spawned person said and mouthed a made line (REDcode's clip, EDGEwave's `.wem`) twice. The setup's line fills every slot at the game's start, so a later line only replaces files the game had at its start. This is the route for made lines here, not planned or built. **A save made while a line's scene runs likely brings the phase back mid-scene, and it then takes no facts** (REDnode: likely, not proven): the game app should say so, and a new path for the phase is the way out if it happens.

**LN4 The game: EDGEdirector 0.0.58 with the game app 0.11.0 (2026-12-13). 139 unit tests, the player against stand-ins for REDnode's `archives` and `scenes`. Not run in VS Code, not run in the game.**

| Part | Where |
|---|---|
| The game app's own lines archive: 32 scenes with no line, the phase, and its ArchiveXL file, made by EDGEquest's writer on a PC with the game and kept in the repo (the owner's yes, 2026-12-13). `base.json` says when and with what. Nothing from the game is in it | `director/lines`; made by `tools/lines-base.ts` (its header has the commands) |
| The download: the app's zip now also puts `edgedirector_lines.archive` and `edgedirector_lines.archive.xl` into `archive\pc\mod`. The developer's copy command puts them there too when no such archive is there yet | `tools/release/director-zip.mjs`; `install` in `src/play.ts` |
| What a play is given: `request.lines`, the scene's packed archive on this PC with its key, or why there is none to use (not written, or older than the scene's lines) | `linesFor` in `src/lineFiles.ts`; `director/floor.ts` (the app's own Play), `src/extension.ts` (Play in Game) |
| The play: before anybody is spawned the archive is swapped in with `archives.reload([file], { refresh: false })`, unless the game has that key already; each speaker is spawned with their tag; each line's `scenes.play(fact, { people: [the speaker] })` is called at its time. A line that comes while the same actor's line still runs is left out, with a note. Stop, and a new play, wait for a line that has started to end before the cast is removed ("Waiting for a line to end"). A seek or a play from inside a line leaves that line out. When REDnode has no `scenes`, the scenes are not written, or the swap fails, the lines are left out with the reason and the rest plays. A note says not to save the game while a line is said | `director/play.mjs` (`say`, `quiet`, `swapped`); `director/mod.ts` hands in REDnode's `archives` and `scenes` when it has them |
| The editor no longer says lines do not play in the game | `src/line.ts` |
| The stand-in prints `swap`, `line` and `line-end`; `--line-ms` sets how long a line's scene lasts, `--no-lines` stands in for an older REDnode | `director/standin.ts` |

**REDnode's answers (2026-12-13):** replacing an archive the game mounted at its start is the case its tests passed (a same-named archive swapped over the one mounted at start, no fault). The speaker's id as `world.spawn` answered it is what `scenes.play` wants; the tag is what the scene finds them by. REDswap replaces the file in the game's folder through a temporary file, so a mod manager's hardlink is replaced by a plain file and the library's copy is not changed: **EDGEdeck's next deploy will report `edgedirector_lines.archive` as changed in the game's folder; Restore is right**, since the next play swaps it again. A swap can replace a file behind a line id the game knew at its start and cannot add an id; for the game's own lines nothing of that is in EDGEdirector's archive (it holds the scenes and the phase; the voice and the lip sync set are the game's own files). It will matter for made lines, whose voice file and set would be in the archive: then the app's own archive should carry a placeholder at each slot's paths.

**A known limit, the language (REDnode, 2026-12-13):** the game's lip sync sets and voices are kept for each language, and the voice follows the player's own. EDGEdirector picks and writes lines in `en-us` only, so with the game's voice language set to another, a line is heard in that language with English lips, or with none. While authoring on one PC with English voices this does not show. A packed mod (D7) must write its lines' scenes for each language, or for the player's (`game.language()`): to plan with D7. Each line keeps the exact set and clip of the game's own scene (`f_` or `m_`), which is what the game needs; a line of one character said by another actor worked in REDnode's runs.

**Unverified until the game (the owner's Test K):** all of it together; that the phase in the app's archive is taken at a save's load beside a scene's archive of the same name; the 1 s lead. The app's manifest does not name ArchiveXL as a requirement yet (whether REDnode's manifest can is not known): its description and changelog say it.

**Not built:** the voice heard in the preview (the rest of LN2: a voice file is a `.wem`, and no tool here plays one in VS Code yet); the scenes (LN3); anything in the game (LN4). A line's language is always `en-us`. An older game app (0.9.0 and before) refuses a scene that has a line lane.

## Asked of other tools

| Of | What |
|---|---|
| REDnode (on #4) | The slots idea, for its view and a try in the game; the call that sets a line's fact and tells its end; how a line is stopped part way; whether two scenes may hold one person one after the other; S1 first of its spikes, since every line needs it |
| EDGEquest (on #12) | That EDGEdirector's use is one actor and one line for each scene, a scene path and a fact given by the caller, and no phase of its own while authoring (the slots' phase is fixed); for a packed mod, one phase over a list of scenes |
| REDcode | How another extension reads its line list (an API of its extension, or the same data through REDbridge), and how the voice file becomes sound the preview can play (EDGEwave already plays game lines) |

## Not in this plan

| Thing | Why |
|---|---|
| Made lines (typed words, a voice from EDGEwave, lips from REDcode) | REDcode's Lip Sync L2 does not write them yet; REDnode's S4 follows it. The clip's shape already fits them |
| V speaking | V is not a spawned person; it goes with [V as an actor](v-as-an-actor.html) |
| A face in the preview | The preview's bodies are plain; a head that speaks needs REDcode's shared viewer |
| Lines in a packed mod | D7 |

## Questions for the owner

| | Question | Recommended |
|---|---|---|
| L1 | A line lane under its actor, one for each actor, as the design proposed? | Yes |
| L2 | One small scene for each line, with the timeline keeping the time? | Yes. The other way, one scene for a whole conversation, makes the game keep the time and every edit rewrite all of it |
| L3 | Slots: the game app's download carries a fixed phase, so a new line needs no reload of the save? | Yes. REDnode's spike works this way and held in the game. Without it a new line plays only after a save is loaded |
| L4 | The game app then needs ArchiveXL, as a new requirement of its download? | Yes: the phase cannot be added without it |
| L5 | The game's own lines first; made lines when REDcode writes them? | Yes |
| L6 | Build LN1 now, and LN2 to LN4 as each tool's part lands, ahead of V as an actor and the camera? | Yes: it is the feature you asked for first |
| L7 | Until EDGEquest's writer exists, wait for it, not write scenes with a copy of REDnode's spike generator? | Yes. The rules that crash the game belong in one writer. If EDGEquest has no session soon, say so and I ask REDnode for a stopgap |
