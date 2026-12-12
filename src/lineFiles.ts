// Lines (LN3): a scene's lines written as game scenes and packed, in `lines` beside the scene's
// file:
//   lines/archive/mod/edgedirector/lines/slot_01.scene ...   what EDGEquest's writer wrote
//   lines/packed/edgedirector_lines.archive                  the same, packed, for the game app to swap in
//   lines/lines.json                                         what was written, and of which lines
// The writer (EDGEquest's writeSpeakingFiles) and the packer (REDbridge's project.pack) are handed
// in, so this file has no VS Code in it and is unit tested with stand-ins. docs/lines.md.
import * as fs from "node:fs";
import * as path from "node:path";
import type { SceneDoc } from "./doc";
import { linesKey, speakingScenes, spokenLines, type SpeakingScene } from "./lineScenes";

/** The folder a scene's written lines are kept in, beside the scene's file. */
export const LinesFolder = "lines";
/** The packed archive's name, without its ending. */
export const LinesArchive = "edgedirector_lines";

/** What EDGEquest's writer answers (its docs/api.md). */
export interface WriterResult {
  files: string[];
  errors: string[];
  warnings: string[];
}
export type Writer = (request: { outDir: string; scenes: SpeakingScene[] }) => Promise<WriterResult>;
export type Packer = (dir: string, outDir: string, modName: string) => Promise<{ archive: string }>;

/** What `lines.json` keeps. */
export interface LinesState {
  edgedirectorLines: 1;
  /** What the written lines are known by (`linesKey`). */
  key: string;
  /** How many lines were written. */
  lines: number;
  /** The packed archive, named from the `lines` folder; absent when the scene has no line to write. */
  archive?: string;
  /** What the writer said of them that may not play as hoped. */
  warnings: string[];
  /** When, as an ISO time. */
  at: string;
}

export const linesDir = (sceneFile: string) => path.join(path.dirname(sceneFile), LinesFolder);

/** What was last written for a scene, or undefined when nothing was or the file does not read. */
export function linesState(sceneFile: string): LinesState | undefined {
  try {
    const s = JSON.parse(fs.readFileSync(path.join(linesDir(sceneFile), "lines.json"), "utf8")) as LinesState;
    return s && s.edgedirectorLines === 1 && typeof s.key === "string" ? s : undefined;
  } catch {
    return undefined;
  }
}

/** The packed archive of a scene's lines on this PC, when it is there. */
export function linesArchive(sceneFile: string): string | undefined {
  const s = linesState(sceneFile);
  const file = s?.archive ? path.join(linesDir(sceneFile), s.archive) : undefined;
  return file && fs.existsSync(file) ? file : undefined;
}

/** Whether a scene's lines on disk are the ones the document has now. */
export function linesCurrent(sceneFile: string, doc: SceneDoc): boolean {
  const { lines } = spokenLines(doc);
  const s = linesState(sceneFile);
  if (!lines.length) return !s || s.lines === 0;
  return !!s && s.key === linesKey(lines) && !!linesArchive(sceneFile);
}

export interface Written {
  /** `same`: what is on disk is current, nothing was done. `none`: the scene has no line to write. */
  state: "written" | "same" | "none" | "refused";
  lines: number;
  archive?: string;
  errors: string[];
  warnings: string[];
}

/**
 * Brings a scene's `lines` folder up to its document: each spoken line's scene written into its
 * slot and the folder packed. Nothing is changed when the writer refuses (its errors are given
 * back): what was there stays. With no line left, the scenes and the archive are removed.
 */
export async function writeLines(sceneFile: string, doc: SceneDoc, write: Writer, pack: Packer): Promise<Written> {
  const { lines } = spokenLines(doc);
  const dir = linesDir(sceneFile);
  const state = (s: Omit<LinesState, "edgedirectorLines" | "at">) => fs.writeFileSync(path.join(dir, "lines.json"), JSON.stringify({ edgedirectorLines: 1, ...s, at: new Date().toISOString() } satisfies LinesState, null, 2) + "\n");
  if (!lines.length) {
    if (!fs.existsSync(dir)) return { state: "none", lines: 0, errors: [], warnings: [] };
    fs.rmSync(path.join(dir, "archive"), { recursive: true, force: true });
    fs.rmSync(path.join(dir, "packed"), { recursive: true, force: true });
    state({ key: "", lines: 0, warnings: [] });
    return { state: "none", lines: 0, errors: [], warnings: [] };
  }
  if (linesCurrent(sceneFile, doc)) {
    const s = linesState(sceneFile)!;
    return { state: "same", lines: s.lines, archive: linesArchive(sceneFile), errors: [], warnings: s.warnings };
  }
  // Written beside the old ones first: a refusal leaves what was there.
  const fresh = path.join(dir, "archive.new");
  fs.rmSync(fresh, { recursive: true, force: true });
  fs.mkdirSync(fresh, { recursive: true });
  let result: WriterResult;
  try {
    result = await write({ outDir: fresh, scenes: speakingScenes(lines) });
  } catch (e) {
    fs.rmSync(fresh, { recursive: true, force: true });
    throw e;
  }
  if (result.errors.length || !result.files.length) {
    fs.rmSync(fresh, { recursive: true, force: true });
    return { state: "refused", lines: lines.length, errors: result.errors.length ? result.errors : ["The writer wrote no file and gave no reason"], warnings: result.warnings };
  }
  const archiveDir = path.join(dir, "archive");
  fs.rmSync(archiveDir, { recursive: true, force: true });
  fs.renameSync(fresh, archiveDir);
  const packed = path.join(dir, "packed");
  fs.rmSync(packed, { recursive: true, force: true });
  fs.mkdirSync(packed, { recursive: true });
  const made = await pack(archiveDir, packed, LinesArchive);
  const archive = path.relative(dir, made.archive).replace(/\\/g, "/");
  state({ key: linesKey(lines), lines: lines.length, archive, warnings: result.warnings });
  return { state: "written", lines: lines.length, archive: made.archive, errors: [], warnings: result.warnings };
}
