// Makes the game app's own lines archive (docs/lines.md, LN4): the 32 slots, each a scene with no
// actor and no line, the phase that plays a slot's scene on its fact, and the .archive.xl that adds
// the phase to the game. It is written by EDGEquest's writer, which needs the game's files and
// REDbridge, so it cannot be made in CI: run this on a PC with the game and commit what it writes.
//
//   npx esbuild tools/lines-base.ts --bundle --platform=node --outfile=dist/lines-base.cjs
//   node dist/lines-base.cjs ["<EDGEquest checkout>"]
//
// EDGEquest must be built (its extensions/edgequest/dist/core.js); the game and REDbridge are found
// as EDGEquest finds them (the VS Code settings). Output, in director/lines:
//   edgedirector_lines.archive       the packed slots and phase; a scene's own archive of the same
//                                    name replaces it whole when the scene is played (src/lineFiles.ts)
//   edgedirector_lines.archive.xl    ArchiveXL's file for the phase
//   base.json                        when it was made, with which EDGEquest and REDbridge
// Nothing from the game is in them: every object is made by EDGEquest's writer from the names in
// src/lineScenes.ts. Make it again when the number of slots, a slot's names or EDGEquest's phase changes.
import { execFileSync } from "node:child_process";
import * as fs from "node:fs";
import { createRequire } from "node:module";
import * as os from "node:os";
import * as path from "node:path";
import { LinesArchive } from "../src/lineFiles";
import { idleScenes, Slots, slotsPhase } from "../src/lineScenes";

const quest = path.resolve(process.argv[2] ?? path.join("..", "EDGEquest"));
const coreFile = path.join(quest, "extensions", "edgequest", "dist", "core.js");
if (!fs.existsSync(coreFile)) throw new Error(`EDGEquest's built core is not at ${coreFile}: build EDGEquest first, or give its checkout's folder`);
// eslint-disable-next-line @typescript-eslint/no-explicit-any
const core: any = createRequire(coreFile)(coreFile);

async function main(): Promise<void> {
  const settings = core.vscodeUserSettings();
  const game = await core.resolveGame(settings, {}, true);
  const choice = core.resolveBridge(settings);
  if (!game || !choice) throw new Error("The game or REDbridge was not found (EDGEquest looks in the VS Code settings)");
  const bridge = new core.BridgeClient({ exe: choice.exe, gamePath: game.path, dotnetRoot: choice.dotnetRoot });
  bridge.start();
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-lines-base-"));
  const out = path.resolve("director", "lines");
  try {
    let info = await bridge.info();
    if (!info.gameLoaded) info = await bridge.load(game.path);
    const xl = path.join(work, "packed", `${LinesArchive}.archive.xl`);
    fs.mkdirSync(path.dirname(xl), { recursive: true });
    const r = await core.writeSpeakingFiles(bridge, { outDir: path.join(work, "archive"), scenes: idleScenes([]), phase: slotsPhase(), xl });
    if (r.errors?.length || !r.files?.length) throw new Error(`EDGEquest's writer refused: ${(r.errors ?? []).join("; ") || "no file written"}`);
    const packed = await bridge.pack(path.join(work, "archive"), path.join(work, "packed"), LinesArchive);
    if (packed.files !== Slots + 1) throw new Error(`The archive holds ${packed.files} files; ${Slots} scenes and the phase were expected`);
    fs.rmSync(out, { recursive: true, force: true });
    fs.mkdirSync(out, { recursive: true });
    fs.copyFileSync(packed.archive, path.join(out, `${LinesArchive}.archive`));
    fs.copyFileSync(xl, path.join(out, `${LinesArchive}.archive.xl`));
    const commit = (() => {
      try {
        return execFileSync("git", ["-C", quest, "log", "-1", "--format=%h"], { encoding: "utf8" }).trim();
      } catch {
        return "unknown";
      }
    })();
    fs.writeFileSync(path.join(out, "base.json"), JSON.stringify({ slots: Slots, made: new Date().toISOString().slice(0, 10), edgequest: commit, redbridge: info.version, files: packed.files, bytes: packed.bytes }, null, 2) + "\n");
    console.log(`director/lines: ${LinesArchive}.archive (${packed.files} files, ${packed.bytes} bytes), its .xl (${fs.statSync(xl).size} bytes); EDGEquest ${commit}, REDbridge ${info.version}`);
    console.log(fs.readFileSync(xl, "utf8"));
  } finally {
    await bridge.stopAndWait?.();
    fs.rmSync(work, { recursive: true, force: true });
  }
}

main().then(
  () => process.exit(0),
  (e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exit(1);
  },
);
