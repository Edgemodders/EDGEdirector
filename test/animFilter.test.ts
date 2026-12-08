// The Animations view's filter (src/core/animFilter.ts): a pattern over each animation file's path
// and each animation's name, as REDcode's Game Assets filter takes one. Made-up names.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import { filterAnims, filterWhy } from "../src/core/animFilter";
import { folderOf } from "../src/core/animSets";

const game: Record<string, string[] | undefined> = {
  "base\\animations\\npc\\made_up\\walk_cycles.anims": ["walk_slow", "walk_fast", "run_loop"],
  "base\\animations\\npc\\made_up\\sit.anims": ["sit_down", "sit_loop", "stand_up"],
  "base\\animations\\quest\\made_up\\bar_talk.anims": ["lean_loop", "walkaway"],
  "ep1\\animations\\made_up\\unread.anims": undefined,
};
const sets = Object.keys(game);
const run = (pattern: string) => filterAnims(pattern, sets, (s) => game[s]?.map((name) => ({ name })));
const names = (pattern: string) => {
  const f = run(pattern)!;
  return f.sets.map((s) => [s.split("\\").pop(), f.clips.get(s) === null ? "all" : [...(f.clips.get(s) ?? [])].join(",")]);
};

test("a name or a prefix: files by their own name, animations by theirs", () => {
  // walk* is a segment that starts with walk: the file walk_cycles, and the animation walkaway.
  assert.deepEqual(names("walk*"), [
    ["walk_cycles.anims", "all"],
    ["bar_talk.anims", "walkaway"],
  ]);
  // A plain word is found anywhere in the path or the name.
  assert.deepEqual(names("loop"), [
    ["walk_cycles.anims", "run_loop"],
    ["sit.anims", "sit_loop"],
    ["bar_talk.anims", "lean_loop"],
  ]);
  // A name that ends so.
  assert.deepEqual(names("*_up"), [["sit.anims", "stand_up"]]);
  assert.equal(run("loop")!.anims, 3);
  assert.equal(run("walk*")!.anims, 4);
});

test("a path: a folder's files whole, words together, a file whose animations are not read", () => {
  assert.deepEqual(names("quest\\made_up"), [["bar_talk.anims", "all"]]);
  assert.deepEqual(names("npc/made_up sit_*"), [["sit.anims", "sit_down,sit_loop"]]);
  assert.deepEqual(names("ep1\\*.anims"), [["unread.anims", "all"]]);
  assert.deepEqual(names("nothing_like_it"), []);
  assert.equal(run("  "), undefined);
});

test("the kept files still make a tree, and a pattern needs two letters", () => {
  const f = run("loop")!;
  assert.deepEqual(folderOf(f.sets, "base\\animations").folders.map((x) => [x.name, x.sets]), [
    ["npc", 2],
    ["quest", 1],
  ]);
  assert.match(filterWhy("*a*") ?? "", /at least two letters/);
  assert.equal(filterWhy("wa*"), undefined);
  assert.equal(filterWhy(""), undefined);
});
