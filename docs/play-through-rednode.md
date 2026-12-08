---
title: Play in Game through REDnode
---

# <span class="y">Play in Game</span> through REDnode

**Status: agreed by the owner on 2026-12-07, all four questions as recommended** (W1 to W4, at [the end](#questions-for-the-owner)). Written on 2026-12-06. What is built of it is at [What is built](#what-is-built).

This is "way A" of [D5's plan](d5-play-in-game.html#how-vs-code-reaches-the-player): **Play in Game** in VS Code reaches the game app through REDnode's own call for tools, in place of a folder of files. D5 chose it as the right way and built the folder (way B) because REDnode did not have the call yet. REDnode has it since 0.70.0 (REDnode #48 part 1, passed in the game on 2026-11-23).

## What it ends with

The owner clicks **Play in Game** in VS Code. The first time, a window in the game asks whether the tool EDGEdirector may call the mod EDGEdirector; after Allow the scene plays as today. When something is wrong (the game is not running, the game app is off or old, the player said no), VS Code says which at once, in words, with no wait of 8 seconds.

Nothing changes in what plays: the cue sheet, the game app's player and its window stay as they are.

## What is there today (way B)

| File in `%LOCALAPPDATA%\EDGEdirector\play` | Written by | What |
|---|---|---|
| `request.json` | The extension | Play (the cue sheet, the set, the sound files by path) or stop |
| `state.json` | The game app | What the play is doing; the extension reads it four times a second |
| `alive.json` | The game app | Its version and a heartbeat; older than 5 s means it is not running |
| `roots.json` | The extension | Where the Library and the open project are, for scenes the game app opens by itself |
| `editor.json` | The extension | Which scenes have unsaved changes in VS Code |

| Weak point | Why |
|---|---|
| A play that gets no answer waits 8 s before it says so | A file has no reply: silence is the only sign |
| The reason is a guess | "The player did not answer" covers a game that is not running, an app switched off, and a REDnode that is too old |
| The player never agrees to it in the game | Any program of the player's own that writes the folder starts a play. REDnode's Allow is the platform's way to ask |
| Old files stay behind | A `state.json` of yesterday's play is read as if it were news until its id is checked |

## What it rests on

| Fact | Source |
|---|---|
| While REDnode runs it writes `%LOCALAPPDATA%\REDnode\editor.json` with its port and a token made new each run. Only the player's own programs can read it. The channel listens on 127.0.0.1 only and refuses requests from web pages | REDnode's docs/overlay-apps.md, "Editor tools: the editor channel" |
| `GET /editor/info` answers `{ ok, version, connected }`: REDnode's version and whether the game is linked | The same |
| `POST /editor/service.call` with `{ editor, package, call, args }` calls a function of the package's service file and answers `{ ok: true, result }`. Up to 2 MB. A call waits at most 30 s | The same; REDnode 0.70.0 |
| The first call from a tool to a package opens the **Editor request** window in the game. The Allow covers that tool and that package and lasts until REDnode restarts. A Deny, or no answer, is a 403 until then | The same |
| Refusals come in words: no such package or no service (404), denied (403), no such function, the function threw or timed out (422), the game not linked (409), a refused connection when REDnode is not running | The same |
| Inside the function `service.caller()` is `{ editor: "EDGEdirector", name: "editor:EDGEdirector" }` | The same |
| The game app's service file already offers `play`, `stop` and `state` | `director/service.mjs` |
| EDGEhack's Try Live reaches the game the same way | `../EDGEhack/src/tryLive.ts` |

**Unverified:** that the call from VS Code waits while the Editor request window is open and answers when the player clicks (REDnode's notes say "403 denied or no answer", which reads so). How long the window waits before it counts as no answer.

## The plan

| Part | What |
|---|---|
| The channel | A new file with no VS Code in it, `src/channel.ts`: reads REDnode's `editor.json`, sends a call with the token, and turns each refusal into one of a few named reasons (`noRednode`, `noGame`, `noApp`, `denied`, `failed` with the app's own words) |
| Play and Stop | `play(request)` and `stop()` go through the channel. The answer is the play's first state, so "Writing 2 workspots" shows at once |
| Following a play | The extension asks `state()` twice a second while a play runs, and stops asking when it is over. The playhead runs on VS Code's clock from the start time the app answered, as today |
| Is it there | Before a play: `info` says whether REDnode runs and the game is linked; a new function `hello()` answers the game app's version. So the four cases of today's check (no REDnode, no app, an older app, an app that is not running) are told apart by what answered, with the game's folder looked at only to say "it is installed and not running" |
| What the player sees in VS Code | One line for each reason. Denied: "You denied EDGEdirector in the game. It holds until REDnode is started again." Waiting for the Allow: "Answer the question in the game" |
| The game app | Its service gains `hello()`. `play` and `stop` note who called (`from: "VS Code"`, as the request's file does today, for the "In the game" tag). Its inbox no longer reads `request.json`. Its version rises to 0.8.0 and it asks for REDnode 0.70.0 |
| The stand-in | `dist/director-standin.mjs` gains a stand-in for REDnode's channel: it writes an `editor.json` into the scratch `LOCALAPPDATA` and answers `info` and `service.call`, with switches for Deny, a late Allow, and a game that is not linked. So the VS Code round runs by script with no game |

### What stays on the folder

`roots.json` and `editor.json` (the unsaved scenes) are written every few seconds whether or not anybody pressed anything. Sent through the channel, the first of them would open REDnode's Allow window in the game with no click in VS Code to explain it. So they stay files: they are quiet, they start nothing in the game, and they are in the player's own profile. `alive.json` stays too, for the game app's own window and for the "installed and not running" message. Sound files are still named by where they are on this PC.

## Steps

| Step | What | Ends with |
|---|---|---|
| A1 | `src/channel.ts` and its unit tests against a small local server (each refusal, a missing or old `editor.json`) | Tests pass |
| A2 | The stand-in's channel | `node dist/director-standin.mjs --channel` answers a call made by hand |
| A3 | The game app: `hello`, the caller noted, the inbox without `request.json`; 0.8.0 | The window's "In the game" tag as today, against the stand-in |
| A4 | The extension: Play, Stop, the follow and the check on the channel; the messages | A scene plays against the stand-in from VS Code |
| A5 | The tests rewritten: "D5d Play in game, in VS Code" (its steps on the player's answers), a new step for the Allow and for Deny; Test E's E12 and E14 | A round by script |

## What is built

All five steps, on 2026-12-07, as EDGEdirector 0.0.40 with the game app 0.8.0. **Not run in VS Code and not run in the game.** Run so far: 8 unit tests (`test/channel.test.ts`, `test/calls.test.ts`), and the stand-in's channel called by hand.

| Part | Where | What |
|---|---|---|
| The channel | `src/channel.ts` | `info()` and `call(package, function, args)`. Reads REDnode's `editor.json` (a file whose `pid` no longer runs counts as no REDnode). Each refusal is a `ChannelError` with a `reason`: `noRednode`, `noGame` (409), `noApp` (404), `denied` (403), `failed` (anything else, with REDnode's or the app's words). A call over 2 MB is not sent. A call waits up to 6 minutes, since the first one waits for the player's Allow |
| The check and the calls | `src/play.ts` | `ready()` asks REDnode's `info`, then the app's `hello`, and answers `ok` or why not: `noRednode`, `oldRednode` (older than 0.70.0), `noGame`, `noApp`, `olderApp` (also an app whose service has no `hello`), `denied`, `failed`. `sendPlay`, `sendStop`, `askState`, `playId`. `request()` and the request file are gone |
| The extension | `src/extension.ts` | **Play in Game**: `ready()`, then `sendPlay`, whose answer is the play's first state, then `askState` twice a second until the play is over. Waiting more than 1.5 s for the check shows "Waiting for the game: if REDnode asks there, answer its question". A state with another play's id means the game app's window or another mod took over. REDnode or the app gone turns the line red at the next ask; four slow answers in a row do too. **Stop in Game** is `sendStop`, and shows the state it answers. For a missing REDnode or app, the game's folder is looked at to choose the message (no REDnode there, no app, an older app, or not running) |
| The game app | `director/calls.ts`, `director/service.mjs` | The service offers `hello`, `play`, `stop`, `state`. `play` goes through the stage manager, so the window shows it, and answers when the new play's own state is there. The caller is REDnode's `service.caller()`: a tool reads "(from VS Code)" in the window, another mod is named. `mod.ts` keeps the calls on `globalThis.edgedirectorCalls` for `service.mjs` |
| The folder | `director/inbox.mjs` | `heartbeat` writes `alive.json` and removes a `request.json` left by an older extension. `state.json` is still written, as the record of a play. `roots.json` and `editor.json` as before |
| The stand-in | `director/standin.ts` | `--channel` writes `REDnode\editor.json` under `LOCALAPPDATA` (never over one whose `pid` runs) and answers `/editor/info` and `/editor/service.call` with the token, refusing an `Origin` header, as REDnode does. Switches: `--deny`, `--allow-ms <n>`, `--unlinked`, `--no-app`. It prints `editor-request` and each `service` call |

Differences from the plan as written: the playhead's start time comes from `state` (the first answer is usually "writing", before there is one); `alive.json` is no longer read by the extension, which asks the app itself.

**An older pair still works together, a mixed pair does not:** the extension 0.0.38 with the game app 0.7.3 use the folder. The extension 0.0.40 with the app 0.7.3 says the app is older; the extension 0.0.38 with the app 0.8.0 gets no answer.

**Unverified until the game:** that REDnode's answers are as its notes say (the statuses, a `reason` in words, the wait while the Editor request window is open); that `service.caller()` names the tool; how long the window waits before it counts as no answer.

## Tests

| Test | Where | Who |
|---|---|---|
| Unit tests of the channel | `npm test` | Automated |
| D5d Play in game, in VS Code, rewritten: each reason's message, Allow, Deny, Stop, a play taken over by another scene, the app ended mid-play | VS Code with the stand-in, no game | By script |
| Test E, steps E12 and E14: the first Play in Game from VS Code shows REDnode's Editor request window naming EDGEdirector twice (the tool and the mod); after Allow it plays; the next play asks nothing | The game | The owner |

## Left out

| Thing | Why |
|---|---|
| The game app telling VS Code of a change by itself (a push) | The channel only answers calls. Twice a second is enough for a status line |
| The game app's own window and its reading of the Desk | Unchanged: it works with VS Code closed |
| Play from a moment, Pause and Loop from VS Code | The window in the game has them; VS Code's button plays from the start, as agreed in D5. Easy to add on the channel later (`seek`, `pause`) |
| Assistants calling `play` as a tool | D8 (MCP) |

## Questions for the owner

Answered on 2026-12-07: all four as recommended.

| | Question | Recommended |
|---|---|---|
| W1 | Is the folder way for Play and Stop removed, or kept beside the channel as a fallback? | **Removed.** Nothing is released, one way is simpler to test, and the game app then asks for REDnode 0.70.0 (it asks for 0.67.2 today; your game has a later one) |
| W2 | Do the Library and project paths and the list of unsaved scenes stay as files? | **Yes**, for the reason above: no Allow window in the game that nobody asked for |
| W3 | When is it built? Camera tracks (D6c) are next in the agreed order and wait on Test J | **Now, ahead of D6c**, since D6c cannot start until Test J has run. It is work in VS Code against the stand-in; its part in the game joins Test E |
| W4 | May another mod call `play` and `stop` on the game app, or only the tool EDGEdirector? | **Both**, as today's service file allows: a quest mod starting a scene is what D7 will want. The caller is noted and shown |
