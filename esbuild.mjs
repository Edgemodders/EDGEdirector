// Bundles the extension (CommonJS, VS Code's module loader), the scene editor's page (a browser
// script) and EDGEdirector's package (dist/director). `node esbuild.mjs --watch` rebuilds on change; `--tests` bundles test/*.test.ts for `node --test "dist-test/*.test.cjs"`; `--production`
// (vsce's prepublish) minifies, with no source maps.
import * as esbuild from "esbuild";
import * as fs from "node:fs";

const watch = process.argv.includes("--watch");
const tests = process.argv.includes("--tests");
const production = process.argv.includes("--production");

const common = { bundle: true, sourcemap: !production, minify: production, logLevel: "info" };

const extension = {
  ...common,
  platform: "node",
  format: "cjs",
  target: "node20",
  entryPoints: ["src/extension.ts"],
  outfile: "dist/extension.js",
  external: ["vscode"],
};

const testBuild = {
  ...common,
  platform: "node",
  format: "cjs",
  target: "node20",
  entryPoints: fs.readdirSync("test").filter((f) => f.endsWith(".test.ts")).map((f) => `test/${f}`),
  outdir: "dist-test",
  outExtension: { ".js": ".cjs" },
  logLevel: "warning",
};

const page = {
  ...common,
  platform: "browser",
  format: "iife",
  target: "es2022",
  entryPoints: ["webview/editor.ts"],
  outfile: "dist/editor.js",
};

// EDGEdirector's app in the game (director/): its Node mod and its window's page, with
// EDGEdirector's own scene code bundled in. `rednode` stays outside: the REDnode host gives it to both.
// The package is dist/director, zipped as its own release file by tools/release/director-zip.mjs.
const directorVersion = JSON.parse(fs.readFileSync("director/rednode-app.json", "utf8")).version;
const directorMod = {
  ...common,
  sourcemap: false,
  platform: "node",
  format: "esm",
  target: "node20",
  entryPoints: ["director/mod.ts"],
  outfile: "dist/director/mod.mjs",
  external: ["rednode"],
  define: { __VERSION__: JSON.stringify(directorVersion) },
  legalComments: "none",
};
const directorPage = {
  ...common,
  sourcemap: false,
  platform: "browser",
  format: "esm",
  target: "chrome120",
  entryPoints: ["director/page/main.ts"],
  outfile: "dist/director/app.js",
  external: ["rednode"],
  legalComments: "none",
};
/** The package's files that are not built: copied as they are. service.mjs keeps its comments, which REDnode reads. */
const directorFiles = () => {
  fs.mkdirSync("dist/director", { recursive: true });
  for (const f of ["rednode-app.json", "index.html", "service.mjs"]) fs.copyFileSync(`director/${f}`, `dist/director/${f}`);
};
// The Director against a made-up world, with its page for a browser (director/standin.ts). Not in the package.
const directorStandin = { ...directorMod, entryPoints: ["director/standin.ts"], outfile: "dist/director-standin.mjs", external: [] };
// A packed mod's runtime (pack/, docs/pack.md): EDGEdirector's player with the scenes of its own
// folder, and its small window. Built into dist/pack-runtime, shipped inside the extension, and
// copied into every packed mod unchanged. __VERSION__ is the EDGEdirector it was made with.
const extensionVersion = JSON.parse(fs.readFileSync("package.json", "utf8")).version;
const packMod = { ...directorMod, entryPoints: ["pack/mod.ts"], outfile: "dist/pack-runtime/mod.mjs", define: { __VERSION__: JSON.stringify(extensionVersion) }, minify: true };
const packPage = { ...directorPage, entryPoints: ["pack/page.ts"], outfile: "dist/pack-runtime/app.js", minify: true };
const packFiles = () => {
  fs.mkdirSync("dist/pack-runtime", { recursive: true });
  for (const f of ["index.html", "service.mjs"]) fs.copyFileSync(`pack/${f}`, `dist/pack-runtime/${f}`);
  fs.copyFileSync("LICENSE", "dist/pack-runtime/LICENSE.txt");
  fs.writeFileSync("dist/pack-runtime/runtime.json", JSON.stringify({ edgedirector: extensionVersion }) + "\n");
};
// A packed mod against a made-up world (pack/standin.ts). Not in any package.
const packStandin = { ...directorMod, entryPoints: ["pack/standin.ts"], outfile: "dist/pack-standin.mjs", external: [], define: { __VERSION__: JSON.stringify(extensionVersion) } };
const all = [extension, page, directorMod, directorPage, directorStandin, packMod, packPage, packStandin];

if (tests) await esbuild.build(testBuild);
else if (watch) {
  directorFiles();
  packFiles();
  await Promise.all(all.map(async (o) => (await esbuild.context(o)).watch()));
} else {
  await Promise.all(all.map((o) => esbuild.build(o)));
  directorFiles();
  packFiles();
}
