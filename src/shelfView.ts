// The Library view and the Project view (docs/views.md): what the EDGE Library, or the open
// REDcode project, has for EDGEdirector. Made animations, with Add to Track; EDGEbuilder's scenes,
// with New Scene on This Set. The Library view can also show everything else the Library holds,
// to look at. The rows are the Animations view's and the Sets view's own (`made`, `set`), so the
// same commands take them.
import * as vscode from "vscode";
import { rigName } from "./core/entity";
import { libraryRoot, type MadeAnim } from "./core/made";
import type { Game } from "./game";
import { findSets, type SetFile } from "./setFiles";
import { kindTitle, otherItems, type OtherItem } from "./shelf";
import { emptiedRow, OpenRows, ViewFilter } from "./viewFilter";

export type ShelfRow =
  | { kind: "heading"; what: "anims" | "sets" | "other"; type?: string; count: number }
  | { kind: "made"; anim: MadeAnim }
  | { kind: "set"; set: SetFile }
  | { kind: "other"; item: OtherItem }
  | { kind: "note"; text: string };

const count = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** A made animation's row, as every view that lists one draws it. `from` adds where it is kept, for a flat list. */
export function madeRow(a: MadeAnim, from = false): vscode.TreeItem {
  const t = new vscode.TreeItem(a.title);
  t.description = [`${a.seconds.toFixed(2)} s`, a.rig ? rigName(a.rig) : "", a.loop ? "loops" : "", a.rootMotion ? "moves" : "", from ? (a.source === "project" ? "Project" : "Library") : "", a.file ? "" : "its file is missing"].filter(Boolean).join(" · ");
  t.tooltip = new vscode.MarkdownString(
    [`**${a.title}**${a.name !== a.title ? ` (${a.name})` : ""}`, `A made animation, ${a.source === "project" ? "in the open project" : "in the Library"}`, `${a.seconds.toFixed(3)} s at ${Math.round(a.fps)} frames a second`, `Rig: ${a.rig ? rigName(a.rig) : "not given"}`, `\`${a.where}\``, a.anims ? "Plays in the game: its game file is copied beside the scene when the scene is saved." : "It has no game file, so the game leaves it out: make it again in REDcode."].join("\n\n"),
  );
  t.iconPath = new vscode.ThemeIcon(a.file ? "wand" : "warning");
  t.contextValue = "animClip";
  return t;
}

export class ShelfView implements vscode.TreeDataProvider<ShelfRow> {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  /** The Library view only: its items of every kind, not just what EDGEdirector uses. */
  everything = false;
  private anims: MadeAnim[] = [];
  private sets: SetFile[] = [];
  private others: OtherItem[] = [];
  /** How many rows the view has with no filter. */
  private total = 0;
  /** The view's Filter: narrows its rows by name and by where they are kept. */
  readonly filter: ViewFilter;
  /** Which headings are open, kept through a filter. */
  readonly rows = new OpenRows<ShelfRow>(
    (row) => (row.kind === "heading" ? `${row.what}|${row.type ?? ""}` : undefined),
    () => this.filter.on,
  );

  constructor(
    private readonly source: "library" | "project",
    private readonly game: Game,
  ) {
    game.onDidChangeMade(() => this.changed.fire());
    this.filter = new ViewFilter(source === "library" ? "edgedirector.libraryFiltered" : "edgedirector.projectFiltered", source === "library" ? "the Library View" : "the Project View", () => this.changed.fire());
  }

  refresh(): void {
    this.changed.fire();
  }

  setEverything(on: boolean): void {
    this.everything = on;
    void vscode.commands.executeCommand("setContext", "edgedirector.libraryAll", on);
    this.changed.fire();
  }

  private read(): void {
    const project = this.game.project();
    const library = libraryRoot();
    const mine = this.source === "library";
    const there = mine ? !!library : !!project;
    this.anims = there ? this.game.made()[this.source] : [];
    this.sets = there ? findSets(mine ? library : undefined, mine ? undefined : project?.dir) : [];
    this.others = mine && this.everything ? otherItems(library) : [];
    // The welcome text says which: no Library or no project, nothing for EDGEdirector in it, or rows.
    this.total = this.anims.length + this.sets.length + this.others.length;
    const state = !there ? "none" : this.total ? "some" : "empty";
    void vscode.commands.executeCommand("setContext", mine ? "edgedirector.library" : "edgedirector.project", state);
    // The filter narrows what was read: a row is known by its name and by where it is kept, from the
    // Library's root or the project's folder (the folders above that are the same for every row).
    if (!this.filter.on) return;
    const root = (mine ? library : project?.dir) ?? "";
    const from = (full: string) => (root && full.toLowerCase().startsWith(root.toLowerCase()) ? full.slice(root.length).replace(/^[\\/]+/, "") : full);
    this.anims = this.anims.filter((a) => this.filter.test(a.title, a.name, from(a.where)));
    this.sets = this.sets.filter((s) => this.filter.test(s.name, s.path));
    this.others = this.others.filter((o) => this.filter.test(o.name, from(o.folder)));
  }

