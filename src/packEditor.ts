// The pack's page (docs/pack.md): the custom editor of a `<name>.edgemod` file. The mod's facts,
// its scenes with a start each, Add a Scene, and Pack, with what the pack said. The document is
// the pack's own text, so Save, Undo and the tab's dot work as for any file. What reads the Desk,
// the game and the other tools is handed in by src/extension.ts (PackHost).
import * as path from "node:path";
import * as vscode from "vscode";
import { formatPack, NearRadius, packFault, parsePack, type Pack, type PackScene } from "./pack";
import type { PackedReport } from "./packFiles";

export const PackViewType = "edgedirector.pack";

/** What the page shows of one of the pack's scenes. */
export interface SceneFacts {
  name: string;
  found: boolean;
  /** The scene has a place of its own (a place, a set or a pin), so it can start when V is near. */
  placed: boolean;
}

export interface PackHost {
  /** What is known of a scene of the pack. */
  facts(scene: PackScene): SceneFacts;
  /** Asks the modder for a scene to add; undefined when they chose none. */
  pick(pack: Pack): Promise<PackScene | undefined>;
  /** Packs the mod. Throws in words when something outside the pack fails. */
  pack(file: string, pack: Pack, overwrite: boolean): Promise<PackedReport>;
  /** After a pack: shows the zip, or hands it to EDGEdeck. */
  reveal(zip: string): void;
  deck(zip: string): void;
}

export class PackEditorProvider implements vscode.CustomTextEditorProvider {
  constructor(
    private readonly context: vscode.ExtensionContext,
    private readonly host: PackHost,
  ) {}

  resolveCustomTextEditor(document: vscode.TextDocument, panel: vscode.WebviewPanel): void {
    const webview = panel.webview;
    const media = vscode.Uri.joinPath(this.context.extensionUri, "media");
    webview.options = { enableScripts: true, localResourceRoots: [media] };
    webview.html = this.html(webview, media);
    const post = (m: unknown) => void webview.postMessage(m);
    let report: PackedReport | undefined;
    let busy = false;
    const read = (): { pack?: Pack; error?: string } => {
      try {
        return { pack: parsePack(document.getText()) };
      } catch (e) {
        return { error: (e as Error).message };
      }
    };
    const send = () => {
      const { pack, error } = read();
      post({
        type: "doc",
        pack,
        error,
        fault: pack ? packFault(pack) : undefined,
        scenes: pack?.scenes.map((s) => this.host.facts(s)) ?? [],
        dirty: document.isDirty,
        onDisk: document.uri.scheme === "file",
        report,
        busy,
      });
    };
    const write = async (pack: Pack) => {
      const edit = new vscode.WorkspaceEdit();
      edit.replace(document.uri, new vscode.Range(0, 0, document.lineCount, 0), formatPack(pack));
      await vscode.workspace.applyEdit(edit);
    };
    const changed = vscode.workspace.onDidChangeTextDocument((e) => e.document.uri.toString() === document.uri.toString() && send());
    // Any file saved may be one of the mod's scenes: a refusal that asked for a save is then out of date, and goes.
    const saved = vscode.workspace.onDidSaveTextDocument(() => {
      if (report?.state === "refused") report = undefined;
      send();
    });
    panel.onDidDispose(() => {
      changed.dispose();
      saved.dispose();
    });
    panel.onDidChangeViewState(() => panel.active && send());
    webview.onDidReceiveMessage(async (m: { type: string; pack?: Pack; overwrite?: boolean }) => {
      try {
        if (m.type === "ready") return send();
        if (m.type === "set" && m.pack) return await write(m.pack);
        const { pack } = read();
        if (!pack) return;
        if (m.type === "add") {
          const scene = await this.host.pick(pack);
          if (scene) await write({ ...pack, scenes: [...pack.scenes, scene] });
          return;
        }
        if (m.type === "pack") {
          if (busy) return;
          if (document.isDirty) await document.save();
          busy = true;
          report = undefined;
          send();
          try {
            report = await this.host.pack(document.uri.fsPath, pack, !!m.overwrite);
          } catch (e) {
            report = { state: "refused", errors: [(e as Error).message], scenes: [], warnings: [], files: 0, bytes: 0 };
          } finally {
            busy = false;
          }
          return send();
        }
        if (m.type === "reveal" && report?.zip) return this.host.reveal(report.zip);
        if (m.type === "deck" && report?.zip) return this.host.deck(report.zip);
      } catch (e) {
        void vscode.window.showErrorMessage(`EDGEdirector, the pack: ${(e as Error).message}`);
      }
    });
  }

