// A side bar view's Filter (the Edgemodders rule of 2026-12-20; src/core/viewFilter.ts has the
// matching): the funnel in the view's title asks for a pattern and narrows the view while it is
// typed; the filter stays on, said in the view's own line, until Clear the Filter. One of these for
// each browsing view: the Desk, the Project and Library views, and Sets. The Animations view has
// its own, since its filter also narrows a search's hits (src/animationsView.ts).
import * as vscode from "vscode";
import { filteredOut, filterLine, rowTest, type Named, type RowTest } from "./core/viewFilter";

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

  /** The view's tree, whose line says what the filter keeps. */
  attach(tree: vscode.TreeView<unknown>): void {
    this.tree = tree;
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
      // Beside the view's name, where it shows with the view folded too.
      this.tree.description = this.on ? "filter on" : undefined;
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

/** The row a view shows in place of its rows when its filter kept none. */
export function emptiedRow(text: string): vscode.TreeItem {
  const t = new vscode.TreeItem(text);
  t.tooltip = text;
  t.iconPath = new vscode.ThemeIcon("filter");
  return t;
}
