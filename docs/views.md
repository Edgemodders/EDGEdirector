---
title: Library and Project views
---

# The <span class="y">Library</span> and <span class="y">Project</span> views

**Status: agreed with the owner in chat on 2026-12-07** (the owner's points from Test B, and the names). What is built of it is at [What is built](#what-is-built).

## Why

In Test B the owner met three places that list things from the EDGE Library and the open project:

| Where | What it listed | The owner's point |
|---|---|---|
| The Animations view | A **Library** row and a **Project** row of made animations, above **Game** | The row hides when a filter is on. There is a Library view for this |
| The Sets view | EDGEbuilder's scenes, under **Library** and **Project** rows | The same: a modder who needs something another tool made should go to the Library |
| The Library view | Nothing: a placeholder until scenes can be kept in the Library | It should show what the Library has for this tool |

The owner's rule: **in each EDGE tool, one Library view shows what the shared Library has, with a filter for what that tool uses.** A **Project** view does the same for the open REDcode project. EDGEdirector tries the Project view first, before it becomes a platform convention.

## The names

| Word | Means | Where |
|---|---|---|
| **Scene** | The directed half: a timeline of who does what, and when. An `.edgedir` file | EDGEdirector, as before |
| **Set** | An EDGEbuilder scene once an EDGEdirector scene plays on it, as a film's set is the place a scene is shot on | EDGEdirector, as before |
| **EDGEbuilder scene** | The same file before any scene plays on it, and always inside EDGEbuilder | The Library and Project views name it so; EDGEbuilder is unchanged |

Considered and dropped the same day: "set" for both halves; "stage" for EDGEbuilder's half; "set" for the pair of the two. Nothing is renamed on disk: the Library kinds stay `scene` (EDGEbuilder's) and `act` (EDGEdirector's).

## The views

In this order in the side bar: Desk, Project, Library, Sets, Animations.

| View | Shows | On a row |
|---|---|---|
| **Desk** | As before: the scenes and sequences being worked on | As before |
| **Project** (new) | What the open REDcode project has for EDGEdirector: its made animations (the records under `source/raw`) and its EDGEbuilder scenes (`source/scenes`). With no project open it says so | A made animation: **Add to Track** (the **+**), Copy Name, Copy Path. An EDGEbuilder scene: **New Scene on This Set**, Reveal |
| **Library** (filled) | What the EDGE Library has for EDGEdirector: made animations (`*.anim.asset`) and EDGEbuilder scenes (`*.scene.json`). A button in its title switches to **everything**: the Library's other items too, by kind, to look at and reveal only | The same |
| **Sets** (narrower) | Only the sets in use: each EDGEbuilder scene that a Desk scene plays on, with those scenes under it | The set: **New Scene on This Set**, Reveal. A scene: opens it |
| **Animations** | The game's animations only. The **Library** and **Project** rows are gone | As before |

Kept on purpose:

| Thing | Why |
|---|---|
| A search, and **Only What Fits the Selected Actor**, in the Animations view still list made animations, each marked Library or Project | One search finds every animation that can go on the track, wherever it is kept |
| **Add to Track** is the same command on every animation row, in all three views | It works the same everywhere |
| **New Scene on a Set** from the command palette still offers every EDGEbuilder scene | The Sets view no longer lists unused ones, the command still must |

## Left for later

| Thing | When |
|---|---|
| EDGEdirector's own scenes and sequences kept in the Library or a project (kinds `act` and `sequence`), listed in these views | D7 |
| Sound files and other kinds EDGEdirector could take from the Library | With the phase that uses them |
| "Everything" for the Project view | Not asked for: the project's own tree is REDcode's |
| The Project view as a convention for the other EDGE tools | Decided by the owner on 2026-12-07, as relayed by the EDGEweb session (not said in EDGEdirector's own session): it becomes the convention, and EDGEweb asked the other tools' sessions to build theirs. EDGEweb's words for it: a tree view named "Project", id `<tool>.project`, after Desk and before Library; only what the open REDcode project has for the tool; with no project open it says so, and it follows the project; a Refresh button; rows carry the tool's own commands, with Reveal in File Explorer |

## What is built

All of it, on 2026-12-07, as EDGEdirector 0.0.41. **Not run in VS Code:** tree views cannot be looked at in the page harness, so only the unit tests (2, `test/shelf.test.ts`) and the type check have run. The steps are in [Tests](testing.html#the-library-and-project-views).

| Part | Where | What |
|---|---|---|
| What a view lists | `src/shelf.ts` (no VS Code) | `otherItems(root)`: the Library's `<name>.<kind>.asset` folders of kinds EDGEdirector does not list itself, by kind and name, for "everything". `setsInUse`: the sets a scene plays on, each with its scenes |
| The two views | `src/shelfView.ts` | `ShelfView("library" or "project")`. Rows: **Animations** (the made animations, from `game.made()`), **EDGEbuilder scenes** (`findSets`), and for the Library's everything a row for each other kind. A made animation's row is `madeRow`, the same in every view. Contexts `edgedirector.library` and `edgedirector.project` (`none`, `empty`, `some`) choose the welcome text; `edgedirector.libraryAll` the filter button |
| The Sets view | `src/setsView.ts` | Only the sets in use, flat, each open with its scenes, with "Library" or "Project" in its row. `sets()` still gives every EDGEbuilder scene, for **New Scene on a Set** in the palette |
| The Animations view | `src/animationsView.ts` | The `madeGroup` rows are gone. A search or the fits filter still lists made animations, with where each is kept |
| The manifest | `package.json` | The view `edgedirector.project`; the order Desk, Project, Library, Sets, Animations; commands `edgedirector.refreshLibrary`, `refreshProject`, `libraryEverything`, `libraryMine`; the row menus of **Add to Track**, **New Scene on This Set**, the copies and Reveal widened to the three views |

Added the same day, still 0.0.41: the Project view, the Sets view and the made animations follow the open REDcode project (`followProject` in `src/game.ts`: REDcode's `onDidChangeProject`, looked for again when extensions change, and until it is found the project is asked for every 4 s; `onDidChangeMade` redraws the views that walk the Library and the project, so the game's own reading does not).

**Unverified until it runs in VS Code:** that the Project view does follow a project opened or closed in REDcode; the filter button's two icons; the row menus in the new views.
