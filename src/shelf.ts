// What the Library and Project views list (docs/views.md): the made animations and the
// EDGEbuilder scenes EDGEdirector can use from the EDGE Library or the open REDcode project, and,
// for the Library's "everything", its items of other kinds by name. Read only. No VS Code here.
import * as fs from "node:fs";
import * as path from "node:path";
import type { MadeAnim } from "./core/made";
import type { SetFile } from "./setFiles";

/** A Library item of a kind EDGEdirector does not use: shown under "everything", to look at and reveal. */
export interface OtherItem {
  /** The kind in its folder's name: `mesh` for `Crate.mesh.asset`. */
  type: string;
  name: string;
  /** The item's folder. */
  folder: string;
}

export interface Shelf {
  anims: MadeAnim[];
  sets: SetFile[];
  others: OtherItem[];
}

/** The kinds EDGEdirector lists by itself: a made animation. (EDGEbuilder's scenes are files, not items.) */
const Mine = new Set(["anim"]);

/** The Library's items of other kinds, by kind then name. As the other walks: no dot folders, not inside an item, 8 folders deep. */
export function otherItems(root: string | undefined): OtherItem[] {
  if (!root) return [];
  const out: OtherItem[] = [];
  const walk = (dir: string, depth: number) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }
    for (const e of entries) {
      if (!e.isDirectory() || e.name.startsWith(".") || e.name === "node_modules") continue;
      const full = path.join(dir, e.name);
      const item = /^(.*)\.([a-z0-9_-]+)\.asset$/i.exec(e.name);
      if (item) {
        const type = item[2].toLowerCase();
        if (Mine.has(type)) continue;
        let name = item[1];
        try {
          const asset = JSON.parse(fs.readFileSync(path.join(full, "asset.json"), "utf8")) as { name?: unknown };
          if (typeof asset.name === "string" && asset.name.trim()) name = asset.name.trim();
        } catch {
          // The folder's name serves.
        }
        out.push({ type, name, folder: full });
      } else if (depth < 8 && !/\.bake$/i.test(e.name)) walk(full, depth + 1);
    }
  };
  walk(root, 0);
  return out.sort((a, b) => a.type.localeCompare(b.type) || a.name.localeCompare(b.name));
}

/** A kind as a heading: `mesh` reads "Mesh", `mlsetup` "Mlsetup". */
export const kindTitle = (type: string) => `${type.charAt(0).toUpperCase()}${type.slice(1)}`;

/** The sets that are in use: those a scene plays on, each with the scenes on it, in the sets' order. */
export function setsInUse<S extends { where: string; path: string }, T>(sets: S[], scenes: T[], linkOf: (scene: T) => { where: string; path: string } | undefined): { set: S; scenes: T[] }[] {
  const out: { set: S; scenes: T[] }[] = [];
  for (const set of sets) {
    const on = scenes.filter((s) => {
      const link = linkOf(s);
      return !!link && link.where === set.where && link.path.toLowerCase() === set.path.toLowerCase();
    });
    if (on.length) out.push({ set, scenes: on });
  }
  return out;
}
