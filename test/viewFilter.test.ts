// Search and Filter in the side bar views (src/core/viewFilter.ts): what a filter's pattern keeps,
// what a view's line says, and the filter narrowing a search's hits in the animation index.
// Made-up names; nothing from the game.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { AnimIndex } from "../src/core/animIndex";
import { filteredOut, filterLine, Folds, rowTest } from "../src/core/viewFilter";
import { hasWords, searchWords, wordForms } from "../src/core/words";

test("a row folded by hand under a filter stays folded after the filter is cleared", () => {
  let filter = "";
  const folds = new Folds(() => !!filter);
  folds.note("a", true);
  folds.note("b", true);
  filter = "walk";
  assert.equal(folds.get("a"), undefined, "the filter decides for a row nobody touched under it");
  folds.note("a", false);
  assert.equal(folds.get("a"), false, "folded stays folded under the filter");
  filter = "";
  assert.equal(folds.get("a"), false, "and after Clear");
  assert.equal(folds.get("b"), true, "a row not touched under the filter is as it was before");
  // The filter's words change with no Clear between: the fold holds.
  filter = "walk";
  folds.note("c", false);
  filter = "loop";
  assert.equal(folds.get("c"), false, "still folded under the changed filter");
  filter = "";
  assert.equal(folds.get("c"), false, "still folded after Clear");
  filter = "run";
  assert.equal(folds.get("c"), undefined, "a new filter after a Clear opens what it finds");
  filter = "";
  assert.equal(folds.get("c"), false, "and with no filter it is folded as it was left");
});

test("a filter keeps a row whose name or path has every typed word, in any order", () => {
  const keeps = rowTest("alley talk");
  assert.equal(keeps("Alley Talk"), true);
  assert.equal(keeps("Talk in the alley"), true);
  assert.equal(keeps("Alley"), false);
  // The words may be shared between the name and the path.
  assert.equal(keeps("Talk", "Scenes\\Alley\\talk.edgedir"), true);
  assert.equal(keeps("Talk", "Scenes\\Bar"), false);
  // Case does not matter, and / is the same as \.
  assert.equal(rowTest("SCENES/alley")("x", "scenes\\alley\\x.edgedir"), true);
  // An empty pattern keeps everything; a row with no text is kept by nothing else.
  assert.equal(rowTest("  ")("anything"), true);
  assert.equal(rowTest("a")(undefined, ""), false);
});

test("wildcards anchor as in REDcode's filter", () => {
  assert.equal(rowTest("walk*")("walk_fast"), true);
  assert.equal(rowTest("walk*")("slow_walk"), false);
  assert.equal(rowTest("*_loop")("idle_loop"), true);
  assert.equal(rowTest("*_loop")("idle_loop_02"), false);
  // Against a set's path and an animation's name together: the name starts after the last \.
  assert.equal(rowTest("walk*")("base\\anims\\a.anims", "walk_01"), true);
});

test("a view's line says what its filter keeps, and an emptied view says the filter did it", () => {
  assert.equal(filterLine("", 3, 9, ["scene", "scenes"]), "");
  assert.equal(filterLine(" alley ", 3, 1200, ["scene", "scenes"]), 'Filter "alley": 3 of 1,200 scenes');
  assert.equal(filterLine("alley", 0, 1, ["scene", "scenes"]), 'Filter "alley": 0 of 1 scene');
  assert.match(filteredOut("zzz", 9, ["scene", "scenes"]), /^The filter "zzz" keeps none of the 9 scenes here\. Clear the Filter shows them again\.$/);
  assert.equal(filteredOut("zzz", 1, ["set", "sets"]), 'The filter "zzz" does not keep the one set here. Clear the Filter shows it again.');
});

test("a search takes loose words: a word is tried in its plain stem too; a filter is not loose", () => {
  assert.deepEqual(wordForms("sitting"), ["sitting", "sit"]);
  assert.deepEqual(wordForms("walking"), ["walking", "walk"]);
  assert.deepEqual(wordForms("walks"), ["walks", "walk"]);
  assert.deepEqual(wordForms("dodged"), ["dodged", "dodg"]);
  // Short words, and words with no ending, stay as they are.
  assert.deepEqual(wordForms("sit"), ["sit"]);
  assert.deepEqual(wordForms("judy"), ["judy"]);
  assert.deepEqual(wordForms("boss"), ["boss"]);
  assert.equal(hasWords("judy__sit_down", searchWords("Judy sitting")), true);
  assert.equal(hasWords("judy__stand", searchWords("judy sitting")), false);
  // The filter matches exactly what was typed.
  assert.equal(rowTest("sitting")("judy__sit_down"), false);
});

