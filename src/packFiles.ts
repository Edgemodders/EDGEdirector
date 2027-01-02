// Packing scenes into a mod, the files (docs/pack.md): a folder laid out like the game folder, and
// its zip, beside the pack's own file:
//   <pack's folder>/packed/<id>-<version>/red4ext/plugins/REDnode/apps/<id>/...   the mod's package
//   <pack's folder>/packed/<id>-<version>/archive/pc/mod/<id>_clips.archive       its made clips
//   <pack's folder>/packed/<id>-<version>/archive/pc/mod/<id>_lines.archive(.xl)  its spoken lines
//   <pack's folder>/packed/<id>-<version>.zip
// Everything that reads the game (EDGEquest's writer, REDbridge's packer) is handed in: no VS Code
// here, and it is unit tested with stand-ins.
import * as fs from "node:fs";
import * as path from "node:path";
import { clipsDir, clipsState, madeIds, type MadeSource, type Packer } from "./clipFiles";
import type { MadeClips } from "./cues";
import type { SceneDoc } from "./doc";
import type { SpeakingScene } from "./lineScenes";
import { manifestOf, packFault, packNames, packScene, readmeOf, sceneKey, type Needs, type Pack, type PackedScene, type PackScene, type Start } from "./pack";
import { stageFor } from "./play";
import { setOf } from "./set";
import { soundPath } from "./soundFiles";
import { zip, type ZipFile } from "./zip";

/** EDGEquest's writer, as a pack asks it: the lines' scenes, their phase, and ArchiveXL's file for the phase. */
export type PackWriter = (request: { outDir: string; scenes: SpeakingScene[]; phase: { path: string; slots: { scene: string; fact: string }[] }; xl: string }) => Promise<{ files: string[]; errors: string[]; warnings: string[] }>;

export interface PackDeps {
  /** The built runtime: dist/pack-runtime in the extension. */
  runtimeDir: string;
  /** EDGEdirector's own version. */
  edgedirector: string;
  /** A scene's file on this PC, by the pack's entry (the Desk's id first), or undefined when it is gone. */
  resolve: (scene: PackScene) => string | undefined;
  /** A scene's document; throws in words when it does not read. */
  read: (file: string) => SceneDoc;
  /** A made animation by its id: the open project's before the Library's. */
  find: (id: string) => MadeSource | undefined;
  /** The text of the EDGEbuilder scene a scene plays on, or undefined when it is not found. */
  setText: (doc: SceneDoc, file: string) => string | undefined;
  /** EDGEquest's writer; absent when EDGEquest is not there, and the lines are then left out. */
  writer?: PackWriter;
  packer: Packer;
  /** Write over a zip of this version that is there already. */
  overwrite?: boolean;
}

export interface PackedReport {
  state: "packed" | "refused";
  /** Why nothing was packed. */
  errors: string[];
  zip?: string;
  folder?: string;
  /** Each scene, with what the game will not match and what was left out of the mod. */
  scenes: { name: string; key: string; start: Start; notes: string[]; left: string[] }[];
  /** What the writer of the lines said that may not play as hoped. */
  warnings: string[];
  files: number;
  bytes: number;
}

export const packedDir = (packFile: string) => path.join(path.dirname(packFile), "packed");
const RuntimeFiles = ["mod.mjs", "app.js", "index.html", "service.mjs", "LICENSE.txt"];
const plain = (set: string) => /\.anims$/i.test(set) && !/^[\\/]|\.\.|:/.test(set);

/** A made clip's game file on this PC: the one found now, or the scene's own kept copy. */
function sourceOf(sceneFile: string, id: string, find: PackDeps["find"]): MadeSource | undefined {
  const m = find(id);
  if (m?.anims && m.set && fs.existsSync(m.anims)) return m;
  const was = clipsState(sceneFile)?.clips[id];
  if (!was || !plain(was.set)) return undefined;
  const file = path.join(clipsDir(sceneFile), "archive", ...was.set.split(/[\\/]/));
  return fs.existsSync(file) ? { id, name: was.anim, set: was.set, anims: file, ...(was.loopClip ? { loopClip: was.loopClip } : {}) } : undefined;
}

