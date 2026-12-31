// The 3D preview (D3): each actor track's body on its mark, in the pose under the playhead. The
// bodies and animations are .glb files the host exports from the game once and keeps on the PC; the
// page asks for each by a key and loads it from the address in the answer. Which clip plays and
// where an actor stands are src/pose.ts's and src/doc.ts's rules; this file only draws them.
// The way of loading and playing is REDcode's animation view's (its webview/animViewer.ts at 6d62625).
import type { Stage } from "../src/set";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { clone as cloneSkinned } from "three/examples/jsm/utils/SkeletonUtils.js";
import { markOf, type Mark, type SceneDoc, type Track } from "../src/doc";
import { bodies, bodyKey, bodyWant, clipKey, clipWant, clipsNear, poseAt, type BodyWant, type ClipWant } from "../src/pose";
import { lineOf, speakerOf } from "../src/line";
import { cameraAt, cameraTrack, keyViews, moveAt, shotAt, shotFrom, shotLabel, shotOf, type View } from "../src/shot";
import { skyAt, weatherAt, weatherLabel, type SkyLayer, type Tint } from "../src/weather";

/** The host's answer to a `want`. */
export interface Got {
  key: string;
  url?: string;
  notes?: string[];
  error?: string;
}

/** One of the scene's pins (DR3): its title, and metres right and forward of the scene's origin. */
export interface Post {
  title: string;
  x: number;
  y: number;
}

/** One of the set's props (D5a), from the scene's origin, in the game's axes. */
type Prop = Stage["props"][number];
/** One of the set's paths, from the scene's origin, in the game's axes. */
type PathLine = NonNullable<Stage["paths"]>[number];

export interface Preview {
  /** The scene as it is now (or as a drag would leave it), the playhead and the selected track. */
  sync(doc: SceneDoc | null, time: number, selected: string, props?: Prop[], pins?: Post[], view?: Mark, paths?: PathLine[]): void;
  got(m: Got): void;
  frame(): void;
  /** Looks from the scene's viewpoint, at eye height, the way it looks. */
  look(): void;
  /** The view as a viewpoint: where its camera is over the ground, and the way it looks. */
  viewNow(): Mark | undefined;
  /** D6c: the view as a shot would hold it: its place with its height, the way it looks, and its lens. */
  shotNow(): View;
  /** D6c: Through the Camera, on or off: on, the view is the shot under the playhead. Answers what it is now. */
  through(on?: boolean): boolean;
  /**
   * D6c: called when the modder has moved the view with Through the Camera on, with the view as it is
   * now. Answering "keep" leaves the view where it was put until the playhead or the scene changes
   * (`state().kept`), for Key from View; otherwise the next draw puts the camera's view back.
   */
  moved(then: (view: View) => "keep" | void): void;
  /** What the preview has, for tests of the page: bodies standing, files waited for, and the note. */
  state(): { through?: boolean; kept?: boolean; shot?: string; shots?: number; keys?: number; fov?: number; bodies: number; props: number; paths?: number; pins?: number; weather?: string; sky?: { tint: string; share: number }[]; sun?: number; said?: { who: string; text: string }[]; light?: number; view?: Mark; camera?: { at: number[]; to: number[] }; waiting: number; failed: number; note: string; poses: Record<string, Shown> };
}

interface Loaded {
  state: "asked" | "ready" | "failed";
  error?: string;
  /** What was asked for, to ask again. */
  what: { body?: BodyWant; clip?: ClipWant };
  /** Whether it was asked for a second time by itself. */
  retried?: boolean;
  notes: string[];
  scene?: THREE.Object3D;
  clip?: THREE.AnimationClip;
}

/** What a body shows: the clip and the moment, and under a transition the clip mixed in. */
interface Shown {
  clip: string;
  t: number;
  mix?: { method: string; from: string; t: number; share: number };
}

interface Standing {
  key: string;
  group: THREE.Group;
  ring: THREE.Mesh;
  root?: THREE.Object3D;
  mixer?: THREE.AnimationMixer;
  /** The clips playing now, each with its action. */
  actions: Map<THREE.AnimationClip, THREE.AnimationAction>;
  bones: THREE.Bone[];
  /** Inertial: the join the difference was measured for, and the difference, bone by bone. */
  deltaKey: string;
  delta: { q: THREE.Quaternion; p: THREE.Vector3 }[];
  /** What the last offset wrote on each bone, and what the player had set, to take it back. */
  written: { bone: THREE.Bone; q: THREE.Quaternion; p: THREE.Vector3; baseQ: THREE.Quaternion; baseP: THREE.Vector3 }[];
  /** What is shown, for `state`. */
  shows: Shown;
}

/** How far ahead of the playhead clips are loaded, in seconds. */
const Ahead = 3;
const Height = 1.9;