test("a filter narrows a search's hits in the index, past the rows a limit would show", () => {
  // The index's own file, as it keeps one for a game: a set is [path, rig's index, clips], a clip [name, seconds, frames, fps, flags].
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-viewfilter-"));
  const clips = (names: string[]) => names.map((name) => [name, 1, 31, 30, 0]);
  fs.mkdirSync(path.join(dir, "anims"));
  fs.writeFileSync(
    path.join(dir, "anims", "1-1.clips.json"),
    JSON.stringify({
      format: 1,
      game: "1-1",
      total: 2,
      done: 2,
      failed: 0,
      rigs: ["w.rig", "m.rig"],
      sets: [
        ["base\\made_up\\judy.anims", 0, clips(["sit_down", "sit_idle", "walk_slow", "walk_fast"])],
        ["base\\made_up\\crowd.anims", 1, clips(["sit_bench", "run"])],
      ],
    }),
  );
  const index = new AnimIndex(dir);
  assert.equal(index.load("1-1"), true);
  const keeps = rowTest("*idle");
  // The search finds three; the filter keeps one of them, and never adds a row the search did not find.
  assert.equal(index.search({ text: "sit" }).total, 3);
  const narrowed = index.search({ text: "sit", limit: 1, keep: (set, name) => keeps(set, name) });
  assert.equal(narrowed.total, 1);
  assert.deepEqual(narrowed.items.map((i) => i.clip.name), ["sit_idle"]);
  // The view's search is loose: "sitting" finds what is named sit. The API's own search matches as typed.
  assert.equal(index.search({ text: "sitting", loose: true }).total, 3);
  assert.equal(index.search({ text: "sitting" }).total, 0);
  // A filter on the file's path keeps all that file's hits.
  const byFile = rowTest("crowd");
  assert.deepEqual(index.search({ text: "sit", keep: (set, name) => byFile(set, name) }).items.map((i) => i.clip.name), ["sit_bench"]);
});

