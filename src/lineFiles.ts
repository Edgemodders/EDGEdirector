// Lines (LN3): a scene's lines written as game scenes and packed, in `lines` beside the scene's
// file:
//   lines/archive/mod/edgedirector/lines/slot_01.scene ...   what EDGEquest's writer wrote: all 32 slots
//                                                            (a line's scene, or one with no line) and the phase
//   lines/packed/edgedirector_lines.archive                  the same, packed, for the game app to swap in:
//                                                            it replaces the archive of that name in the game whole
//   lines/lines.json                                         what was written, and of which lines
// The writer (EDGEquest's writeSpeakingFiles) and the packer (REDbridge's project.pack) are handed
// in, so this file has no VS Code in it and is unit tested with stand-ins. docs/lines.md.
import * as fs from "node:fs";
import * as path from "node:path";
import type { SceneDoc } from "./doc";
import { idleScenes, linesKey, slotsPhase, speakingScenes, spokenLines, type SpeakingScene } from "./lineScenes";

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
/** A slot nobody uses: a scene with no actor and no line. */
export type IdleScene = ReturnType<typeof idleScenes>[number];
export type Writer = (request: { outDir: string; scenes: (SpeakingScene | IdleScene)[]; phase: ReturnType<typeof slotsPhase> }) => Promise<WriterResult>;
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

/** What a play is given of a scene's lines: the packed archive on this PC and what it is known by, or why there is none to use. */
export type PlayLines = { archive: string; key: string } | { why: string };

/**
 * A scene's lines for a play: its packed archive when it is the one the document asks for. A scene
 * with no line the game can speak gives undefined.
 */
export function linesFor(sceneFile: string, doc: SceneDoc): PlayLines | undefined {
  const { lines } = spokenLines(doc);
  if (!lines.length) return undefined;
  const archive = linesArchive(sceneFile);
  if (!archive) return { why: "The lines are left out: their game scenes are not written yet. Save the scene in VS Code, with EDGEquest installed." };
  if (!linesCurrent(sceneFile, doc)) return { why: "The lines are left out: the scene's lines changed since their game scenes were written. Save the scene in VS Code, with EDGEquest installed." };
  return { archive, key: linesState(sceneFile)!.key };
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
    // Every slot and the phase, each time: the archive replaces the one in the game whole, under the
    // same name, so no path is ever in two archives (REDnode's word on #4, 2026-12-12). The phase is
    // the same in every scene's archive and in the game app's own.
    result = await write({ outDir: fresh, scenes: [...speakingScenes(lines), ...idleScenes(lines.map((l) => l.slot))], phase: slotsPhase() });
  } catch (e) {
    fs.rmSync(fresh, { recursive: true, force: true });
    throw e;
  }
  // The writer warns of each scene with no line that it is a placeholder: meant here, so not passed on.
  result = { ...result, warnings: result.warnings.filter((w) => !/has no lines/i.test(w)) };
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