  getChildren(row?: ShelfRow): ShelfRow[] {
    if (row?.kind === "heading") {
      if (row.what === "anims") return this.anims.map((anim) => ({ kind: "made", anim }));
      if (row.what === "sets") return this.sets.map((set) => ({ kind: "set", set }));
      return this.others.filter((o) => o.type === row.type).map((item) => ({ kind: "other", item }));
    }
    if (row) return [];
    this.read();
    const shown = this.anims.length + this.sets.length + this.others.length;
    this.filter.report(shown, this.total, ["row", "rows"]);
    const none = this.filter.emptied(shown, this.total, ["row", "rows"]);
    if (none) return [{ kind: "note", text: none }];
    const out: ShelfRow[] = [];
    if (this.anims.length) out.push({ kind: "heading", what: "anims", count: this.anims.length });
    if (this.sets.length) out.push({ kind: "heading", what: "sets", count: this.sets.length });
    for (const type of [...new Set(this.others.map((o) => o.type))]) out.push({ kind: "heading", what: "other", type, count: this.others.filter((o) => o.type === type).length });
    return out;
  }

  getTreeItem(row: ShelfRow): vscode.TreeItem {
    switch (row.kind) {
      case "note":
        return emptiedRow(row.text);
      case "heading": {
        const mine = row.what !== "other";
        // Under a filter every heading is open: what it kept is in sight. Without one, a heading is as the
        // modder left it (EDGEdirector's own two start open, the other tools' shut).
        const state = this.filter.on ? vscode.TreeItemCollapsibleState.Expanded : this.rows.stateOf(row, mine);
        const t = new vscode.TreeItem(row.what === "anims" ? "Animations" : row.what === "sets" ? "EDGEbuilder scenes" : kindTitle(row.type ?? ""), state);
        t.description = String(row.count);
        t.tooltip =
          row.what === "anims"
            ? "Made animations: Add to Track puts one on the selected actor track"
            : row.what === "sets"
              ? "Scenes made in EDGEbuilder: props, people and vehicles in the world. A scene of yours can play on one as its set: New Scene on This Set"
              : "Kept in the Library by another EDGE tool. EDGEdirector does not use this kind";
        t.iconPath = new vscode.ThemeIcon(row.what === "anims" ? "run" : row.what === "sets" ? "symbol-structure" : "package");
        // A row with another id is a new row to VS Code, so it takes the open state a filter gives it.
        t.id = `${this.source}|${row.what}|${row.type ?? ""}${this.filter.on ? "|filtered" : ""}`;
        return t;
      }
      case "made":
        return madeRow(row.anim);
      case "set": {
        const s = row.set;
        const t = new vscode.TreeItem(s.name);
        t.iconPath = new vscode.ThemeIcon(s.error ? "warning" : "symbol-structure");
        t.description = s.error ? "cannot be read" : `${count(s.people, "person", "people")}${s.vehicles ? `, ${count(s.vehicles, "vehicle")}` : ""}, ${count(s.props, "prop")}`;
        t.tooltip = s.error ? `${s.file}\n${s.error}` : `${s.file}\nAn EDGEbuilder scene. New Scene on This Set (the +) makes a scene that plays on it, with a track for each of its people. That fixes where the scene plays: where this EDGEbuilder scene is in the world. Remove Set in the scene's inspector frees it again`;
        t.contextValue = s.error ? "setBroken" : "set";
        return t;
      }
      case "other": {
        const t = new vscode.TreeItem(row.item.name);
        t.tooltip = `${row.item.folder}\nEDGEdirector does not use this kind of item`;
        t.iconPath = new vscode.ThemeIcon("circle-outline");
        t.contextValue = "shelfOther";
        return t;
      }
    }
  }
}
