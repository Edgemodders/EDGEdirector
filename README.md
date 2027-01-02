<p align="center">
  <img src="docs/assets/brand/banner.png" alt="EDGEdirector: the EDGE platform's animation director for VS Code. Design and stitch animations and acting sequences for Cyberpunk 2077's characters, then play them in the running game." width="100%">
</p>

<p align="center">
  <a href="https://edgemodders.github.io/EDGEdirector/"><img src="docs/assets/brand/badges/docs.svg" alt="docs: read the docs"></a>
  <img src="docs/assets/brand/badges/status.svg" alt="status: V as an actor">
  <img src="docs/assets/brand/badges/game.svg" alt="game: Cyberpunk 2077">
  <img src="docs/assets/brand/badges/vscode.svg" alt="runs in: VS Code">
  <a href="LICENSE"><img src="docs/assets/brand/badges/license.svg" alt="license: MIT"></a>
</p>

A director's tool for Cyberpunk 2077, as a VS Code extension in the EDGE family with its own app in the game: give the game's characters new animations made for a scene, in REDcode or EDGEanim, beside any of the game's own, stitch them into acting sequences with spoken lines, and play the scene on characters in the running game.

**[User manual (wiki)](https://edgemodders.ai/wiki/edgedirector/)** &middot; **[Docs](https://edgemodders.github.io/EDGEdirector/)** &middot; [Changelog](CHANGELOG.md) &middot; [Tests](docs/testing.md)

> [!NOTE]
> **Status: camera shots in the game and V as an actor, 2027-01-01 (0.0.100 with the game app 0.15.0). Nothing is released yet.** The design is agreed ([docs/design.md](docs/design.md)). Built, and passed in VS Code in hand tests run by script and by the owner: the scene editor (a timeline of tracks and clips for `.edgedir` files), the Desk, the actor picker (the game's characters, and V), the Animations view (the game's animations, with search and filter), animations as clips on the lanes, the 3D preview, transitions, sequences, sets (a scene made on an EDGEbuilder scene), pins, the viewpoint, a weather track, audio tracks, spoken lines on a line lane, and **Play in Game**. Its app in the game (its own download on each release) opens, plays and adjusts a scene there. In the game on 2.51, by script in the running game on 2026-12-28 to 30: playing a scene from the app and from VS Code, adjust, pins, the weather, sound, spoken lines with lips, and animations made in REDcode or EDGEanim all work as expected, measured where a script cannot see or hear. Known: the game app's Pause is not shown, since the game cannot hold an actor in the middle of a clip yet, spoken lines need EDGEquest's speaking scene writer (not released) and REDnode 0.105.3 or later, and whether a voice comes from where its speaker stands has not been judged by ear. A camera track (shots, cuts and glides, with **Through the Camera** in the preview) was built on 2026-12-30 and passed that day by script, in the editor and in the game (the game app 0.13.0). Shots that move (between keys, along a path of an EDGEbuilder scene, or as a camera keyed in REDcode) passed by script in the editor and in the game on 2026-12-31; in the game a move can show small hitches. V as an actor was built on 2027-01-01 (0.0.100 with the game app 0.15.0): your own V plays clips made for V's skeleton, held for their length and given back after; unit tested, not run in the editor or in the game yet. The first release carries what is built, the camera track and V as an actor with it (the owner's word of 2027-01-01), and packing scenes into a mod a player installs (the owner's word of 2027-01-02; built that day as 0.0.107, unit tested, not run in the editor or in the game yet). What is open before it is in [docs/testing.md](docs/testing.md).

## Repo layout

| Folder | What |
|---|---|
| `src/` | The extension: `extension.ts` (the views), `views.ts` (their ids) |
| `test/` | Unit tests, `npm test` |
| `docs/` | The docs site, published at https://edgemodders.github.io/EDGEdirector/ |
| `nexus/` | The Nexus Mods page's source and upload settings |
| `tools/` | `brand/` renders the banner, icon and badges; `release-notes.mjs` and `nexus-zip.mjs` serve the Release workflow; `release/readme-check.mjs` is shared with the other EDGE repos |

## Build

```powershell
npm install
npm run typecheck
npm run build
npm test
```

Press F5 in VS Code to run it. More in [Dev setup](docs/dev-setup.md).

| You need | Why |
|---|---|
| Windows 10 or 11, Cyberpunk 2077 on PC | The game whose characters EDGEdirector directs |
| VS Code 1.90 or later | EDGEdirector is a VS Code extension |

Not affiliated with CD Projekt RED.
