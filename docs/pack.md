---
title: Packing a scene into a mod
---

# Packing a scene into a <span class="y">mod</span>

**Status: agreed by the owner on 2027-01-02 ("yes", typed in EDGEdirector's session to "Do you agree to the packing plan, PK1 to PK8 as recommended?"). PK1 to PK3 were built the same day, EDGEdirector 0.0.107: unit tested, and a sample mod played against a stand-in; not run in the editor or in the game ([What is built](#what-is-built)).** The owner said that day that packing a scene into a mod is needed for the first release, and that it should be planned and built. The eight questions, PK1 to PK8, are at [the end](#questions-for-the-owner). This is the pack half of the design's D7; its other halves (scenes in the Library and in a project, baked tracks) are [not in this plan](#what-is-not-in-this-plan).

Today a scene plays in the game only on the PC it was made on: EDGEdirector's app in the game reads the modder's own Desk. This plan makes a mod out of scenes: one file a player installs, which plays them with no VS Code, no Desk and no EDGEdirector on that PC.

## What it ends with

A modder has two scenes: one in front of V, one at a place in Watson with a set, a made clip, a sound file, two spoken lines and three camera shots. They press **Pack into a Mod**, give the mod a name, and say how each scene starts. EDGEdirector writes a zip. A player installs the zip with EDGEdeck or any mod manager, starts the game with REDnode, and switches the mod on. The first scene is in the mod's own small window, with Play and Stop. The second starts by itself when V walks up to its place.

## What it rests on

| Fact | Source |
|---|---|
| The game app's player (`director/play.mjs`) takes a cue sheet and the world's calls and plays everything a scene has: the cast, V, weather, sounds, lines, shots. It has no `rednode` import of its own | Built, and passed in the game (Tests E to O) |
| A cue sheet is made from a scene with no game and no files (`cuesOf` in `src/cues.ts`) | Built |
| An actor's workspot is written on the player's PC at the play, by REDnode (`world.writeWorkspot`), from the clips' names. A packed mod carries no workspot files | Passed in the game since 2026-11-16 |
| A scene's made clips are packed into an archive of their own by REDbridge; the game plays them when that archive is in the game | Test L, passed 2026-12-29 |
| A scene's spoken lines are small game scenes in an archive, started by facts a quest phase waits on; the phase is merged when a save loads, through ArchiveXL | Test K, passed 2027-01-02 |
| REDnode plays a sound file from a package's own folder | `director/sounds.ts`, REDnode's audio |
| `world.load` takes an EDGEbuilder scene as an object, so a set can come with the mod as a file | REDnode; the game app sends a set this way today |
| A zip laid out like the game folder installs with EDGEdeck, Vortex or by hand: a REDnode package under `red4ext/plugins/REDnode/apps/<id>/`, archives under `archive/pc/mod/` | The game app's own zip, in the game since 2026-12-08 |
| A REDnode package can have a window, a Node mod and a service in one | The game app |

**Unverified:** that two mods' archives of lines load side by side with ArchiveXL, each with its own phase (the plan gives each mod its own paths and facts so that they can; it has not been seen); that a made clip copied to a new path in the game plays from it (a `.anims` file is thought to carry no path of its own); how long the first play takes on a PC that has never written the workspots (about 2 s for two actors on the owner's PC).

## What a packed mod is

One zip, laid out like the game folder:

| In the zip | What |
|---|---|
| `red4ext/plugins/REDnode/apps/<mod id>/rednode-app.json` | The mod's manifest: its name, version, author, what it needs (REDnode, Codeware; ArchiveXL when it has lines) |
| `.../mod.mjs`, `index.html`, `app.js`, `service.mjs` | The runtime: EDGEdirector's own player, built once and shipped inside the extension, copied in unchanged. The modder's PC needs no build tools |
| `.../scenes/<scene>.cues.json` | Each scene's cue sheet, with how it starts |
| `.../scenes/<scene>.set.json` | The EDGEbuilder scene a scene plays on, when it has one |
| `.../sounds/...` | The sound files the scenes use |
| `.../LICENSE.txt`, `README.txt` | The runtime's licence, and a short text for the player: what the mod needs and how its scenes start |
| `archive/pc/mod/<mod id>_clips.archive` | The made clips the scenes use, when they use any |
| `archive/pc/mod/<mod id>_lines.archive` and its `.archive.xl` | The spoken lines' game scenes and their phase, when the scenes speak |

The game's own animations, characters, sounds and lines are named, never copied: the mod carries only what the modder made.

### The runtime

A second small REDnode package is built beside the game app, from the same code: `play.mjs`, the cameras, the sounds. It reads the scenes in its own folder, not a Desk. It is built with the extension and shipped inside it (about 100 KB), and Pack copies it into each mod. So a packed mod is whole: the player needs REDnode (with REDbridge and Codeware, see [What is built](#what-is-built)), and not EDGEdirector's game app.

A packed mod keeps the runtime it was packed with. A mod packed again with a newer EDGEdirector gets the newer one.

### Names that cannot meet

Two packed mods, and the modder's own game app, must be able to sit in one game. Today every scene uses the same names (`edgedirector_clips.archive`, `edgedirector_lines.archive`, the facts `edgedirector_line_01` to `32`). In a packed mod every such name starts with the mod's id:

| Thing | Today, on the modder's PC | In a packed mod |
|---|---|---|
| The clips' archive | `edgedirector_clips.archive` | `<mod id>_clips.archive` |
| A made clip's path in the game | The REDcode project's own (`<project>\anims\...`) | `mod\<mod id>\clips\<clip>.anims` |
| The lines' archive and phase | `edgedirector_lines.archive`, `mod\edgedirector\lines\...` | `<mod id>_lines.archive`, `mod\<mod id>\lines\...` |
| A line's fact | `edgedirector_line_07` | `<mod id>_line_007` |
| An actor's tag | `edgedirector_t1` | `<mod id>_<scene>_t1` |

In a packed mod each spoken line has a game scene of its own, as many as the mod has lines: the 32 slots exist only so that a line can change without a save being loaded, which a packed mod never needs.

## How a scene starts

A scene in a packed mod has one of these, chosen at the pack:

| Start | What the player sees | For |
|---|---|---|
| **From the mod's window** | The mod's window lists its scenes; **Play** starts one where V stands (or at its place), **Stop** ends it | A scene in front of V; trying a mod out |
| **When V is near** | The scene starts by itself when V comes within a distance of its place (8 m unless changed), once a visit: it can start again after V has gone twice that far away | A scene with a place, on a set, or at a pin |
| **When another mod asks** | The mod's service has `play(scene)` and `stop()`, as the game app's has | A quest made in EDGEquest, a REDnode mod of the modder's own |

The window always lists every scene, whatever its start, so a player can play one again. A scene in front of V cannot start "when V is near": it has no place.

While a scene of the mod plays, no other scene of the same mod starts. Two mods that both want V at once are not guarded against each other in this plan.

## Pack in the editor

| Part | What |
|---|---|
| **Pack into a Mod...** | A command, and a button on a scene's row on the Desk. It opens the pack's page |
| The pack | A small file on the Desk, `<name>.edgemod`: the mod's name, id, version and author, which scenes are in it, and each scene's start. It is kept, so packing again is one press |
| The pack's page | The mod's facts, the list of scenes with a start for each, **Add a Scene...**, and **Pack**. Under each scene, what the game will not match (the scene's own **In the game** notes) and what is left out |
| What Pack checks | Each scene is saved; its made clips' game files and its lines' scenes are at hand (as for Play in Game); its sound files and its set are found. Anything missing is named, and the modder chooses to pack without it or to stop |
| What Pack writes | `<name>-<version>.zip` in a folder `packed` beside the pack's file, and the same files unzipped beside it, for looking at |
| Afterwards | **Reveal the Zip**, and **Add to My EDGEdeck Library** where EDGEdeck is installed (its own command; nothing is deployed) |

The mod's version is the modder's to set; Pack refuses a zip of a version that is there already, unless told to write over it.

## What a packed scene does not have

| Thing | In a packed mod |
|---|---|
| Adjust, pins dropped in the game, the scene's strip | Not there: the mod's window is a list with Play and Stop. A pin's place is packed as numbers |
| A scene in front of V, with a viewpoint | Played from the window, it is placed where V stands, as today |
| Spoken lines | English voices only, as today. The player needs ArchiveXL, and must load a save once after installing. Pack needs EDGEquest on the modder's PC |
| V as an actor | Plays when the player's V has the body the clips were made for; with the other V, V's track is left out and the window says so. The README says which body |
| Moving shots | As today: small hitches can show until REDnode has its camera call (REDnode #82) |
| Pause | Not there (REDnode #68) |

## The parts

| Part | What | Needs the game |
|---|---|---|
| **PK1 The names** | The names a scene's files go by become a parameter (the mod's id): the clips' archive and paths, the lines' archive, paths, facts and tags. The modder's own play keeps today's names | No |
| **PK2 The runtime** | The second package: the player with a folder of scenes, the window, the near start, the service. Built into `dist/pack-runtime`, shipped in the extension. A stand-in runs a packed folder against a printed world, for rounds by script | No |
| **PK3 The pack** | `<name>.edgemod`, its page, the checks, the files, the zip (written by the extension itself) | No, but the game's files for lines and made clips |
| **PK4 The rounds by script** | In the editor: pack a scene of every kind, read the zip, run the packed folder against the stand-in | No |
| **PK5 The owner's test** | Test P, in the game: the zip installed through EDGEdeck with the game app switched off and VS Code closed; each start; lines and a made clip from the mod's own archives; two packed mods side by side; the mod removed again | Yes |

PK1 to PK4 can be built and run by script with the game closed.

## What is not in this plan

| Thing | Why | When |
|---|---|---|
| A scene in the Library or in a REDcode project (Move to Project, Add to Library, the views listing scenes) | It is sharing a scene between modders, not giving it to players | After the first release |
| Baked tracks (each actor's track as one long animation) | It needs the import of animation frames and a measured reason | Later |
| Packing into a REDcode project, beside the modder's other files | One zip is whole by itself; a modder can merge by hand | When asked for |
| A start at a quest fact, a time of day, or a trigger area | The service covers a quest today | With EDGEquest |
| Other voice languages | Lines are English only everywhere | Its own plan |
| A window in the player's own words, a picture, a Nexus page text | The README covers the first release | Later |
| Two mods asking for V at once | Rare, and it needs a shared rule in REDnode | When seen |

## What is built

EDGEdirector 0.0.107 (2027-01-02). The game app is unchanged (0.15.5): a packed mod has its own runtime. Tests: [Packing a scene into a mod](testing.html#packing-a-scene-into-a-mod) (18 steps for a script, one a Look) and the owner's [Test P](testing.html#test-p-a-packed-mod-in-the-game) (14 steps, in the game).

| Part | What | Where |
|---|---|---|
| PK1 The names | `packNames(id)`: the archives, a made clip's path, each line's scene and fact, the phase, a speaker's tag, all starting with the mod's id. `packScene` gives a scene's cue sheet under those names. A scene's lines have no limit of 32 in a mod (`spokenLines(doc, max)`, `cuesOf(doc, made, lines)`). The modder's own play keeps its names | `src/pack.ts`, `src/lineScenes.ts`, `src/cues.ts` |
| PK2 The runtime | `pack/`: `runtime.ts` (the mod's scenes, Play and Stop, the near start, a loaded save; no `rednode` in it), `mod.ts`, the window (`index.html`, `page.ts`), `service.mjs` (`hello`, `scenes`, `play`, `stop`, `state`). It uses the game app's own player (`director/play.mjs`) unchanged. Built into `dist/pack-runtime` (about 30 KB) and shipped in the extension. `node dist/pack-standin.mjs <a packed mod's folder>` runs a packed mod against a printed world and takes `play`, `stop`, `v x y z`, `load`, `state` on its input | `pack/`, `esbuild.mjs`, `.vscodeignore` |
| PK3 The pack | `<name>.edgemod` (`edgemod: 1`: name, id, version, author, scenes with a start each), kept in `packs` on the Desk, listed under **Mods**. Its page is a custom editor: the mod's facts, the scenes with their starts, **Add a Scene...**, **Pack**, **Pack Over It**, **Reveal the Zip**, **Add to My EDGEdeck Library...**, and what the pack said of each scene. `writePack` writes the folder and the zip (its own zip writer), beside the pack's file in `packed` | `src/pack.ts`, `src/packFiles.ts`, `src/zip.ts`, `src/packDesk.ts`, `src/packEditor.ts`, `src/deskView.ts`, `src/extension.ts` |

Different from the plan, found while building:

| Thing | What it is |
|---|---|
| **The player needs REDbridge too** | An actor's workspot is written on the player's PC by REDnode, through REDbridge, and swapped in: so a packed mod asks for REDnode, REDbridge and Codeware (and ArchiveXL with lines), and for REDnode's `bridge` and `archives` permissions. The README and the manifest say so. Writing the workspots at pack time, so that a player needs neither, is a later step: it needs REDnode's workspot writer on the modder's side |
| Add to My EDGEdeck Library | EDGEdeck has no call that takes a zip yet, so the button puts the zip's path on the clipboard and opens EDGEdeck's own **Add a Mod**. Asked of EDGEdeck: a call that takes a file |
| The near start's end | A scene the near start began is removed once it has ended and V has gone beyond twice the distance; from the window it stays until Stop, as in the game app |
| A scene with nothing to play | Refused at Pack, with the reason, as a scene in front of V with the near start is |
| A made clip with no game file, a missing sound file, lines without EDGEquest | Left out of the mod, and said on the page under the scene; the pack is still made |

**Unverified until the editor's round:** EDGEquest's real writer with the mod's own paths, a phase of any length and its `.archive.xl`; REDbridge's real packer on the mod's folders; the page and the commands in the editor. **Unverified until Test P:** everything in the game: REDnode loading the package, the first play's time, two mods' lines side by side, a made clip playing from the mod's own path.

## Requests this plan leads to

None that block it. To ask when it is agreed: EDGEquest, whether its writer takes each line's scene path, fact and phase path as given (EDGEdirector gives the slots' today) and writes a phase of more than 32 scenes; EDGEdeck, the command another tool calls to add a zip to the library.

## Questions for the owner

| | Question | Recommended |
|---|---|---|
| PK1 | A packed mod is one zip that carries its own copy of the player, so a player needs REDnode and not EDGEdirector's game app? | Yes. One thing to install, and a mod keeps working whatever becomes of the game app. The cost is about 100 KB a mod |
| PK2 | A mod can hold several scenes, listed in a pack file kept on the Desk? | Yes. A story is rarely one scene, and the pack file makes packing again one press |
| PK3 | The three starts: from the mod's window, when V is near, when another mod asks? | Yes. They cover a showpiece, a scene at a place and a quest, with nothing new asked of REDnode |
| PK4 | Every name in a packed mod starts with the mod's id, and each line gets its own game scene with no limit of 32? | Yes. It is what lets two mods sit side by side |
| PK5 | Pack writes the zip beside the pack file, and offers to add it to your EDGEdeck library; it deploys nothing? | Yes |
| PK6 | Scenes in the Library and in a REDcode project stay out of the first release? | Yes. They are about sharing between modders; say if a player-facing release needs them |
| PK7 | The player's window is a plain list with Play and Stop, in REDnode's look, and the README is written by EDGEdirector? | Yes, for the first release |
| PK8 | The order: PK1 to PK4 now, by script; then Test P in your game; then the release? | Yes |