export function mountPreview(stage: HTMLElement, noteEl: HTMLElement, send: (m: { type: "want"; key: string; body?: BodyWant; clip?: ClipWant }) => void): Preview {
  let renderer: THREE.WebGLRenderer;
  try {
    renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  } catch (e) {
    noteEl.textContent = `The 3D preview could not start (${e instanceof Error ? e.message : String(e)}). The timeline works as before.`;
    return { sync: () => undefined, got: () => undefined, frame: () => undefined, look: () => undefined, viewNow: () => undefined, shotNow: () => ({ at: { x: 0, y: -3, z: 1.7 }, yaw: 0, pitch: 0, fov: 50 }), through: () => false, moved: () => undefined, state: () => ({ bodies: 0, props: 0, waiting: 0, failed: 0, note: noteEl.textContent ?? "", poses: {} }) };
  }
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setClearColor(0x000000, 0);
  stage.append(renderer.domElement);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 500);
  camera.position.set(2.4, 1.6, 3.6);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.set(0, 0.9, 0);
  controls.update();
  scene.add(new THREE.HemisphereLight(0xffffff, 0x404040, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 1.4);
  sun.position.set(2, 4, 3);
  scene.add(sun);
  // The ground, a metre a square, and the scene's origin.
  const grid = new THREE.GridHelper(40, 40, 0x3a4660, 0x1c2434);
  scene.add(grid);
  const origin = new THREE.Mesh(new THREE.RingGeometry(0.04, 0.06, 24), new THREE.MeshBasicMaterial({ color: 0xfcee0a, side: THREE.DoubleSide }));
  origin.rotation.x = -Math.PI / 2;
  origin.position.y = 0.002;
  scene.add(origin);

  const bodyMaterial = new THREE.MeshStandardMaterial({ color: 0x9aa3b5, roughness: 0.75, metalness: 0 });
  const ringGeometry = new THREE.RingGeometry(0.3, 0.33, 40);
  const ringMaterial = new THREE.MeshBasicMaterial({ color: 0x4a5670, side: THREE.DoubleSide });
  const ringSelected = new THREE.MeshBasicMaterial({ color: 0x19f3ff, side: THREE.DoubleSide });

  // Drawn only when something changed: an editor's page should not spin the fan while it is still.
  let queued = false;
  const draw = () => {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => {
      queued = false;
      renderer.render(scene, camera);
    });
  };
  controls.addEventListener("change", draw);
  const resize = () => {
    const w = stage.clientWidth || 1;
    const h = stage.clientHeight || 1;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    draw();
  };
  new ResizeObserver(resize).observe(stage);
  resize();

  const loader = new GLTFLoader();
  const files = new Map<string, Loaded>();
  const standing = new Map<string, Standing>();
  let doc: SceneDoc | null = null;
  let time = 0;
  let selected = "";
  // D5a: the set's props, as plain boxes.
  const boxes = new THREE.Group();
  scene.add(boxes);
  const boxMaterial = new THREE.MeshStandardMaterial({ color: 0x566178, roughness: 0.9, metalness: 0, transparent: true, opacity: 0.55 });
  const boxLines = new THREE.LineBasicMaterial({ color: 0x8793ab });
  let boxesKey = "";
  const setProps = (props: Prop[]) => {
    const key = JSON.stringify(props);
    if (key === boxesKey) return;
    boxesKey = key;
    for (const o of [...boxes.children]) {
      boxes.remove(o);
      o.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
    }
    for (const p of props) {
      // The game's x is right, y forward and z up; here y is up and the game's y is -z.
      const g = new THREE.BoxGeometry(Math.max(p.size[0], 0.02), Math.max(p.size[2], 0.02), Math.max(p.size[1], 0.02));
      const holder = new THREE.Group();
      holder.position.set(p.x, p.z, -p.y);
      holder.rotation.y = (p.yaw * Math.PI) / 180;
      const box = new THREE.Mesh(g, boxMaterial);
      box.position.set(p.centre[0], p.centre[2], -p.centre[1]);
      box.add(new THREE.LineSegments(new THREE.EdgesGeometry(g), boxLines));
      holder.add(box);
      boxes.add(holder);
    }
  };
  let shownWeather = "";
  let shownSky: SkyLayer[] = [];
  /** Each tint's colour, and how strong it is at the top and at the bottom of the view. */
  const TintColours: Record<Tint, [number, number, number, number, number]> = {
    rain: [70, 100, 150, 0.42, 0.14],
    storm: [50, 60, 95, 0.55, 0.22],
    fog: [205, 210, 215, 0.34, 0.26],
    cloud: [120, 130, 145, 0.3, 0.08],
    warm: [255, 190, 90, 0.22, 0.05],
    // Heavier and greyer than the sun's, which it was hard to tell from.
    sand: [150, 120, 85, 0.5, 0.26],
    plain: [160, 160, 190, 0.16, 0.04],
  };
  /**
   * The sun's light on the bodies under each tint: its colour and its strength. With no weather it
   * is white at 1.4. A sunny state also shows the sun itself in the sky; every other state hides it.
   */
  const SunLight: Record<Tint, [number, number]> = {
    rain: [0x9fb4d8, 0.7],
    storm: [0x8090b8, 0.45],
    fog: [0xdde2e8, 0.6],
    cloud: [0xc4ccd8, 0.8],
    warm: [0xffe2a8, 2.2],
    sand: [0xb08a58, 0.5],
    plain: [0xffffff, 1.4],
  };
  const NoWeather = new THREE.Color(0xffffff);
  let shownSun = 0;
  let shownSaid: { who: string; text: string }[] = [];
  // The set's paths (EDGEbuilder's), each a cyan line through its points, with a mark at each point.
  const pathLines = new THREE.Group();
  scene.add(pathLines);
  const pathMaterial = new THREE.LineBasicMaterial({ color: 0x19f3ff });
  const pathPointMaterial = new THREE.MeshBasicMaterial({ color: 0x19f3ff });
  let pathsKey = "";
  const setPaths = (paths: PathLine[]) => {
    const key = JSON.stringify(paths);
    if (key === pathsKey) return;
    pathsKey = key;
    for (const o of [...pathLines.children]) {
      pathLines.remove(o);
      o.traverse((x) => (x as THREE.Mesh).geometry?.dispose());
    }
    // The game's x is right, y forward and z up; here y is up and the game's y is -z.
    const here = (p: [number, number, number]) => new THREE.Vector3(p[0], p[2], -p[1]);
    for (const p of paths) {
      if (p.line.length < 2) continue;
      const holder = new THREE.Group();
      holder.name = p.id;
      holder.add(new THREE.Line(new THREE.BufferGeometry().setFromPoints(p.line.map(here)), pathMaterial));
      for (const pt of p.points) {
        // A corner is a small box, a smooth point a small ball.
        const mark = new THREE.Mesh(pt.corner ? new THREE.BoxGeometry(0.09, 0.09, 0.09) : new THREE.SphereGeometry(0.05, 10, 8), pathPointMaterial);
        mark.position.copy(here(pt.at));
        holder.add(mark);
      }
      pathLines.add(holder);
    }
  };
  // DR3: the scene's pins, as thin posts with their titles.
  const posts = new THREE.Group();
  scene.add(posts);
  const postMaterial = new THREE.MeshBasicMaterial({ color: 0xf2e600 });
  let postsKey = "";
  const setPins = (pins: Post[]) => {
    const key = JSON.stringify(pins);
    if (key === postsKey) return;
    postsKey = key;
    for (const o of [...posts.children]) {
      posts.remove(o);
      o.traverse((x) => {
        (x as THREE.Mesh).geometry?.dispose();
        const m = (x as THREE.Sprite).material as THREE.SpriteMaterial | undefined;
        if (x instanceof THREE.Sprite && m) {
          m.map?.dispose();
          m.dispose();
        }
      });
    }
    for (const p of pins) {
      const holder = new THREE.Group();
      // The game's x is right and y forward; here y is up and the game's y is -z.
      holder.position.set(p.x, 0, -p.y);
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.2, 6), postMaterial);
      post.position.y = 1.1;
      holder.add(post);
      const canvas = document.createElement("canvas");
      const c = canvas.getContext("2d");
      if (c) {
        canvas.width = 512;
        canvas.height = 64;
        c.font = "600 34px system-ui, sans-serif";
        c.textAlign = "center";
        c.textBaseline = "middle";
        c.fillStyle = "#f2e600";
        c.fillText(p.title.length > 26 ? `${p.title.slice(0, 25)}…` : p.title, 256, 32);
        const label = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(canvas), transparent: true, depthTest: false }));
        label.scale.set(2, 0.25, 1);
        label.position.y = 2.36;
        holder.add(label);
      }
      posts.add(holder);
    }
  };
  // The viewpoint: where V stands and looks when the scene starts in front of V. A ring on the
  // ground, a post to eye height, and a small frame the way V looks.
  const Eye = 1.7;
  const viewMark = new THREE.Group();
  let viewUpright: THREE.Object3D = new THREE.Group();
  viewMark.visible = false;
  scene.add(viewMark);
  {
    const colour = 0xff5ea0;
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.16, 0.19, 32), new THREE.MeshBasicMaterial({ color: colour, side: THREE.DoubleSide }));
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.003;
    // Forward is -z here. The frame is 0.5 m ahead of the eye.
    const [w, h, d] = [0.28, 0.16, 0.5];
    const eye = [0, Eye, 0];
    const corners = [[-w, Eye + h, -d], [w, Eye + h, -d], [w, Eye - h, -d], [-w, Eye - h, -d]];
    const points: number[] = [0, 0, 0, ...eye];
    corners.forEach((c, n) => points.push(...eye, ...c, ...c, ...corners[(n + 1) % 4]));
    const lines = (p: number[]) => {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(p, 3));
      return new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: colour }));
    };
    viewUpright = lines(points);
    // An arrow on the ground, the way V looks.
    viewMark.add(ring, viewUpright, lines([0, 0.003, -0.19, 0, 0.003, -0.6, 0, 0.003, -0.6, -0.08, 0.003, -0.48, 0, 0.003, -0.6, 0.08, 0.003, -0.48]));
  }
  let viewAt: Mark | undefined;
  /**
   * The mark is not drawn while the view looks from inside it: its frame would lie across the picture.
   * Near it (the view a scene opens with is close behind V), only the ring and the arrow on the
   * ground are drawn, so the post and the frame do not fill the foreground.
   */
  const showView = () => {
    const far = viewAt ? camera.position.distanceTo(new THREE.Vector3(viewAt.x, Eye, -viewAt.y)) : 0;
    viewMark.visible = !!viewAt && far > 0.3;
    viewUpright.visible = far > 2.5;
  };
  controls.addEventListener("change", showView);
  const setView = (view: Mark | undefined) => {
    viewAt = view;
    showView();
    if (!view) return;
    viewMark.position.set(view.x, 0, -view.y);
    viewMark.rotation.y = (view.yaw * Math.PI) / 180;
  };
  /** The modder moved the view: it is theirs now, and new bodies no longer fit it again. */
  let touched = false;
  controls.addEventListener("start", () => (touched = true));

  // D6c: the camera track's shots. Through the Camera off: each is a small camera shape with its
  // frame, the one under the playhead lit. On: the view is the shot under the playhead.
  const FreeFov = 40;
  let throughOn = false;
  let shownShot = "";
  let whenMoved: ((view: View) => "keep" | void) | undefined;
  /** The free view, kept while Through the Camera is on, to go back to. */
  let free: { at: THREE.Vector3; to: THREE.Vector3 } | undefined;
  const shotMarks = new THREE.Group();
  scene.add(shotMarks);
  const shotMaterial = new THREE.LineBasicMaterial({ color: 0x8fa3c8 });
  const shotLit = new THREE.LineBasicMaterial({ color: 0xfcee0a });
  let shotsKey = "";
  // The game's x is right, y forward and z up; here y is up and the game's y is -z.
  const hereOf = (p: { x: number; y: number; z: number }) => new THREE.Vector3(p.x, p.z, -p.y);
  const aheadOf = (v: View) => {
    const yaw = (v.yaw * Math.PI) / 180;
    const pitch = (v.pitch * Math.PI) / 180;
    return new THREE.Vector3(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
  };
  const setShots = () => {
    const track = doc && !throughOn ? cameraTrack(doc) : undefined;
    const lit = doc ? (shotAt(doc, time)?.id ?? "") : "";
    // Each shot's first key, then for a moving shot its later keys (smaller) and the camera's way between them.
    const views: { id: string; view: View; small?: boolean }[] = [];
    const ways: { id: string; line: THREE.Vector3[] }[] = [];
    for (const c of track ? track.clips : []) {
      const s = shotOf(c);
      if (!s) continue;
      const keys = keyViews(doc!, s);
      // A shot that travels a path has many worked-out keys: its start and its end are drawn.
      // So has a shot that follows its clip's camera: its start and the clip's own keys are drawn.
      const follow = shotFrom(c);
      const own = (t: number) => (follow?.keys ?? []).some((k) => Math.abs(k - t) < 0.002);
      keys.forEach((k, n) => (follow?.follows ? n === 0 || own(k.t) : !s.along || n === 0 || n === keys.length - 1) && views.push({ id: n ? `${c.id}#${n}` : c.id, view: k.view, small: n > 0 }));
      if (keys.length > 1) {
        const end = keys[keys.length - 1].t;
        ways.push({ id: `${c.id}~`, line: Array.from({ length: 49 }, (_, n) => hereOf(moveAt(doc!, s, (end * n) / 48).at)) });
      }
    }
    const key = JSON.stringify([views, lit]);
    if (key === shotsKey) return;
    shotsKey = key;
    for (const o of [...shotMarks.children]) {
      shotMarks.remove(o);
      (o as THREE.LineSegments).geometry?.dispose();
    }
    for (const way of ways) {
      const line = new THREE.Line(new THREE.BufferGeometry().setFromPoints(way.line), way.id === `${lit}~` ? shotLit : shotMaterial);
      line.name = way.id;
      shotMarks.add(line);
    }
    for (const { id, view, small } of views) {
      // A pyramid from the camera's place to a frame 0.6 m ahead, as tall as the lens, with a tick on its top edge.
      const d = small ? 0.35 : 0.6;
      const h = Math.tan((view.fov * Math.PI) / 360) * d;
      const w = (h * 16) / 9;
      const corners = [[-w, h, -d], [w, h, -d], [w, -h, -d], [-w, -h, -d]];
      const pts: number[] = [];
      corners.forEach((c, n) => pts.push(0, 0, 0, ...c, ...c, ...corners[(n + 1) % 4]));
      pts.push(-w * 0.3, h, -d, 0, h * 1.35, -d, 0, h * 1.35, -d, w * 0.3, h, -d);
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.Float32BufferAttribute(pts, 3));
      const mark = new THREE.LineSegments(g, id.split("#")[0] === lit ? shotLit : shotMaterial);
      mark.name = id;
      mark.position.copy(hereOf(view.at));
      mark.rotation.set((view.pitch * Math.PI) / 180, (view.yaw * Math.PI) / 180, 0, "YXZ");
      shotMarks.add(mark);
    }
    showShots();
  };
  /** A shot's shape is not drawn while the view looks from inside it (a shot just made from the view): its frame would lie across the picture. */
  const showShots = () => {
    for (const mark of shotMarks.children) mark.visible = mark.name.endsWith("~") || camera.position.distanceTo(mark.position) > 0.3;
  };
  controls.addEventListener("change", showShots);
  /** The view as a shot would hold it. */
  const shotNow = (): View => {
    const d = controls.target.clone().sub(camera.position);
    const flat = Math.hypot(d.x, d.z);
    const r = (n: number, k: number) => Math.round(n * k) / k;
    const yaw = flat < 1e-6 ? 0 : (((Math.atan2(-d.x, -d.z) * 180) / Math.PI) % 360 + 360) % 360;
    return { at: { x: r(camera.position.x, 1000), y: r(-camera.position.z, 1000), z: r(camera.position.y, 1000) }, yaw: r(yaw, 10) % 360, pitch: r((Math.atan2(d.y, flat) * 180) / Math.PI, 10), fov: r(camera.fov, 10) };
  };
  const lens = (vertical: number) => {
    if (Math.abs(camera.fov - vertical) < 1e-4) return;
    camera.fov = vertical;
    camera.updateProjectionMatrix();
  };
  /** Puts the view where a shot's is. */
  const seeFrom = (v: View) => {
    camera.position.copy(hereOf(v.at));
    controls.target.copy(camera.position).addScaledVector(aheadOf(v), 3);
    lens(v.fov);
    controls.update();
    showView();
  };
  // With Through the Camera on, a move of the view by hand is told to the page when it ends: it
  // changes the selected shot, or the view goes back at the next draw.
  let moving = false;
  /**
   * A view the modder moved to with Through the Camera on, and that the page asked to keep: it stays
   * until the playhead or the scene changes, so Key from View or Shot from View can take it.
   */
  let kept: { doc: SceneDoc | null; time: number } | undefined;
  controls.addEventListener("start", () => (moving = true));
  controls.addEventListener("end", () => {
    moving = false;
    if (!throughOn) return;
    kept = whenMoved?.(shotNow()) === "keep" ? { doc, time } : undefined;
    if (kept) apply();
  });
  let retryTimer = 0;

  /** Asks again for every file that failed: the bridge may be there now. */
  function retry(auto = false) {
    for (const [key, f] of files) {
      if (f.state !== "failed" || (auto && f.retried)) continue;
      f.state = "asked";
      f.error = undefined;
      f.retried = true;
      send({ type: "want", key, ...f.what });
    }
    apply();
  }

  /** Asks the host for a file once; the answer comes to `got`. */
  function want(key: string, what: { body?: BodyWant; clip?: ClipWant }): Loaded {
    let f = files.get(key);
    if (!f) {
      f = { state: "asked", notes: [], what };
      files.set(key, f);
      send({ type: "want", key, ...what });
    }
    return f;
  }

  async function got(m: Got): Promise<void> {
    const f = files.get(m.key);
    if (!f || f.state === "ready") return;
    try {
      if (m.error || !m.url) throw new Error(m.error ?? "the host gave no file");
      const response = await fetch(m.url);
      if (!response.ok) throw new Error(`the file could not be loaded (${response.status})`);
      const gltf = await loader.parseAsync(await response.arrayBuffer(), "");
      f.notes = m.notes ?? [];
      if (m.key.startsWith("a|") || m.key.startsWith("m|")) {
        f.clip = gltf.animations[0];
        if (!f.clip) throw new Error("the file holds no animation");
      } else {
        // Exported without materials: one plain material, and no culling by the rest pose's bounds.
        gltf.scene.traverse((o) => {
          const mesh = o as THREE.Mesh;
          if (!mesh.isMesh) return;
          mesh.material = bodyMaterial;
          mesh.frustumCulled = false;
        });
        f.scene = gltf.scene;
      }
      f.state = "ready";
    } catch (e) {
      f.state = "failed";
      f.error = e instanceof Error ? e.message : String(e);
      // Once more by itself after a moment: a bridge that was starting is up by then. After that, Frame asks again.
      if (!f.retried) {
        clearTimeout(retryTimer);
        retryTimer = window.setTimeout(() => retry(true), 5000);
      }
    }
    apply();
    // Each new body fits the view again, until the modder moves it.
    if (f.scene && !touched && !throughOn) frame();
  }

  function remove(id: string) {
    const s = standing.get(id);
    if (!s) return;
    undo(s);
    s.mixer?.stopAllAction();
    scene.remove(s.group);
    standing.delete(id);
  }

  /** Puts a track's body in the scene when its file is there; each track gets its own copy. */
  function stand(track: Track, key: string, file: Loaded): Standing {
    let s = standing.get(track.id);
    if (s && s.key !== key) {
      remove(track.id);
      s = undefined;
    }
    if (!s) {
      const group = new THREE.Group();
      const ring = new THREE.Mesh(ringGeometry, ringMaterial);
      ring.rotation.x = -Math.PI / 2;
      ring.position.y = 0.003;
      group.add(ring);
      scene.add(group);
      s = { key, group, ring, actions: new Map(), bones: [], deltaKey: "", delta: [], written: [], shows: { clip: "", t: 0 } };
      standing.set(track.id, s);
    }
    if (!s.root && file.scene) {
      s.root = cloneSkinned(file.scene);
      s.group.add(s.root);
      s.mixer = new THREE.AnimationMixer(s.root);
      s.root.traverse((o) => {
        if ((o as THREE.Bone).isBone) s!.bones.push(o as THREE.Bone);
      });
    }
    return s;
  }

  /** One clip at a moment, with its weight in the mix. */
  interface Part {
    clip: THREE.AnimationClip;
    t: number;
    weight: number;
  }

  /**
   * A second copy of a clip, for when both sides of a transition are the same animation: the player
   * keeps one moment for each clip, so the two sides need a clip each.
   */
  const twins = new Map<THREE.AnimationClip, THREE.AnimationClip>();
  const twin = (clip: THREE.AnimationClip) => twins.get(clip) ?? (twins.set(clip, clip.clone()), twins.get(clip)!);

  /** Takes back what `offset` added, so the player finds the bones as it left them. */
  function undo(s: Standing) {
    for (const w of s.written) {
      if (w.bone.quaternion.equals(w.q)) w.bone.quaternion.copy(w.baseQ);
      if (w.bone.position.equals(w.p)) w.bone.position.copy(w.baseP);
    }
    s.written = [];
  }

  /** Plays the parts given and nothing else, each at its moment and weight. */
  function play(s: Standing, parts: Part[]) {
    if (!s.mixer) return;
    undo(s);
    for (const [clip, action] of s.actions)
      if (!parts.some((p) => p.clip === clip)) {
        // Stopping an action puts the bones back as the body was made.
        action.stop();
        s.actions.delete(clip);
      }
    for (const part of parts) {
      let action = s.actions.get(part.clip);
      if (!action) {
        action = s.mixer.clipAction(part.clip);
        action.play();
        action.paused = true;
        s.actions.set(part.clip, action);
      }
      action.time = Math.min(Math.max(part.t, 0), part.clip.duration);
      action.setEffectiveWeight(part.weight);
    }
    s.mixer.update(0);
  }

  /**
   * Inertial: the difference between A's pose and B's pose at the moment B started, bone by bone,
   * of which `share` is added on top of the pose the player just set. Kept for each join.
   */
  function offset(s: Standing, key: string, a: Part, b: Part, share: number, now: Part) {
    if (!s.bones.length) return;
    if (s.deltaKey !== key) {
      play(s, [{ ...a, weight: 1 }]);
      const poseA = s.bones.map((bone) => ({ q: bone.quaternion.clone(), p: bone.position.clone() }));
      play(s, [{ ...b, weight: 1 }]);
      s.delta = s.bones.map((bone, n) => ({ q: bone.quaternion.clone().invert().multiply(poseA[n].q), p: poseA[n].p.clone().sub(bone.position) }));
      s.deltaKey = key;
    }
    play(s, [now]);
    const none = new THREE.Quaternion();
    s.bones.forEach((bone, n) => {
      const d = s.delta[n];
      const baseQ = bone.quaternion.clone();
      const baseP = bone.position.clone();
      bone.quaternion.multiply(none.clone().slerp(d.q, share));
      bone.position.addScaledVector(d.p, share);
      s.written.push({ bone, q: bone.quaternion.clone(), p: bone.position.clone(), baseQ, baseP });
    });
  }

  /** Everything the scene asks for at this time: bodies on their marks, in their poses, and the note. */
  function apply() {
    const lines: string[] = [];
    /** What could not be loaded, by reason: one reason is said once, however many files it stopped. */
    const failed = new Map<string, string[]>();
    const fail = (reason: string | undefined, what: string) => failed.set(reason ?? "", [...(failed.get(reason ?? "") ?? []), what]);
    let loading = 0;
    const tracks = doc ? bodies(doc) : [];
    for (const id of [...standing.keys()]) if (!tracks.some((t) => t.id === id)) remove(id);
    for (const track of tracks) {
      const who = track.actor?.name ?? track.name;
      const w = bodyWant(track.actor);
      if (!w) {
        remove(track.id);
        lines.push(`${who}: the body is not known yet. Choose the actor again with the game's files there`);
        continue;
      }
      const key = bodyKey(w);
      const file = want(key, { body: w });
      const s = stand(track, key, file);
      const mark = markOf(doc!, track.id);
      // The game's x is to the right and its y is forward; the files have y up and the game's y as -z.
      s.group.position.set(mark.x, 0, -mark.y);
      s.group.rotation.y = (mark.yaw * Math.PI) / 180;
      s.ring.material = track.id === selected ? ringSelected : ringMaterial;
      if (file.state === "asked") loading++;
      if (file.state === "failed") fail(file.error, `${who}'s body`);
      if (track.actor?.player && file.state === "ready") lines.push("V: the game's base body, without a head, stands in for your V");

      const pose = poseAt(track, time);
      for (const c of clipsNear(track, time, Ahead)) want(clipKey(c), { clip: c });
      if (pose.passed) lines.push(`${who}: "${pose.passed.name ?? (pose.passed.anim as { name?: string }).name}" is passed over (made for another rig)`);
      const cw = pose.play && clipWant(pose.play.anim);
      if (!cw) {
        play(s, []);
        s.shows = { clip: "", t: 0 };
        continue;
      }
      const clip = files.get(clipKey(cw));
      if (clip?.state === "failed") fail(clip.error, `"${cw.name}"`);
      else if (clip?.state !== "ready") loading++;
      // Not here yet: the body keeps the pose it has.
      if (clip?.state !== "ready" || !clip.clip) continue;
      const b: Part = { clip: clip.clip, t: pose.t, weight: 1 };
      // Under a transition the first clip is mixed in, when it is here too.
      const mw = pose.mix && clipWant(pose.mix.play.anim);
      const other = mw && files.get(clipKey(mw));
      if (!pose.mix || !mw || other?.state !== "ready" || !other.clip) {
        if (other?.state === "failed") fail(other.error, `"${mw!.name}"`);
        play(s, [b]);
        s.shows = { clip: cw.name, t: pose.t };
        continue;
      }
      const first = other.clip === clip.clip ? twin(other.clip) : other.clip;
      if (pose.mix.method === "blend") play(s, [{ ...b, weight: 1 - pose.mix.share }, { clip: first, t: pose.mix.t, weight: pose.mix.share }]);
      else offset(s, `${pose.mix.transition.id}|${clipKey(mw)}|${pose.mix.t.toFixed(4)}|${clipKey(cw)}|${pose.mix.start.toFixed(4)}`, { clip: first, t: pose.mix.t, weight: 1 }, { clip: clip.clip, t: pose.mix.start, weight: 1 }, pose.mix.share, b);
      s.shows = { clip: cw.name, t: pose.t, mix: { method: pose.mix.method, from: mw.name, t: pose.mix.t, share: pose.mix.share } };
    }
    for (const [reason, what] of failed) lines.unshift(`Not loaded: ${what.length > 3 ? `${what.slice(0, 3).join(", ")} and ${what.length - 3} more` : what.join(", ")}. ${reason.replace(/[.\s]+$/, "")}. Frame tries again`);
    if (loading) lines.unshift(`Loading ${loading} file${loading === 1 ? "" : "s"} from the game…`);
    if (doc && !tracks.length) lines.push(doc.tracks.some((t) => t.kind === "actor") ? "Choose an actor on an actor track, and its body stands here." : "Add an actor track and choose an actor, and its body stands here.");
    // D6a: the weather the lane holds at this moment. No rain or fog is drawn: a name and a tint,
    // which comes in over the clip's blend and goes out after its end (src/weather.ts, skyAt).
    const sky = doc ? weatherAt(doc, time) : undefined;
    shownSky = doc ? skyAt(doc, time) : [];
    const most = [...shownSky].sort((a, b) => b.share - a.share)[0];
    stage.dataset.weather = most?.tint ?? "";
    // The sun shows as far as a sunny state is in, and the light on the bodies goes with each state.
    shownSun = Math.round(Math.min(1, shownSky.reduce((n, l) => n + (l.tint === "warm" ? l.share : 0), 0)) * 1000) / 1000;
    const light = NoWeather.clone();
    let strength = 1.4;
    for (const l of shownSky) {
      const [colour, power] = SunLight[l.tint];
      light.lerp(new THREE.Color(colour), l.share);
      strength += (power - strength) * l.share;
    }
    sun.color.copy(light);
    sun.intensity = strength;
    const disc = shownSun > 0.005 ? [`radial-gradient(circle at 80% 16%, rgba(255, 248, 215, ${(0.95 * shownSun).toFixed(3)}) 0, rgba(255, 236, 170, ${(0.9 * shownSun).toFixed(3)}) 3.5%, rgba(255, 205, 110, ${(0.35 * shownSun).toFixed(3)}) 7%, rgba(255, 200, 110, 0) 24%)`] : [];
    stage.style.background = [...disc, ...shownSky.map((l) => { const [r, g, b, top, low] = TintColours[l.tint]; return `linear-gradient(rgba(${r}, ${g}, ${b}, ${(top * l.share).toFixed(3)}), rgba(${r}, ${g}, ${b}, ${(low * l.share).toFixed(3)}))`; })].join(", ");
    shownWeather = sky ? weatherLabel(sky.state) : "";
    const under = sky ? shownSky.find((l) => l.state === sky.state) : undefined;
    if (sky) lines.unshift(`Weather: ${shownWeather}${under && under.share < 0.995 ? ", coming in" : ""}`);
    else if (shownSky.length) lines.unshift(`Weather: ${weatherLabel(shownSky[shownSky.length - 1].state)}, going back`);
    // Lines (LN2): the words of each line under the playhead, with who says them, first in the view's line.
    shownSaid = [];
    if (doc)
      for (const lane of doc.tracks) {
        if (lane.kind !== "line" || lane.mute) continue;
        const said = lane.clips.find((c) => time >= c.start - 1e-6 && time < c.start + c.length);
        const l = said && lineOf(said);
        if (!l) continue;
        const who = speakerOf(doc, lane);
        shownSaid.push({ who: who?.actor?.name ?? who?.name ?? "Nobody", text: l.text ?? "(a line with no words)" });
      }
    lines.unshift(...shownSaid.map((s) => `${s.who}: "${s.text}"`));
    // D6c: the shots as camera shapes, or the view through the shot under the playhead.
    setShots();
    shownShot = doc ? (shotAt(doc, time)?.id ?? "") : "";
    if (doc && throughOn) {
      const cam = cameraAt(doc, time);
      // A view kept for a key stays while the playhead and the scene are as they were.
      if (kept && (kept.doc !== doc || kept.time !== time)) kept = undefined;
      // Not while the modder is moving the view: that move may become the shot's.
      if (cam && !moving && !kept) seeFrom(cam);
      const track = cameraTrack(doc);
      const clip = cam?.clip ? track?.clips.find((c) => c.id === cam.clip) : undefined;
      if (kept) lines.unshift("The view is yours here: Key from View keys it at the playhead, Shot from View makes it the shot's own place. Moving the playhead puts the camera's view back");
      else lines.unshift(clip ? `Camera: ${shotLabel(track!, clip, cam!.fov)}${(shotOf(clip)?.keys ?? []).some((k) => k.t > time - clip.start + 1e-6) ? ", moving" : ""}${cam!.gliding !== undefined ? ", gliding in" : ""}` : cam ? "Camera: V's own view, from the viewpoint" : "Camera: V's own view (where V stands is not known for this scene)");
    }
    noteEl.textContent = lines.join("  ·  ");
    noteEl.title = [...lines, ...new Set(tracks.flatMap((t) => { const w = bodyWant(t.actor); return w ? (files.get(bodyKey(w))?.notes ?? []).map((n) => `${t.actor?.name ?? t.name}: ${n}`) : []; }))].join("\n");
    draw();
  }

  function frame() {
    // Through the Camera, the view is the shot's.
    if (throughOn) return draw();
    const box = new THREE.Box3();
    for (const s of standing.values()) {
      // Room for arms out and for a clip that lies down.
      box.expandByPoint(new THREE.Vector3(s.group.position.x - 0.9, -0.1, s.group.position.z - 0.9));
      box.expandByPoint(new THREE.Vector3(s.group.position.x + 0.9, Height, s.group.position.z + 0.9));
    }
    // The set's props are part of the picture.
    if (boxes.children.length) box.union(new THREE.Box3().setFromObject(boxes));
    // So are the camera's shots and their ways.
    if (shotMarks.children.length) box.union(new THREE.Box3().setFromObject(shotMarks));
    if (box.isEmpty()) box.set(new THREE.Vector3(-0.5, 0, -0.5), new THREE.Vector3(0.5, Height, 0.5));
    const centre = box.getCenter(new THREE.Vector3());
    const radius = box.getBoundingSphere(new THREE.Sphere()).radius;
    const fov = (Math.min(camera.fov, camera.fov * camera.aspect) * Math.PI) / 360;
    // A little inside the sphere: bodies are tall and thin, and the corners of their box are empty.
    const distance = (radius * 0.8) / Math.sin(Math.max(fov, 0.1));
    camera.position.copy(centre).add(new THREE.Vector3(0.45, 0.25, 1).normalize().multiplyScalar(distance));
    controls.target.copy(centre);
    controls.update();
    draw();
  }

  return {
    sync(next, t, sel, props, pins, view, paths) {
      setProps(next ? (props ?? []) : []);
      setPaths(next ? (paths ?? []) : []);
      setPins(next ? (pins ?? []) : []);
      setView(next ? view : undefined);
      doc = next;
      time = t;
      selected = sel;
      apply();
    },
    got: (m) => void got(m),
    frame() {
      retry();
      frame();
    },
    shotNow,
    through(on) {
      if (on === undefined || on === throughOn) return throughOn;
      if (on) free = { at: camera.position.clone(), to: controls.target.clone() };
      throughOn = on;
      kept = undefined;
      if (!on) {
        if (free) {
          camera.position.copy(free.at);
          controls.target.copy(free.to);
        }
        lens(FreeFov);
        controls.update();
        showView();
      }
      touched = true;
      apply();
      return throughOn;
    },
    moved(then) {
      whenMoved = then;
    },
    look() {
      if (!viewAt || throughOn) return;
      const r = (viewAt.yaw * Math.PI) / 180;
      camera.position.set(viewAt.x, Eye, -viewAt.y);
      controls.target.set(viewAt.x - Math.sin(r) * 3, Eye, -viewAt.y - Math.cos(r) * 3);
      touched = true;
      controls.update();
      showView();
      draw();
    },
    viewNow() {
      const dx = controls.target.x - camera.position.x;
      const dz = controls.target.z - camera.position.z;
      if (Math.hypot(dx, dz) < 1e-4) return undefined;
      const yaw = (((Math.atan2(-dx, -dz) * 180) / Math.PI) % 360 + 360) % 360;
      return { x: Math.round(camera.position.x * 100) / 100, y: Math.round(-camera.position.z * 100) / 100, yaw: Math.round(yaw) % 360 };
    },
    state: () => ({
      ...(viewAt ? { view: viewAt } : {}),
      kept: !!kept,
      camera: { at: camera.position.toArray().map((n) => Math.round(n * 1000) / 1000), to: controls.target.toArray().map((n) => Math.round(n * 1000) / 1000) },
      through: throughOn,
      shot: shownShot,
      shots: shotMarks.children.filter((m) => !/[#~]/.test(m.name)).length,
      keys: shotMarks.children.filter((m) => m.name.includes("#")).length,
      fov: Math.round(camera.fov * 10) / 10,
      bodies: [...standing.values()].filter((s) => s.root).length,
      props: boxes.children.length,
      paths: pathLines.children.length,
      pins: posts.children.length,
      weather: shownWeather,
      sky: shownSky.map((l) => ({ tint: l.tint, share: l.share })),
      sun: shownSun,
      said: shownSaid,
      light: Math.round(sun.intensity * 100) / 100,
      waiting: [...files.values()].filter((f) => f.state === "asked").length,
      failed: [...files.values()].filter((f) => f.state === "failed").length,
      note: noteEl.textContent ?? "",
      poses: Object.fromEntries([...standing].map(([id, s]) => [id, s.shows])),
    }),
  };
}
