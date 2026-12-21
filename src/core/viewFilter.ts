// Search and Filter in the side bar views (the Edgemodders rule of 2026-12-20, EDGEweb's CLAUDE.md):
// Search decides what is in a view; Filter narrows whatever the view is showing, the full list or a
// search's hits. The filter matches what was typed, in a row's path or name, with every typed word
// required, in any order; it never adds rows. This is the matching, with no VS Code in it: the
// pattern is REDcode's (src/core/treeFilter.ts), so `*` and `?` are wildcards here too.
import { compileFilter } from "./treeFilter";

/** Whether a row is kept: any of its texts (a name, a path) matches, or its texts as one path do. */
export type RowTest = (...texts: (string | undefined)[]) => boolean;

/** The test a pattern gives; one that keeps every row for an empty pattern. */
export function rowTest(pattern: string): RowTest {
  const f = compileFilter(pattern);
  if (!f) return () => true;
  return (...texts) => {
    const given = texts.filter((t): t is string => !!t);
    return given.some((t) => f.test(t)) || (given.length > 1 && f.test(given.join("\\")));
  };
}

/** What a view's rows are called: one of them, and several. */
export type Named = [one: string, many: string];

/** How a view says what its filter keeps, in the view's own line. Empty when no filter is set. */
export function filterLine(pattern: string, shown: number, all: number, what: Named): string {
  if (!pattern.trim()) return "";
  return `Filter "${pattern.trim()}": ${shown.toLocaleString()} of ${all.toLocaleString()} ${all === 1 ? what[0] : what[1]}`;
}

/** What a view shows in place of its rows when its filter kept none of them. */
export function filteredOut(pattern: string, all: number, what: Named): string {
  return all === 1
    ? `The filter "${pattern.trim()}" does not keep the one ${what[0]} here. Clear the Filter shows it again.`
    : `The filter "${pattern.trim()}" keeps none of the ${all.toLocaleString()} ${what[1]} here. Clear the Filter shows them again.`;
}