/** Every file under a folder, as the zip names them. */
function walk(root: string, dir = root, out: ZipFile[] = []): ZipFile[] {
  for (const e of fs.readdirSync(dir, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
    const full = path.join(dir, e.name);
    if (e.isDirectory()) walk(root, full, out);
    else out.push({ name: path.relative(root, full).replace(/\\/g, "/"), data: fs.readFileSync(full) });
  }
  return out;
}

/**
 * Packs a mod: every scene under the mod's own names, its sounds, sets, made clips and lines, the
 * runtime, the manifest and the README, as a folder and a zip. Nothing is left half written: the
 * work is done beside, and put in place when it is whole. A refusal says why and changes nothing.
 */
export async function writePack(packFile: string, pack: Pack, deps: PackDeps): Promise<PackedReport> {
  const refuse = (...errors: string[]): PackedReport => ({ state: "refused", errors, scenes: [], warnings: [], files: 0, bytes: 0 });
  const fault = packFault(pack);
  if (fault) return refuse(fault);
  for (const f of RuntimeFiles) if (!fs.existsSync(path.join(deps.runtimeDir, f))) return refuse(`EDGEdirector's own files for a packed mod are missing (${f}): install EDGEdirector again`);
  const names = packNames(pack.id);
  const base = packedDir(packFile);
  const folder = path.join(base, `${pack.id}-${pack.version}`);
  const zipFile = `${folder}.zip`;
  if (fs.existsSync(zipFile) && !deps.overwrite) return refuse(`${path.basename(zipFile)} is there already: raise the mod's version, or pack over it`);
  // The work folder is this function's own: made, filled and renamed here, under the pack's `packed` folder.
  const work = path.join(base, `${pack.id}-${pack.version}.new`);
  fs.rmSync(work, { recursive: true, force: true });
  const app = path.join(work, ...names.app.split("/"));
  const archives = path.join(work, ...names.archives.split("/"));
  const drop = () => fs.rmSync(work, { recursive: true, force: true });
  try {
    fs.mkdirSync(path.join(app, "scenes"), { recursive: true });
    const report: PackedReport["scenes"] = [];
    const errors: string[] = [];
    const lineScenes: SpeakingScene[] = [];
    const slots: { scene: string; fact: string }[] = [];
    const clips = new Map<string, { source: MadeSource; to: string }>();
    const needs: Needs = { lines: false, clips: false, shots: false };
    const packed: { scene: PackedScene; hasLines: boolean }[] = [];
    const keys: string[] = [];
    for (const entry of pack.scenes) {
      const file = deps.resolve(entry);
      if (!file || !fs.existsSync(file)) {
        errors.push(`A scene of the pack is gone: ${entry.file}`);
        continue;
      }
      let doc: SceneDoc;
      try {
        doc = deps.read(file);
      } catch (e) {
        errors.push(`"${path.basename(file)}" cannot be read: ${(e as Error).message}`);
        continue;
      }
      const key = sceneKey(doc.name, keys);
      keys.push(key);
      const left: string[] = [];
      // The made clips whose game files are at hand; the others are left out by the cue sheet, and said.
      const sources = new Map<string, MadeSource>();
      for (const id of madeIds(doc)) {
        const m = sourceOf(file, id, deps.find);
        if (m) sources.set(id, m);
      }
      const made: MadeClips = Object.fromEntries([...sources].map(([id, m]) => [id, { set: m.set, anim: m.name, ...(m.loopClip ? { loopClip: m.loopClip } : {}) }]));
      const parts = packScene(doc, made, { id: pack.id, key, firstLine: lineScenes.length, start: entry.start });
      if (parts.startFault) {
        errors.push(`"${doc.name}": ${parts.startFault}`);
        continue;
      }
      if (!parts.sheet.cast.length && !parts.sheet.player && !parts.sheet.weather?.length && !parts.sheet.sounds?.length && !parts.sheet.shots?.length) {
        errors.push(`"${doc.name}" has nothing the game can play: no actor has a clip, and it has no weather, sound or shot`);
        continue;
      }
      for (const c of parts.clips) clips.set(c.id, { source: sources.get(c.id)!, to: c.to });
      // The set the scene plays on comes with the mod.
      let stage: PackedScene["stage"];
      if (setOf(doc)) {
        const text = deps.setText(doc, file);
        if (!text) {
          errors.push(`"${doc.name}" plays on the EDGEbuilder scene "${setOf(doc)!.name}", which is not found: open its project, or put it in the Library`);
          continue;
        }
        try {
          stage = stageFor(doc, text);
        } catch (e) {
          errors.push(`"${doc.name}": its EDGEbuilder scene cannot be read: ${(e as Error).message}`);
          continue;
        }
      }
      // The sound files, into the package.
      const sounds: Record<string, string> = {};
      for (const f of parts.sounds) {
        const from = soundPath(file, f);
        if (!from) {
          left.push(`The sound file "${f}" is not in the scene's folder: it is left out of the mod.`);
          continue;
        }
        const at = `sounds/${key}/${f.replace(/\\/g, "/")}`;
        const to = path.join(app, ...at.split("/"));
        fs.mkdirSync(path.dirname(to), { recursive: true });
        fs.copyFileSync(from, to);
        sounds[f] = at;
      }
      // The lines: written below for the whole mod; without EDGEquest's writer they are left out.
      const hasLines = parts.scenes.length > 0;
      if (hasLines && !deps.writer) {
        left.push(parts.scenes.length === 1 ? "The scene's spoken line is left out of the mod: writing it needs EDGEquest with its speaking scene writer." : `The scene's ${parts.scenes.length} spoken lines are left out of the mod: writing them needs EDGEquest with its speaking scene writer.`);
        delete parts.sheet.lines;
        for (const m of parts.sheet.cast) delete m.tag;
      } else if (hasLines) {
        lineScenes.push(...parts.scenes);
        slots.push(...parts.slots);
      }
      if (parts.sheet.shots?.length) needs.shots = true;
      if (parts.sheet.player) needs.body = parts.sheet.player.body;
      const notes = parts.notes.map((n) => n.text);
      const scene: PackedScene = { edgedirectorScene: 1, key, name: doc.name, start: entry.start, sheet: parts.sheet, ...(stage ? { stage } : {}), sounds, notes: [...new Set([...left, ...notes.filter((t) => /^Left out|left out of the game/i.test(t))])] };
      packed.push({ scene, hasLines: hasLines && !!deps.writer });
      report.push({ name: doc.name, key, start: entry.start, notes, left });
    }
    if (errors.length) {
      drop();
      return { ...refuse(...errors), scenes: report };
    }
    // The made clips, each at the mod's own path, in the mod's own archive.
    if (clips.size) {
      needs.clips = true;
      const dir = path.join(base, `${pack.id}-${pack.version}.clips`);
      fs.rmSync(dir, { recursive: true, force: true });
      try {
        for (const { source, to } of clips.values()) {
          const file = path.join(dir, ...to.split("\\"));
          fs.mkdirSync(path.dirname(file), { recursive: true });
          fs.copyFileSync(source.anims, file);
        }
        fs.mkdirSync(archives, { recursive: true });
        const made = await deps.packer(dir, archives, names.clipsArchive);
        if (!fs.existsSync(made.archive)) throw new Error("the packer answered with no archive");
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
    // The lines: one game scene each, one phase for the mod, and ArchiveXL's file for the phase.
    const warnings: string[] = [];
    if (lineScenes.length && deps.writer) {
      needs.lines = true;
      const dir = path.join(base, `${pack.id}-${pack.version}.lines`);
      fs.rmSync(dir, { recursive: true, force: true });
      try {
        fs.mkdirSync(dir, { recursive: true });
        fs.mkdirSync(archives, { recursive: true });
        const r = await deps.writer({ outDir: dir, scenes: lineScenes, phase: { path: names.phase, slots }, xl: path.join(archives, `${names.linesArchive}.archive.xl`) });
        if (r.errors.length || !r.files.length) {
          drop();
          return { ...refuse(...(r.errors.length ? r.errors.map((e) => `The lines were not written: ${e}`) : ["The lines were not written: EDGEquest's writer wrote no file and gave no reason"])), scenes: report };
        }
        warnings.push(...r.warnings);
        const made = await deps.packer(dir, archives, names.linesArchive);
        if (!fs.existsSync(made.archive)) throw new Error("the packer answered with no archive");
        if (!fs.existsSync(path.join(archives, `${names.linesArchive}.archive.xl`))) throw new Error("EDGEquest's writer wrote no .archive.xl for the lines' phase");
      } finally {
        fs.rmSync(dir, { recursive: true, force: true });
      }
    }
    // The scenes, the runtime, the manifest and the README.
    for (const { scene } of packed) fs.writeFileSync(path.join(app, "scenes", `${scene.key}.json`), JSON.stringify(scene) + "\n");
    for (const f of RuntimeFiles) fs.copyFileSync(path.join(deps.runtimeDir, f), path.join(app, f));
    fs.writeFileSync(path.join(app, "rednode-app.json"), JSON.stringify(manifestOf(pack, needs, deps.edgedirector), null, 2) + "\n");
    fs.writeFileSync(path.join(app, "README.txt"), readmeOf(pack, packed.map((p) => ({ name: p.scene.name, start: p.scene.start })), needs, deps.edgedirector));
    const files = walk(work);
    const data = zip(files);
    fs.writeFileSync(`${zipFile}.new`, data);
    fs.rmSync(folder, { recursive: true, force: true });
    fs.renameSync(work, folder);
    fs.rmSync(zipFile, { force: true });
    fs.renameSync(`${zipFile}.new`, zipFile);
    return { state: "packed", errors: [], zip: zipFile, folder, scenes: report, warnings, files: files.length, bytes: data.length };
  } catch (e) {
    drop();
    fs.rmSync(`${zipFile}.new`, { force: true });
    throw e;
  }
}
