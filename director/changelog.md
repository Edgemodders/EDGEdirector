# EDGEdirector's game app: changelog

What changed in each release of EDGEdirector's app in the game. It has its own version, and its zip is on each EDGEdirector release beside the extension.

Kept as EDGEdirector's own changelog is: a line under **Unreleased** with each change a player would notice; before a release, raise `version` in `director/rednode-app.json` and rename **Unreleased** to `## <version> (<date>)`. The release's zip is not built while anything is left under Unreleased.

## Unreleased

**New**

- V as an actor: a scene's V track plays on your own V. V is held from V's first clip to the end of V's last (no walking, no weapon; you can look round) and is free before and after; Stop gives V back at once. V's clips are made for one of V's two bodies: with the other V in the game, V's track is left out and the window says so. In a scene with a place of its own V is moved to V's mark when the play starts. Needs REDnode 0.81.0 or later. Run in the game on 2027-01-01: it works, with one thing to know: the game takes about two seconds to give V back after Stop (REDnode #84). The cast, the cameras and the weather no longer wait for that, and with REDnode 0.107.5 or later Stop gives V back at once (not run in the game yet).

- Moving shots: a shot with keys moves while it is held. The camera that is on travels from key to key, turning and changing its lens on the way, and holds the last key; Pause holds it where it is. The app moves it itself, a step at a time; how smooth that is in the game has not been seen yet.

- Camera shots: a scene's camera track takes the game's view. At each shot's start the view cuts to it, or glides to it over the seconds the shot asks for; where no shot is, and at Stop, the view is V's own again. V can still walk and look around during a shot, and a shot that has V in its frame shows V without a head. A scene with only shots plays too. Not run in the game yet.

- Made animations play in the game: a clip you made in REDcode or EDGEanim plays on its actor like one of the game's own. The scene's own archive of made clips is swapped into the running game before the cast is spawned (REDnode 0.92.3 or later), so it works with VS Code closed. A made clip whose game file is not with the scene is left out, and the window says to save the scene in VS Code. A note about the made animations or the lines is no longer lost when the scene plays on a set.
- Spoken lines: an actor says the lines on their line lane, with lips, voice and subtitle, while their body goes on with its clips. Each line is a small game scene; the scene's own lines archive is swapped into the game when the scene is played, and each line is started at its time. It needs REDnode 0.92.3 or later and ArchiveXL, and the download now puts `edgedirector_lines.archive` and its `.archive.xl` into the game's `archive\pc\mod`: after installing, load a save once, since the game reads them then. The lines' scenes are written by EDGEdirector in VS Code when the scene is saved (with EDGEquest installed); a scene whose lines are not written plays without them and says so. Stop lets a line that has started end before the cast is removed. Do not save the game while a line is being said: a save made then may leave lines silent until the game is started again. An actor's line that comes a moment before their last one has let go of them waits for it, up to a second and a half, and is said that much late; it was left out before. With REDnode 0.105.3 or later, closing the app while a line is said lets the speaker finish it.

**Changed**

- V is taken about a second before V's first clip, since the game needs that long before V's clip moves: the clip now starts on its time (seen in the game), and V is held that much sooner: V's walking is blocked from the moment V is taken, with the game's own restriction, so a player who walks in that second is no longer pulled back when the clip starts (not run in the game yet).
- Loading a save ends the scene that was in the game, as Stop does: its people went with the old world, and the window and VS Code no longer say a scene is still there. Not run in the game yet.
- **Pause** is not shown for now: the game cannot yet hold a person in the middle of a clip and let them go on from there, so Pause left the actors moving. It comes back when that works.
- A press on a lane's clips in the strip goes to that moment, as a press on the seconds above it does.
- A scene that is playing (sent from VS Code with its set) no longer shows the line that it cannot play, and **Start Again** works for it.
- A set's paths are no longer listed as things the game does not have: a path is a line for the camera, not an object.
- The state file is written again a moment later when another program had it open.
- The window's **In the game** list now also has the notes of the play that is in the game, first and in yellow: what was left out or could not be done this time (the lines left out and why, a sound file that is missing, a weather that was not set). They were kept and not shown.
- A scene with spoken lines opens here: each actor's line lane shows in the strip under the actor, with the lines' words. The lines do not play in the game yet, and the scene's notes say so. An older app refuses such a scene as one it cannot read.