test("every browsing view has Filter... and Clear the Filter, and the Animations view has Search... too", () => {
  const manifest = JSON.parse(fs.readFileSync("package.json", "utf8"));
  const commands = new Map<string, { title: string; icon?: string }>(manifest.contributes.commands.map((c: { command: string; title: string; icon?: string }) => [c.command, c]));
  const titleMenu: { command: string; when: string }[] = manifest.contributes.menus["view/title"];
  const inView = (view: string, command: string) => titleMenu.some((m) => m.command === command && m.when.includes(`view == edgedirector.${view}`));
  for (const [view, name] of [["desk", "Desk"], ["project", "Project"], ["library", "Library"], ["sets", "Sets"], ["animations", "Animations"]]) {
    const filter = view === "animations" ? "edgedirector.filterAnimations" : `edgedirector.filter${name}`;
    const clear = view === "animations" ? "edgedirector.clearAnimationsFilter" : `edgedirector.clear${name}Filter`;
    assert.equal(commands.get(filter)?.title, "Filter...", filter);
    assert.equal(commands.get(filter)?.icon, "$(filter)", filter);
    assert.equal(commands.get(clear)?.title, "Clear the Filter", clear);
    assert.ok(inView(view, filter), `${filter} is not in the ${name} view's title`);
    // While the filter is on the funnel is the filled one, in the same place, and only one of the two shows.
    const slots = titleMenu as { command: string; when: string; group: string }[];
    const plain = slots.find((m) => m.command === filter)!;
    const filled = slots.find((m) => m.command === `${filter}On`)!;
    assert.equal(commands.get(`${filter}On`)?.icon, "$(filter-filled)", `${filter}On`);
    assert.equal(commands.get(`${filter}On`)?.title, "Filter...");
    assert.equal(filled.group, plain.group);
    const key = /!(edgedirector\.\w+Filtered)$/.exec(plain.when)?.[1];
    assert.ok(key && filled.when.endsWith(`&& ${key}`), `${filter}: ${plain.when} | ${filled.when}`);
    assert.ok(manifest.contributes.menus.commandPalette.some((m: { command: string; when: string }) => m.command === `${filter}On` && m.when === "false"));
    assert.ok(inView(view, clear), `${clear} is not in the ${name} view's title`);
  }
  assert.equal(commands.get("edgedirector.searchAnimations")?.title, "Search...");
  assert.equal(commands.get("edgedirector.searchAnimations")?.icon, "$(search)");
  // While a search is on the magnifier is the marked one, in the same place, and only one of the two shows.
  const anim = titleMenu as { command: string; when: string; group: string }[];
  const search = anim.find((m) => m.command === "edgedirector.searchAnimations")!;
  const searchOn = anim.find((m) => m.command === "edgedirector.searchAnimationsOn")!;
  // The filled magnifier is EDGEweb's font (tools/icons/edge-search-filled.ttf there), since VS Code has none of its own.
  assert.equal(commands.get("edgedirector.searchAnimationsOn")?.icon, "$(edgedirector-search-filled)");
  const filledIcon = manifest.contributes.icons["edgedirector-search-filled"].default;
  assert.equal(filledIcon.fontCharacter, "\\E001");
  assert.ok(fs.existsSync(path.join(__dirname, "..", filledIcon.fontPath)), "the icon's font is in the extension");
  assert.equal(commands.get("edgedirector.searchAnimationsOn")?.title, "Search...");
  assert.equal(searchOn.group, search.group);
  assert.match(search.when, /!edgedirector\.animSearch$/);
  assert.match(searchOn.when, /&& edgedirector\.animSearch$/);
  assert.ok(manifest.contributes.menus.commandPalette.some((m: { command: string; when: string }) => m.command === "edgedirector.searchAnimationsOn" && m.when === "false"));
  assert.equal(commands.get("edgedirector.clearAnimationSearch")?.title, "Clear the Search");
  // One Clear button with one icon: every Clear wears the same icon, and in the Animations title the
  // search's Clear shows only while no filter is on, in the filter's Clear's own place.
  for (const [id, c] of commands) if (/^Clear the (Filter|Search)$/.test(c.title)) assert.equal(c.icon, "$(clear-all)", id);
  const slot = (command: string) => (manifest.contributes.menus["view/title"] as { command: string; when: string; group: string }[]).find((m) => m.command === command)!;
  assert.equal(slot("edgedirector.clearAnimationSearch").group, slot("edgedirector.clearAnimationsFilter").group);
  assert.match(slot("edgedirector.clearAnimationSearch").when, /animSearch && !edgedirector\.animFiltered/);
  // The source has no entry for EDGEkit's side bar header, and asks for no proposed API: VS Code reports the first as
  // an error and the Marketplace refuses the second. tools/package-extension.mjs writes the entry into EDGEkit's copy.
  assert.equal(manifest.contributes.menus["viewContainer/title"], undefined);
  assert.equal(manifest.enabledApiProposals, undefined);
  assert.ok(commands.has("edgedirector.openWiki"));
  // A package takes only the two bundles from dist/: a developer's dist/ holds files exported from the game.
  const ignore = fs.readFileSync(".vscodeignore", "utf8").split(/\r?\n/);
  assert.ok(ignore.includes("dist/**"), ".vscodeignore must leave all of dist/ out");
  assert.ok(ignore.includes(".claude/**"), ".vscodeignore must leave a session's own settings out");
  // The two bundles, and the six files of a packed mod's runtime (docs/pack.md): nothing else of dist/.
  const runtime = ["LICENSE.txt", "app.js", "index.html", "mod.mjs", "runtime.json", "service.mjs"].map((f) => `!dist/pack-runtime/${f}`);
  assert.deepEqual(ignore.filter((l) => l.startsWith("!dist/")).sort(), ["!dist/editor.js", "!dist/extension.js", ...runtime].sort());
  // No third verb: nothing is called Find.
  for (const c of commands.values()) assert.ok(!/\bfind\b/i.test(c.title), c.title);
});
