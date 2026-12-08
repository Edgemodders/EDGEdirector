// What the Library and Project views list (src/shelf.ts): the Library's items of other kinds for
// "everything", and the sets that are in use. Made-up names in a scratch folder.
import { test } from "node:test";
import * as assert from "node:assert/strict";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { libraryAnims } from "../src/core/made";
import { findSets } from "../src/setFiles";
import { kindTitle, otherItems, setsInUse } from "../src/shelf";

test("everything in the Library: items of other kinds by kind and name, not the ones EDGEdirector lists itself", () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "edgedirector-shelf-"));
  try {
    const item = (folder: string, asset?: object) => {
      fs.mkdirSync(path.join(root, folder), { recursive: true });
      if (asset) fs.writeFileSync(path.join(root, folder, "asset.json"), JSON.stringify(asset));
    };
    item("props/Crate.mesh.asset", { name: "Old crate", kind: "mesh" });
    item("props/Barrel.mesh.asset");
    item("Rust.mat.asset", { name: "Rust", kind: "mat" });
    item("moves/Wave.anim.asset", { kind: "anim", id: "a1", name: "Wave", anim: { rig: "w.rig", seconds: 2, name: "wave" } });
    // Not looked into: an item's own folders, a bake, a dot folder.
    item("props/Crate.mesh.asset/source/Inner.mesh.asset");
    item("My Alley.bake/Hidden.mesh.asset");
    item(".trash/Gone.mesh.asset");
    fs.writeFileSync(path.join(root, "My Alley.scene.json"), JSON.stringify({ format: 2, name: "My Alley", objects: [] }));

    assert.deepEqual(otherItems(root).map((o) => [o.type, o.name]), [
      ["mat", "Rust"],
      ["mesh", "Barrel"],
      ["mesh", "Old crate"],
    ]);
    assert.equal(otherItems(root)[2].folder, path.join(root, "props", "Crate.mesh.asset"));
    assert.deepEqual(otherItems(undefined), []);
    assert.equal(kindTitle("mesh"), "Mesh");
    // The Library view's own two lists come from the same folder.
    assert.deepEqual(libraryAnims(root).map((a) => a.title), ["Wave"]);
    assert.deepEqual(findSets(root, undefined).map((s) => [s.where, s.path]), [["library", "My Alley.scene.json"]]);
  } finally {
    fs.rmSync(root, { recursive: true, force: true });
  }
});

test("the sets in use: only those a scene plays on, each with its scenes", () => {
  const sets = [
    { where: "library", path: "a/Alley.scene.json" },
    { where: "library", path: "Bar.scene.json" },
    { where: "project", path: "source/scenes/Alley.scene.json" },
  ];
  const scenes = [
    { name: "Talk", link: { where: "library", path: "A/alley.scene.json" } },
    { name: "Fight", link: { where: "library", path: "a/Alley.scene.json" } },
    { name: "Free", link: undefined },
    { name: "Lost", link: { where: "library", path: "Gone.scene.json" } },
  ];
  const used = setsInUse(sets, scenes, (s) => s.link);
  assert.deepEqual(used.map((u) => [u.set.path, u.scenes.map((s) => s.name)]), [["a/Alley.scene.json", ["Talk", "Fight"]]]);
});
