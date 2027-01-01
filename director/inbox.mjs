// The folder the game app and the extension share: %LOCALAPPDATA%\EDGEdirector\play. The game app
// writes state.json (what the play is doing, for the record) and alive.json (that it runs, every
// two seconds); the extension writes roots.json and editor.json. Play and Stop no longer come
// through here: EDGEdirector in VS Code calls the service (service.mjs) through REDnode's editor
// channel. The folder is in the player's own Windows profile, so only their own programs can write
// it, and no port is opened. No `rednode` import in here.
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

export const playDir = () => path.join(process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local"), "EDGEdirector", "play");

/** Writes a file whole: a reader never sees half of it. */
export function put(dir, name, value) {
  const tmp = path.join(dir, `${name}.${process.pid}.tmp`);
  const swap = () => fs.renameSync(tmp, path.join(dir, name));
  try {
    fs.writeFileSync(tmp, JSON.stringify(value));
    swap();
  } catch (e) {
    // A reader that has the file open for a moment refuses the swap on Windows (EPERM, EBUSY): once
    // more a little later, with what was written. Only a second failure is said.
    if (e.code !== "EPERM" && e.code !== "EBUSY" && e.code !== "EACCES") return void console.log(`EDGEdirector: could not write ${name}: ${e.message}`);
    setTimeout(() => {
      try {
        if (fs.existsSync(tmp)) swap();
      } catch (again) {
        console.log(`EDGEdirector: could not write ${name}: ${again.message}`);
        fs.rmSync(tmp, { force: true });
      }
    }, 150);
  }
}

/**
 * Says the game app is alive, with its version, now and every two seconds. A request.json left
 * by an older extension is removed, so nothing reads it as news. Answers a function that stops.
 */
export function heartbeat(version, dir = playDir()) {
  fs.mkdirSync(dir, { recursive: true });
  fs.rmSync(path.join(dir, "request.json"), { force: true });
  const beat = () => put(dir, "alive.json", { version, at: Date.now() });
  beat();
  const timer = setInterval(beat, 2000);
  return () => clearInterval(timer);
}
