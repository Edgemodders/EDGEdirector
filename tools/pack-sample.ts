// A sample packed mod with no game (docs/pack.md): Pack run with the real runtime (dist/pack-runtime,
// from npm run build) and stand-ins for EDGEquest's writer and REDbridge's packer, on two made-up
// scenes: "Talk" in front of V, from the mod's window, and "Market" at a place, when V is near. Each
// has an actor with a game clip and a made clip, a line and a shot. Its archives are placeholders,
// so the result is for the stand-in (dist/pack-standin.mjs), never for the game.
//   npx esbuild tools/pack-sample.ts --bundle --platform=node --format=cjs --outfile=dist/pack-sample.cjs
//   node dist/pack-sample.cjs . dist/pack-sample
//   node dist/pack-standin.mjs dist/pack-sample/packed/scratch_tales-1.0.0/red4ext/plugins/REDnode/apps/scratch_tales
// It writes only into the folder it is given (dist/ is never committed).
import * as fs from "node:fs";
import * as path from "node:path";
import { addAnimClip, addTrack, formatDoc, newDoc, parseDoc, setActor, setPlace } from "../src/doc";
import { addLineClip, addLineTrack } from "../src/line";
import { addShotClip } from "../src/shot";
import { writePack } from "../src/packFiles";
import type { Pack } from "../src/pack";

const [repo, out] = process.argv.slice(2);
const W = "base\\made_up\\woman.rig";
const ana = { record: "Character.Ana", name: "Ana", appearance: "street", entity: "a.ent", rig: W };
const hello = { id: "1234567890", set: "base\\made_up\\lipsync\\ana.anims", clip: "vo_hello", voice: "ana.wem", text: "Hello there", seconds: 0.5, scene: "base\\made_up\\q.scene", voiceTag: "ana" };

function scene(name: string, placed: boolean) {
  let doc = setActor(addTrack(newDoc(name), "actor"), "t1", ana);
  doc = addAnimClip(doc, "t1", { set: "base\\made_up\\a.anims", name: "walk", rig: W, seconds: 1 }, 0).doc;
  doc = addAnimClip(doc, "t1", { id: "made-1", name: "wave", rig: W, seconds: 1 }, 1).doc;
  const lane = addLineTrack(doc, "t1");
  doc = addLineClip(lane.doc, lane.id, hello, 1.2).doc;
  doc = addTrack(doc, "camera");
  const cam = doc.tracks.find((t) => t.kind === "camera")!;
  doc = addShotClip(doc, cam.id, { start: 0.5, length: 1, view: { at: { x: 0, y: -3, z: 1.6 }, yaw: 0, pitch: 0, fov: 50 } }).doc;
  return placed ? setPlace(doc, { at: [100, 200, 5], yaw: 0 }) : doc;
}

(async () => {
  fs.mkdirSync(out, { recursive: true });
  const files = [path.join(out, "Talk.edgedir"), path.join(out, "Market.edgedir")];
  fs.writeFileSync(files[0], formatDoc(scene("Talk", false)));
  fs.writeFileSync(files[1], formatDoc(scene("Market", true)));
  const anims = path.join(out, "wave.anims");
  fs.writeFileSync(anims, "ANIMS");
  const pack: Pack = { edgemod: 1, name: "Scratch Tales", id: "scratch_tales", version: "1.0.0", author: "A script", scenes: [{ file: files[0], start: { kind: "window" } }, { file: files[1], start: { kind: "near", radius: 8 } }] };
  const r = await writePack(path.join(out, "Scratch Tales.edgemod"), pack, {
    runtimeDir: path.join(repo, "dist", "pack-runtime"),
    edgedirector: "scratch",
    resolve: (s) => s.file,
    read: (f) => parseDoc(fs.readFileSync(f, "utf8")),
    find: (id) => (id === "made-1" ? { id, name: "wave", set: "proj\\anims\\wave\\wave.anims", anims } : undefined),
    setText: () => undefined,
    writer: async (request) => {
      const written = request.scenes.map((s) => path.join(request.outDir, ...s.path.split("\\")));
      for (const f of written) {
        fs.mkdirSync(path.dirname(f), { recursive: true });
        fs.writeFileSync(f, "SCENE");
      }
      fs.writeFileSync(request.xl, "xl");
      return { files: written, errors: [], warnings: [] };
    },
    packer: async (_from, outDir, name) => {
      const archive = path.join(outDir, `${name}.archive`);
      fs.writeFileSync(archive, "ARCHIVE");
      return { archive };
    },
    overwrite: true,
  });
  console.log(JSON.stringify({ state: r.state, errors: r.errors, zip: r.zip, folder: r.folder, files: r.files, scenes: r.scenes.map((s) => [s.key, s.left.length, s.notes.length]) }, null, 1));
})();
