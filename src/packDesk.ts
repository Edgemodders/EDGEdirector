// Packs on the Desk (docs/pack.md): each a file `<desk>\packs\<name>.edgemod`, with its packed mods
// in `<desk>\packs\packed\`. No VS Code in here.
import * as fs from "node:fs";
import * as path from "node:path";
import { deskDir, fileName } from "./desk";
import { formatPack, newPack, PackExtension, type PackScene } from "./pack";

export interface DeskPack {
  name: string;
  file: string;
  modified: number;
}

export const packsDir = (base = deskDir()) => path.join(base, "packs");

/** The Desk's packs, the last changed first. */
export function listPacks(base = deskDir()): DeskPack[] {
  const dir = packsDir(base);
  let names: string[];
  try {
    names = fs.readdirSync(dir);
  } catch {
    return [];
  }
  const packs: DeskPack[] = [];
  for (const entry of names) {
    if (!entry.toLowerCase().endsWith(PackExtension)) continue;
    const file = path.join(dir, entry);
    try {
      const stat = fs.statSync(file);
      if (stat.isFile()) packs.push({ name: entry.slice(0, -PackExtension.length), file, modified: stat.mtimeMs });
    } catch {
      // Gone meanwhile.
    }
  }
  return packs.sort((a, b) => b.modified - a.modified);
}

/** A new pack on the Desk, with the scenes given. Throws when the name is taken. */
export function newPackFile(name: string, scenes: PackScene[] = [], base = deskDir()): DeskPack {
  const clean = fileName(name);
  const dir = packsDir(base);
  const file = path.join(dir, clean + PackExtension);
  if (fs.existsSync(file)) throw new Error(`The Desk already has a mod named "${clean}"`);
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(file, formatPack({ ...newPack(name), scenes }));
  return { name: clean, file, modified: Date.now() };
}
