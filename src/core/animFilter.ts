// The Animations view's filter: REDcode's Filter for its Game Assets tree (src/core/treeFilter.ts,
// copied from REDcode unchanged), applied to the game's animations. A pattern is matched against
// each animation file's path, and against each animation as `<file's path>\<animation's name>`,
// so `walk*` finds files and animations whose name starts with walk, `*_loop` animations that end
// so, and `ep1\*.anims` the files of one folder tree. The tree stays a tree: it keeps only the
// folders, files and animations that match. No VS Code imports.
import { compileFilter } from "./treeFilter";

export interface AnimFilter {
  pattern: string;
  /** The files kept, sorted as they were given. */
  sets: string[];
  /** For each kept file, the animations kept in it by name; `null` when the file's own path matched, so all of them are. */
  clips: Map<string, Set<string> | null>;
  /** How many animations are kept, counting every animation of a file whose path matched. */
  anims: number;
}

/** Why a pattern cannot be used yet, in words; undefined when it can. Over 140,000 animations a filter needs something to look for. */
export function filterWhy(pattern: string): string | undefined {
  const f = compileFilter(pattern);
  return f && f.seed.length < 2 ? "Give the filter at least two letters besides * and ?, such as walk* or *_loop." : undefined;
}

/**
 * The files and animations a pattern keeps. `sets` are the game's animation files in their order;
 * `clipsOf` gives a file's animations, or nothing when they are not read. Undefined for an empty pattern.
 */
export function filterAnims(pattern: string, sets: string[], clipsOf: (set: string) => { name: string }[] | undefined): AnimFilter | undefined {
  const f = compileFilter(pattern);
  if (!f) return undefined;
  const kept: string[] = [];
  const clips = new Map<string, Set<string> | null>();
  let anims = 0;
  for (const set of sets) {
    const inside = clipsOf(set);
    if (f.test(set)) {
      kept.push(set);
      clips.set(set, null);
      anims += inside?.length ?? 0;
      continue;
    }
    if (!inside) continue;
    const names = inside.filter((c) => f.test(`${set}\\${c.name}`)).map((c) => c.name);
    if (!names.length) continue;
    kept.push(set);
    clips.set(set, new Set(names));
    anims += names.length;
  }
  return { pattern: f.pattern, sets: kept, clips, anims };
}
