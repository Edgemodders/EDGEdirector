// A side bar view's Filter (the Edgemodders rule of 2026-12-20; src/core/viewFilter.ts has the
// matching): the funnel in the view's title asks for a pattern and narrows the view while it is
// typed; the filter stays on, said in the view's own line, until Clear the Filter. One of these for
// each browsing view: the Desk, the Project and Library views, and Sets. The Animations view has
// its own, since its filter also narrows a search's hits (src/animationsView.ts).
import * as vscode from "vscode";
import { filteredOut, filterLine, Folds, rowTest, type Named, type RowTest } from "./core/viewFilter";

export class ViewFilter {
  pattern = "";
  private check: RowTest = () => true;
  private tree: vscode.TreeView<unknown> | undefined;

  /**
   * `contextKey` is set while a filter is on (the view's Clear the Filter button shows by it);
   * `name` is the view's, for the input's title; `changed` draws the view again.
   */
  constructor(
    private readonly contextKey: string,
    private readonly name: string,
    private readonly changed: () => void,
  ) {}

  private title = "";

  /** The view's tree, whose line says what the filter keeps, and the view's name as package.json has it. */
  attach(tree: vscode.TreeView<unknown>, title: string): void {
    this.tree = tree;
    this.title = title;
  }

  get on(): boolean {
    return !!this.pattern;
  }

  /** Whether a row is kept, by its name and its path. Every row is, with no filter. */
  test(...texts: (string | undefined)[]): boolean {
    return this.check(...texts);
  }

  set(pattern: string): void {
    this.pattern = pattern.trim();
    this.check = rowTest(this.pattern);
    void vscode.commands.executeCommand("setContext", this.contextKey, this.on);
    if (this.tree) {
      if (!this.on) this.tree.message = undefined;
      marked(this.tree, this.title, this.on ? "filter on" : "");
    }
    this.changed();
  }

  /** Called by the view as it lists its rows: says in the view's line how many the filter keeps. */
  report(shown: number, all: number, what: Named): void {
    if (this.tree) this.tree.message = this.on ? filterLine(this.pattern, shown, all, what) : undefined;
  }

  /** What the view shows when the filter kept none of its rows; undefined when it kept some, or is off. */
  emptied(shown: number, all: number, what: Named): string | undefined {
    return this.on && all > 0 && shown === 0 ? filteredOut(this.pattern, all, what) : undefined;
  }

  /** Asks for the pattern, and narrows the view while it is typed. Enter or a click away keeps it. */
  ask(): void {
    const input = vscode.window.createInputBox();
    input.title = `Filter ${this.name}`;
    input.placeholder = "Part of a name or a path (empty shows everything)";
    input.prompt = "Narrows what the view shows. Every word must be in the name or the path, in any order; * and ? are wildcards; case does not matter. Enter or a click away keeps the filter.";
    input.value = this.pattern;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const now = (value: string) => {
      clearTimeout(timer);
      timer = undefined;
      this.set(value);
    };
    input.onDidChangeValue((value) => {
      clearTimeout(timer);
      timer = setTimeout(() => now(value), 250);
    });
    input.onDidAccept(() => {
      now(input.value);
      input.hide();
    });
    input.onDidHide(() => {
      // A click away while the last letters still wait keeps them too.
      if (timer) now(input.value);
      input.dispose();
    });
    input.show();
  }
}

/**
 * Says in a view's header that a search or a filter is on: a short grey word after the view's
 * name, its description, where there is room. The name itself stays as it is (the owner,
 * 2026-12-26: no words in the name; from 0.0.66 to 0.0.77 it read "Desk (filter on)"). A folded
 * view does not draw its description, and need not say anything (the owner, the same day). The
 * full state is on the view's line above the rows, and the funnel is filled in while a filter is on.
 * `name` is the view's name in package.json; an empty mark takes the word away.
 */
export function marked(tree: vscode.TreeView<unknown>, name: string, mark: string): void {
  tree.title = name;
  tree.description = mark || undefined;
}

/**
 * Which of a view's headings and folders are open. VS Code forgets a row's open or closed state
 * once a filter or a search has hidden the row, so a folder that was open came back folded after
 * Clear the Filter (found by EDGEfx, 2026-12-21). The view keeps the state itself, from the tree's
 * own events, and gives each row its state back. It keeps two states for a row: the one with no
 * filter, and the one while `filtering` answers true (a filter or a search is on). A filter opens
 * what it kept, but a row folded by hand while it is on stays as it was left: folded stays folded
 * (the owner's rule for every tool, 2026-12-25), while the filter's words change and after it is cleared,
 * until a new filter finds something inside it (`Folds` in src/core/viewFilter.ts). A row nobody touched under a filter goes back as it was.
 */
export class OpenRows<T> {
  private readonly folds: Folds;

  constructor(
    private readonly keyOf: (row: T) => string | undefined,
    filtering: () => boolean,
  ) {
    this.folds = new Folds(filtering);
  }

  watch(tree: vscode.TreeView<T>): vscode.Disposable {
    const note = (row: T, open: boolean) => {
      const key = this.keyOf(row);
      if (key !== undefined) this.folds.note(key, open);
    };
    return vscode.Disposable.from(
      tree.onDidExpandElement((e) => note(e.element, true)),
      tree.onDidCollapseElement((e) => note(e.element, false)),
    );
  }

  /** Whether a row is open: as the modder left it (with a filter on, as they left it under a filter), or `fallback` when they never touched it. */
  of(row: T, fallback: boolean): boolean {
    const key = this.keyOf(row);
    return (key === undefined ? undefined : this.folds.get(key)) ?? fallback;
  }

  /** As a tree item's state. */
  stateOf(row: T, fallback: boolean): vscode.TreeItemCollapsibleState {
    return this.of(row, fallback) ? vscode.TreeItemCollapsibleState.Expanded : vscode.TreeItemCollapsibleState.Collapsed;
  }
}

/** The row a view shows in place of its rows when its filter kept none. */
export function emptiedRow(text: string): vscode.TreeItem {
  const t = new vscode.TreeItem(text);
  t.tooltip = text;
  t.iconPath = new vscode.ThemeIcon("filter");
  return t;
}
