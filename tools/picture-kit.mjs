// Writes a small kit of scene files for the wiki's editor pictures and for the hand tests that need
// a set with a path: two actors with clips and a transition, a pin file, and an EDGEbuilder scene
// with two people, props and a path. Nothing is read from the game and nothing is written outside
// the kit's own folder.
//
//   node tools/picture-kit.mjs "<a scene with two actors, .edgedir>" [out folder]
//
// The base scene is only read: it gives the two actors (their records, entities and rigs) and their
// clips, which must be real ones of the reader's game for the preview to draw bodies. The out folder
// (default dist/picture-kit, which git ignores) must be new or hold an earlier kit: this refuses a
// folder that has anything else in it.
//
//   <out>/Two actors.edgedir          the base scene, renamed, one clip with an In of 0.5 s
//   <out>/Pins.edgedir                the same scene, for Choose Pins
//   <out>/Pins.pins.json              three pins near the scene's origin
//   <out>/Weather.edgedir             the same scene, for a Weather track
//   <out>/library/Kit bar.scene.json  an EDGEbuilder scene: the two people, three props, one path
//   <out>/kit.json                    marks the folder as a kit
import fs from "node:fs";
import path from "node:path";

const [base, outArg] = process.argv.slice(2);
if (!base) {
  console.error('Which scene? node tools/picture-kit.mjs "<scene.edgedir>" [out folder]');
  process.exit(1);
}
const out = path.resolve(outArg ?? path.join(import.meta.dirname, "..", "dist", "picture-kit"));
// Only a folder of its own: new, empty, or an earlier kit.
if (fs.existsSync(out)) {
  const has = fs.readdirSync(out);
  if (has.length && !has.includes("kit.json")) {
    console.error(`${out} is not empty and is not an earlier kit: nothing written`);
    process.exit(1);
  }
}
const doc = JSON.parse(fs.readFileSync(base, "utf8"));
const actors = doc.tracks.filter((t) => t.kind === "actor" && t.actor?.record);
if (doc.edgedir !== 1 || actors.length < 2) {
  console.error("The base scene needs two actor tracks, each with an actor");
  process.exit(1);
}
const write = (name, data) => {
  const file = path.join(out, name);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, typeof data === "string" ? data : JSON.stringify(data, null, 2) + "\n");
  return file;
};
const copy = (name, change = (d) => d) => write(`${name}.edgedir`, change({ ...structuredClone(doc), name, set: null, anchor: { mode: "player", distance: 3 } }));

copy("Two actors", (d) => {
  const first = d.tracks[0].clips.find((c) => c.kind === "anim");
  if (first) first.in = 0.5;
  return d;
});
copy("Pins");
copy("Weather");
// Three pins, as REDnode writes a pin file. The places are in the world: any will do for the preview.
write("Pins.pins.json", {
  format: "rednode-pins",
  version: 1,
  name: "Pins",
  pins: [
    { title: "Stairs", at: { x: -1450, y: 1208, z: 21.5 } },
    { title: "Door", at: { x: -1447, y: 1210, z: 21.5 } },
    { title: "Bar", at: { x: -1452, y: 1212, z: 21.5 } },
  ],
});
// An EDGEbuilder scene, format 3 for its path: the base scene's two people, three props with sizes, and a path
// that starts with a bend and ends on two corners.
const at = [-1450, 1208, 21.5];
const place = (dx, dy, dz = 0) => ({ position: [at[0] + dx, at[1] + dy, at[2] + dz], rotation: [0, 0, 0, 1], scale: [1, 1, 1] });
const person = (t, i) => ({ id: `person_${i + 1}`, kind: "npc", name: t.actor.name ?? t.name, record: t.actor.record, ...(t.actor.entity ? { resource: t.actor.entity } : {}), ...(t.actor.appearance ? { appearance: t.actor.appearance } : {}), transform: place(i * 2 - 1, 0) });
const prop = (id, dx, dy, size) => ({ id, kind: "mesh", name: id, resource: "kit\\made_up\\box.mesh", bounds: { min: [-size[0] / 2, -size[1] / 2, 0], max: [size[0] / 2, size[1] / 2, size[2]] }, transform: place(dx, dy) });
write(path.join("library", "Kit bar.scene.json"), {
  format: 3,
  name: "Kit bar",
  objects: [
    ...actors.slice(0, 2).map(person),
    prop("counter", 0, 3, [4, 0.8, 1.1]),
    prop("crate", -3, 1, [1, 1, 1]),
    prop("table", 3, -1, [1.2, 1.2, 0.8]),
    {
      id: "path_1",
      kind: "path",
      name: "Dolly along the bar",
      transform: place(-4, -3, 1.6),
      path: {
        closed: false,
        points: [
          { position: [0, 0, 0], join: "smooth", facing: [0, 0, 0.38, 0.92] },
          { position: [3, 1.5, 0.2], join: "smooth" },
          { position: [6, 1, 0.4], join: "smooth" },
          { position: [8, 3, 0.4], join: "corner" },
          { position: [8, 6, 0], join: "corner" },
        ],
      },
    },
  ],
});
write("kit.json", { kit: "edgedirector-pictures", from: path.basename(base), made: new Date().toISOString() });
console.log(out);
for (const f of fs.readdirSync(out, { recursive: true })) console.log(" ", f);