- **Play in Game** and **Stop in Game** in VS Code now come through REDnode's own call for tools, not a folder of files. The first time, REDnode's **Editor request** window asks whether the tool EDGEdirector may call this mod: **Allow** lets VS Code play scenes here until the game is restarted; **Deny** refuses it until then. The app needs REDnode 0.70.0 or later, and EDGEdirector 0.0.40 or later in VS Code (an older extension's Play in Game is not heard). Another mod may call `play`, `stop` and `state` too; the window then names it.

- The whole tool is named EDGEdirector now (it was EDGEdir): the VS Code extension and this app are its two parts. The app's name, id and folder in the game stay as they are. Its Desk and the folder it hears VS Code through are in `%LOCALAPPDATA%\EDGEdirector` (they were in `%LOCALAPPDATA%\EDGEdir`). Its release file is `EDGEdirector-app-<version>.zip`.
- The app's name is **EDGEdirector**, one word like the other EDGE tools (it was "EDGE Director"). Its id and its folder in the game are `edgedirector` (they were `edge-director`): remove an old `edge-director` folder from REDnode's apps, then switch EDGEdirector on and allow its permissions once more.

**New**

- The viewpoint: a scene that plays in front of V is put in the world so that V stands at the scene's viewpoint and looks its way. The viewpoint is set in VS Code (where V stands and looks, in the scene's own space), so an actor placed behind it starts behind V. A scene with no viewpoint plays as before, 3 m ahead of V. Not yet tested in the game.

- Sound: a scene's audio tracks are heard in the game. A sound file plays at its clip's start, from the point the clip starts in the file, with the clip's volume and fades, and follows the game's sound effects, dialogue or music volume. One of the game's own sounds is posted at its clip's start and stopped at its end. Every sound is heard flat, as if at V. Pause, Stop and a new moment stop the sounds; Resume and the new moment start them again from where the scene stands. Not yet tested in the game.

- A window in the game for EDGEdirector's scenes. It lists the scenes on the Desk; open one to see its tracks and clips on a strip, with what the game will not play as the preview shows.
- Play, Stop and Start Again in the game, with VS Code open or closed. Drag the playhead on the strip to start from any moment, or to send the cast there while the scene plays. Loop plays the scene again at its end.
- Cast: each actor in the game with the clip they play and how far they are from V. **Go There** puts V in front of an actor; choosing an actor marks them in the world with a pin.
- **Play in Game** in VS Code plays through the game app, and its window shows that play too.
- Adjust: click an actor's name on the strip, then **Move to V** puts their mark where V stands, facing as V faces; Left, Right, Forward and Back move it 10 cm, and Turn turns it 15 degrees. An actor in the game moves at once. Each change is saved to the scene's file, and the scene open in VS Code follows.
- **The Scene Is Here** keeps the scene at the spot it plays at, instead of in front of V wherever V is; **In Front of V** undoes it.
- A scene with unsaved changes in VS Code plays in the game and cannot be changed there, so neither tool overwrites the other.
- Pins: name a place and **Drop a Pin Here** puts a pin where V stands, in the scene's own pin file (REDnode's pin format, beside the scene). The scene's pins are drawn in the world while the scene is open. For each pin: **Go There**, the chosen actor **Here**, **Scene Here**, **Drop Again** and **Remove**.
- **Pause** holds the scene and everybody in it still; it reads **Resume** while paused.
- An actor holds the last pose of their last clip, instead of playing it again and again until Stop.
- The strip's lanes are taller, and a bar under the strip makes it taller or shorter; the lanes scroll inside it. The playhead stays in sight at the scene's end.
- Weather: a scene's weather clips change the weather in the game at their starts, and the weather goes back to what it was where a clip ends with no other after it, and at Stop. A scene with weather and nobody in it plays too. Needs REDnode 0.67.2 or later.
- An actor's mark and the scene's place can follow a pin: drop the pin again somewhere else and they move with it, in the game at once and in the scene's file.