  private html(webview: vscode.Webview, media: vscode.Uri): string {
    const nonce = [...Array(32)].map(() => "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789"[Math.floor(Math.random() * 62)]).join("");
    const buttons = webview.asWebviewUri(vscode.Uri.joinPath(media, "buttons.css"));
    return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src ${webview.cspSource} 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
<meta name="viewport" content="width=device-width, initial-scale=1">
<link rel="stylesheet" href="${buttons}">
<style nonce="${nonce}">
  :root { --yellow: #fcee0a; --cyan: #19f3ff; --red: #ff5e5e; --line: var(--vscode-panel-border, #333); --dim: var(--vscode-descriptionForeground, #999); --mono: var(--vscode-editor-font-family, monospace); }
  body { margin: 0; padding: 16px 20px 40px; color: var(--vscode-foreground); font: 13px var(--vscode-font-family, sans-serif); max-width: 860px; }
  h1 { font-size: 18px; margin: 0 0 2px; letter-spacing: .03em; }
  h2 { font: 11px var(--mono); letter-spacing: .08em; text-transform: uppercase; color: var(--dim); margin: 22px 0 8px; }
  .dim { color: var(--dim); }
  .grid { display: grid; grid-template-columns: 90px minmax(0, 1fr); gap: 6px 10px; align-items: center; max-width: 520px; }
  input, select { box-sizing: border-box; width: 100%; background: var(--vscode-input-background); color: var(--vscode-input-foreground); border: 1px solid var(--vscode-input-border, var(--line)); padding: 4px 6px; font: 12px var(--mono); }
  input:focus, select:focus { outline: 1px solid var(--cyan); }
  .row { display: grid; grid-template-columns: minmax(0, 1fr) 190px 70px auto; gap: 8px; align-items: center; padding: 8px 0; border-bottom: 1px solid var(--line); }
  .row .name { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
  /* A long path is cut at its start, so the file's own name stays in sight. */
  .row .file { font: 11px var(--mono); color: var(--dim); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; direction: rtl; text-align: left; }
  .metres { display: flex; align-items: center; gap: 4px; }
  .metres span { font: 11px var(--mono); color: var(--dim); }
  .bad { color: var(--red); }
  .ok { color: var(--cyan); }
  .note { margin: 2px 0; font-size: 12px; overflow-wrap: anywhere; }
  .note.left { color: var(--yellow); }
  button { background: transparent; color: var(--vscode-foreground); border: 1px solid var(--line); padding: 5px 12px; font: 12px var(--vscode-font-family, sans-serif); cursor: pointer; }
  button.main { border-color: var(--yellow); color: var(--yellow); }
  .acts { display: flex; gap: 8px; flex-wrap: wrap; margin-top: 12px; align-items: center; }
  #line { margin-top: 10px; min-height: 18px; overflow-wrap: anywhere; }
  [hidden] { display: none !important; }
</style>
</head>
<body>
<h1 id="title">A mod</h1>
<div class="dim">Scenes packed into one zip a player installs. The player needs REDnode with REDbridge and Codeware, and no EDGEdirector.</div>
<div id="error" class="bad"></div>
<div id="form">
  <h2>The mod</h2>
  <div class="grid">
    <label for="name">Name</label><input id="name" maxlength="60">
    <label for="id">Id</label><input id="id" maxlength="32" title="The mod's folder in the game, and the start of every name it brings: a to z, 0 to 9 and _">
    <label for="version">Version</label><input id="version" maxlength="20" title="Three numbers, such as 1.0.0">
    <label for="author">Author</label><input id="author" maxlength="60">
  </div>
  <h2>Its scenes</h2>
  <div id="scenes"></div>
  <div class="acts"><button id="add" class="hit">Add a Scene...</button></div>
  <h2>Pack</h2>
  <div class="acts">
    <button id="pack" class="main hit">Pack</button>
    <button id="over" class="hit" hidden>Pack Over It</button>
    <button id="reveal" class="hit" hidden>Reveal the Zip</button>
    <button id="deck" class="hit" hidden>Add to My EDGEdeck Library...</button>
  </div>
  <div id="line" role="status"></div>
  <div id="report"></div>
</div>
<script nonce="${nonce}">
const vscode = acquireVsCodeApi();
const $ = (id) => document.getElementById(id);
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; };
let state;
const send = (pack) => vscode.postMessage({ type: "set", pack });
const fields = ["name", "id", "version", "author"];
for (const f of fields) $(f).addEventListener("change", () => {
  if (!state || !state.pack) return;
  const pack = { ...state.pack, [f]: $(f).value.trim() };
  if (f === "author" && !pack.author) delete pack.author;
  send(pack);
});
$("add").addEventListener("click", () => vscode.postMessage({ type: "add" }));
$("pack").addEventListener("click", () => vscode.postMessage({ type: "pack" }));
$("over").addEventListener("click", () => vscode.postMessage({ type: "pack", overwrite: true }));
$("reveal").addEventListener("click", () => vscode.postMessage({ type: "reveal" }));
$("deck").addEventListener("click", () => vscode.postMessage({ type: "deck" }));
function draw(s) {
  state = s;
  $("error").textContent = s.error || "";
  $("form").hidden = !s.pack;
  if (!s.pack) return;
  const p = s.pack;
  $("title").textContent = p.name || "A mod";
  for (const f of fields) if (document.activeElement !== $(f)) $(f).value = p[f] || "";
  $("scenes").replaceChildren(...(p.scenes.length ? p.scenes.map((scene, i) => {
    const facts = s.scenes[i] || { name: scene.file, found: false, placed: false };
    const row = el("div", "row");
    const what = el("div");
    what.append(el("div", facts.found ? "name" : "name bad", facts.found ? facts.name : facts.name + " (not found)"), el("div", "file", "\\u200e" + scene.file));
    const start = el("select");
    start.title = "How the scene starts in the mod. Every scene is also in the mod's window, with Play and Stop";
    const byWindow = el("option", "", "From the mod's window"); byWindow.value = "window";
    const near = el("option", "", facts.placed ? "When V is near" : "When V is near (needs a place)"); near.value = "near"; near.disabled = !facts.placed && scene.start.kind !== "near";
    start.append(byWindow, near);
    start.value = scene.start.kind;
    const radius = el("input"); radius.type = "number"; radius.min = "1"; radius.max = "200"; radius.step = "1"; radius.title = "Metres from the scene's place"; radius.value = scene.start.kind === "near" ? scene.start.radius : ${NearRadius}; const metres = el("div", "metres"); metres.hidden = scene.start.kind !== "near"; metres.append(radius, el("span", "", "m"));
    const change = () => send({ ...p, scenes: p.scenes.map((x, j) => j !== i ? x : { ...x, start: start.value === "near" ? { kind: "near", radius: Math.min(200, Math.max(1, Number(radius.value) || ${NearRadius})) } : { kind: "window" } }) });
    start.addEventListener("change", change);
    radius.addEventListener("change", change);
    const remove = el("button", "hit", "Remove");
    remove.addEventListener("click", () => send({ ...p, scenes: p.scenes.filter((_, j) => j !== i) }));
    row.append(what, start, metres, remove);
    return row;
  }) : [el("div", "dim", "No scene yet. Add one from the Desk.")]));
  const r = s.report;
  const packed = r && r.state === "packed";
  const there = r && r.state === "refused" && r.errors.some((e) => /is there already/.test(e));
  $("pack").disabled = s.busy || !!s.fault || !s.onDisk;
  $("over").hidden = !there; $("over").disabled = s.busy;
  $("reveal").hidden = !packed; $("deck").hidden = !packed;
  const line = $("line");
  line.className = s.fault || (r && r.state === "refused") ? "bad" : packed ? "ok" : "";
  line.textContent = s.busy ? "Packing..." : s.fault ? s.fault + "." : !s.onDisk ? "Save the pack to a file first." : packed ? "Packed: " + r.zip + " (" + r.files + " files, " + Math.max(1, Math.round(r.bytes / 1024)) + " KB)." : r ? "Not packed." : "";
  const out = [];
  if (r) {
    for (const e of r.errors) out.push(el("div", "note bad", e));
    for (const w of r.warnings) out.push(el("div", "note left", "EDGEquest says: " + w));
    for (const sc of r.scenes) {
      out.push(el("h2", "", sc.name));
      if (!sc.left.length && !sc.notes.length) out.push(el("div", "note dim", "The game plays this scene as the preview shows it."));
      for (const l of sc.left) out.push(el("div", "note left", l));
      for (const n of sc.notes) out.push(el("div", "note", n));
    }
  }
  $("report").replaceChildren(...out);
}
addEventListener("message", (e) => e.data && e.data.type === "doc" && draw(e.data));
vscode.postMessage({ type: "ready" });
</script>
</body>
</html>`;
  }
}

/** The file a pack's scene is shown by, when it is not found. */
export const shownName = (scene: PackScene) => path.basename(scene.file, path.extname(scene.file));
