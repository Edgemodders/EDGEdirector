// The Sets view (D5a, narrowed by docs/views.md): the sets in use. An EDGEbuilder scene becomes a
// set when a scene plays on it; each is listed with the Desk's scenes that play on it. EDGEbuilder
// scenes nobody plays on yet are found in the Library and Project views (src/shelfView.ts).
// docs/design.md, "Sets: the stage from EDGEbuilder".
import * as fs from "node:fs";
import * as vscode from "vscode";
import { listDesk, type DeskScene } from "./desk";
import { parseDoc } from "./doc";
import { setOf } from "./set";
import { findSets, type SetFile } from "./setFiles";
import { setsInUse } from "./shelf";
import { emptiedRow, OpenRows, ViewFilter } from "./viewFilter";

export type SetItem = { kind: "set"; set: SetFile; scenes?: DeskScene[] } | { kind: "scene"; scene: DeskScene } | { kind: "note"; text: string };

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

export class SetsView implements vscode.TreeDataProvider<SetItem> {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  /** The view's Filter: narrows the sets and their scenes by name, and a set by where it is kept too. */
  readonly filter = new ViewFilter("edgedirector.setsFiltered", "Sets", () => this.changed.fire());
  /** Which sets are open, kept through a filter. */
  readonly rows = new OpenRows<SetItem>(
    (item) => (item.kind === "set" ? `${item.set.where}|${item.set.path}` : undefined),
    () => this.filter.on,
  );

  constructor(private readonly roots: () => { library: string | undefined; project: { dir: string; name: string } | undefined }) {}

  refresh(): void {
    this.changed.fire();
  }

  /** Every EDGEbuilder scene there is now, in use or not: New Scene on a Set offers them all. */
  sets(): SetFile[] {
    const { library, project } = this.roots();
    return findSets(library, project?.dir);
  }

  /** The sets in use, each with the Desk's scenes on it. */
  private inUse(): { set: SetFile; scenes: DeskScene[] }[] {
    const scenes = listDesk().filter((s) => s.kind !== "sequence");
    const links = new Map<DeskScene, { where: string; path: string } | undefined>();
    for (const s of scenes) {
      try {
        links.set(s, setOf(parseDoc(fs.readFileSync(s.file, "utf8"))) ?? undefined);
      } catch {
        // A scene that cannot be read plays on nothing.
      }
    }
    return setsInUse(this.sets(), scenes, (s) => links.get(s));
  }

  getChildren(item?: SetItem): SetItem[] {
    if (item?.kind === "set") return (item.scenes ?? []).map((scene) => ({ kind: "scene", scene }));
    if (item) return [];
    const used = this.inUse();
    void vscode.commands.executeCommand("setContext", "edgedirector.sets", used.length ? "some" : "none");
    // A set that matches keeps all its scenes; one that does not keeps the scenes that match, if any.
    const kept = used
      .map(({ set, scenes }) => (this.filter.test(set.name, set.path) ? { set, scenes } : { set, scenes: scenes.filter((s) => this.filter.test(s.name, set.name, set.path)) }))
      .filter((u, i) => u.scenes.length > 0 || this.filter.test(used[i].set.name, used[i].set.path));
    const rows = (list: { scenes: DeskScene[] }[]) => list.reduce((n, u) => n + 1 + u.scenes.length, 0);
    this.filter.report(rows(kept), rows(used), ["set", "sets and scenes"]);
    const none = this.filter.emptied(rows(kept), rows(used), ["set", "sets and scenes"]);
    if (none) return [{ kind: "note", text: none }];
    return kept.map(({ set, scenes }) => ({ kind: "set", set, scenes }));
  }

  getTreeItem(item: SetItem): vscode.TreeItem {
    if (item.kind === "note") return emptiedRow(item.text);
    if (item.kind === "scene") {
      const t = new vscode.TreeItem(item.scene.name);
      t.iconPath = new vscode.ThemeIcon("device-camera-video");
      t.description = "scene";
      t.tooltip = item.scene.file;
      t.contextValue = "setScene";
      t.command = { command: "edgedirector.openScene", title: "Open", arguments: [vscode.Uri.file(item.scene.file)] };
      return t;
    }
    const s = item.set;
    const t = new vscode.TreeItem(s.name, this.filter.on ? vscode.TreeItemCollapsibleState.Expanded : this.rows.stateOf(item, true));
    t.iconPath = new vscode.ThemeIcon(s.error ? "warning" : "symbol-structure");
    const from = s.where === "library" ? "Library" : "Project";
    t.description = s.error ? `cannot be read · ${from}` : `${count(s.people, "person", "people")}${s.vehicles ? `, ${count(s.vehicles, "vehicle")}` : ""}, ${count(s.props, "prop")} · ${from}`;
    t.tooltip = s.error ? `${s.file}\n${s.error}` : `${s.file}\nAn EDGEbuilder scene, in ${s.where === "library" ? "the Library" : "the open project"}: the set of the scenes under it. New Scene on This Set (the +) makes another, with a track for each of its people. Each plays where this EDGEbuilder scene is in the world`;
    t.contextValue = s.error ? "setBroken" : "set";
    t.id = `${s.where}|${s.path}${this.filter.on ? "|filtered" : ""}`;
    return t;
  }
}
