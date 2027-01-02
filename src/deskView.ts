// The Desk view: the Desk's scenes, the last changed first, and under Recent the scenes opened from
// anywhere else (a project, a folder). Sequences (D4b) have their own heading. The folders are src/desk.ts's.
import * as fs from "node:fs";
import * as path from "node:path";
import * as vscode from "vscode";
import { deskSceneOf, listDesk, type DeskScene } from "./desk";
import { listPacks, type DeskPack } from "./packDesk";
import { emptiedRow, OpenRows, ViewFilter } from "./viewFilter";

const RecentKey = "edgedirector.recentScenes";
const RecentMax = 20;

export type DeskItem =
  | { kind: "scene"; scene: DeskScene }
  | { kind: "seqGroup" }
  | { kind: "packGroup" }
  | { kind: "pack"; pack: DeskPack }
  | { kind: "recentGroup" }
  | { kind: "recent"; file: string }
  | { kind: "note"; text: string };

export class DeskView implements vscode.TreeDataProvider<DeskItem> {
  private readonly changed = new vscode.EventEmitter<void>();
  readonly onDidChangeTreeData = this.changed.event;
  /** The view's Filter: narrows the scenes, the sequences and Recent by name and path. */
  readonly filter = new ViewFilter("edgedirector.deskFiltered", "the Desk", () => this.changed.fire());
  /** Whether Sequences and Recent are open, kept through a filter. */
  readonly rows = new OpenRows<DeskItem>(
    (item) => (item.kind === "seqGroup" || item.kind === "recentGroup" || item.kind === "packGroup" ? item.kind : undefined),
    () => this.filter.on,
  );

  constructor(private readonly context: vscode.ExtensionContext) {}

  refresh(): void {
    this.changed.fire();
  }

  /** The scenes opened from outside the Desk that still exist, the last opened first. */
  recent(): string[] {
    return this.context.globalState.get<string[]>(RecentKey, []).filter((f) => fs.existsSync(f));
  }

  /** Called with each scene opened in the editor. */
  async opened(uri: vscode.Uri): Promise<void> {
    if (uri.scheme !== "file") return;
    if (!deskSceneOf(uri.fsPath)) {
      const same = (f: string) => f.toLowerCase() === uri.fsPath.toLowerCase();
      const list = [uri.fsPath, ...this.context.globalState.get<string[]>(RecentKey, []).filter((f) => !same(f))].slice(0, RecentMax);
      await this.context.globalState.update(RecentKey, list);
    }
    this.refresh();
  }

  async forget(file: string): Promise<void> {
    await this.context.globalState.update(
      RecentKey,
      this.context.globalState.get<string[]>(RecentKey, []).filter((f) => f !== file),
    );
    this.refresh();
  }

  getChildren(item?: DeskItem): DeskItem[] {
    // A scene on the Desk is known by its name: its path is the Desk's own folders, the same words for
    // every scene. A scene from elsewhere is known by its name and by where it is.
    const everyRecent = this.recent();
    const recent = everyRecent.filter((f) => this.filter.test(path.basename(f, path.extname(f)), f));
    if (item?.kind === "recentGroup") return recent.map((file) => ({ kind: "recent", file }));
    const every = listDesk();
    const all = every.filter((s) => this.filter.test(s.name));
    if (item?.kind === "seqGroup") return all.filter((s) => s.kind === "sequence").map((scene) => ({ kind: "scene", scene }));
    // Mods: the packs (docs/pack.md), each a list of scenes packed into one zip a player installs.
    const everyPack = listPacks();
    const packs = everyPack.filter((p) => this.filter.test(p.name));
    if (item?.kind === "packGroup") return packs.map((pack) => ({ kind: "pack", pack }));
    if (item) return [];
    const total = every.length + everyRecent.length + everyPack.length;
    const shown = all.length + recent.length + packs.length;
    const what: [string, string] = ["scene", "scenes and sequences"];
    this.filter.report(shown, total, what);
    const none = this.filter.emptied(shown, total, what);
    if (none) return [{ kind: "note", text: none }];
    const scenes: DeskItem[] = all.filter((s) => s.kind !== "sequence").map((scene) => ({ kind: "scene", scene }));
    if (all.some((s) => s.kind === "sequence")) scenes.push({ kind: "seqGroup" });
    if (packs.length) scenes.push({ kind: "packGroup" });
    return recent.length ? [...scenes, { kind: "recentGroup" }] : scenes;
  }

  getTreeItem(item: DeskItem): vscode.TreeItem {
    if (item.kind === "note") return emptiedRow(item.text);
    if (item.kind === "recentGroup") {
      const t = new vscode.TreeItem("Recent", this.rows.stateOf(item, true));
      t.id = `recent${this.filter.on ? "|filtered" : ""}`;
      t.tooltip = "Scenes opened from a project or another folder. Scenes on the Desk are listed above";
      return t;
    }
    if (item.kind === "seqGroup") {
      const t = new vscode.TreeItem("Sequences", this.rows.stateOf(item, true));
      t.id = `sequences${this.filter.on ? "|filtered" : ""}`;
      t.tooltip = "Runs of clips and transitions for one rig. Add to Track puts one on the selected actor track as a block";
      return t;
    }
    if (item.kind === "packGroup") {
      const t = new vscode.TreeItem("Mods", this.rows.stateOf(item, true));
      t.id = `packs${this.filter.on ? "|filtered" : ""}`;
      t.tooltip = "Scenes packed into a mod: one zip a player installs, which plays them with no EDGEdirector on their PC";
      return t;
    }
    if (item.kind === "pack") {
      const t = new vscode.TreeItem(item.pack.name);
      t.iconPath = new vscode.ThemeIcon("package");
      t.description = when(item.pack.modified);
      t.tooltip = item.pack.file;
      t.contextValue = "deskPack";
      t.resourceUri = vscode.Uri.file(item.pack.file);
      t.command = { command: "edgedirector.openPack", title: "Open", arguments: [vscode.Uri.file(item.pack.file)] };
      return t;
    }
    const file = item.kind === "scene" ? item.scene.file : item.file;
    const seq = item.kind === "scene" && item.scene.kind === "sequence";
    const t = new vscode.TreeItem(item.kind === "scene" ? item.scene.name : path.basename(file, path.extname(file)));
    t.iconPath = new vscode.ThemeIcon(seq ? "list-ordered" : item.kind === "scene" ? "device-camera-video" : "history");
    t.description = item.kind === "scene" ? when(item.scene.modified) : path.basename(path.dirname(file));
    t.tooltip = file;
    t.contextValue = seq ? "deskSequence" : item.kind === "scene" ? "deskScene" : "recentScene";
    t.resourceUri = vscode.Uri.file(file);
    t.command = { command: "edgedirector.openScene", title: "Open", arguments: [vscode.Uri.file(file)] };
    return t;
  }
}

/** How long ago, in a word or two. */
function when(ms: number): string {
  const minutes = Math.round((Date.now() - ms) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  return days === 1 ? "yesterday" : `${days} days ago`;
}
