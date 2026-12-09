<p align="center">
  <img src="docs/assets/brand/banner.png" alt="EDGEdirector: the EDGE platform's animation director for VS Code. Design and stitch animations and acting sequences for Cyberpunk 2077's characters, then play them in the running game." width="100%">
</p>

<p align="center">
  <a href="https://edgemodders.github.io/EDGEdirector/"><img src="docs/assets/brand/badges/docs.svg" alt="docs: read the docs"></a>
  <img src="docs/assets/brand/badges/status.svg" alt="status: D6b Audio">
  <img src="docs/assets/brand/badges/game.svg" alt="game: Cyberpunk 2077">
  <img src="docs/assets/brand/badges/vscode.svg" alt="runs in: VS Code">
  <a href="LICENSE"><img src="docs/assets/brand/badges/license.svg" alt="license: MIT"></a>
</p>

A director's tool for Cyberpunk 2077, as a VS Code extension in the EDGE family: design and stitch animations and acting sequences for the game's characters (NPCs), and play them on characters in the running game.

**[User manual (wiki)](https://edgemodders.ai/wiki/edgedirector/)** &middot; **[Docs](https://edgemodders.github.io/EDGEdirector/)** &middot; [Changelog](CHANGELOG.md) &middot; [Tests](docs/testing.md)

> [!NOTE]
> **Status: D6b Audio, 2026-11-26. Nothing is released yet.** The design is agreed ([docs/design.md](docs/design.md)). Built, and passed in VS Code in hand tests run by script: the scene editor (a timeline of tracks and clips for `.edgedir` files), the Desk, the actor picker (the game's characters, and V), the Animations view (the game's animations, with search), real animations as clips on the lanes, the 3D preview (each actor's body playing the clip under the playhead), transitions, sequences, sets (a scene made on an EDGEbuilder scene), pins (named places in the world), a weather track, audio tracks (sound files with a waveform, and the game's own sounds by name), and **Play in Game**. By 2026-12-08 the owner's own tests of the editor have passed too (Tests A to D, and what was built since: the viewpoint, which says where V stands and looks when a scene starts, and copy and paste between scenes). Its app in the game (its own download on each release) opens, plays and adjusts a scene there: in the game it plays a scene through on time, with the playhead, Loop, the cast list and Stop working; Pause and Resume do not work right there yet, and adjust, pins, the weather and sound have not run in the game. The game was updated to 2.51 on 2026-12-08, so in-game tests wait for the frameworks to follow. The first release is what is built now, without the camera and packing a scene into a mod. What is open before it is in [docs/testing.md](docs/testing.md).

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
