// The scene's cameras in the game (D6c), for play.mjs's `deps.cameras`. The route is the camera
// spike's (spikes/camera-spike, the owner's Test J, answered on 2026-12-28): a bare entity with a
// `gameCameraComponent`, `world.move` to place and turn it, the component's `SetFOV` and
// `Activate(blend, false)`, and V's own first person camera activated to give the view back.
// REDnode's `api`, `game` and `world` are handed in, so nothing here imports `rednode`.

/** A bare entity from the game's own files: the one EDGEbuilder's camera uses. */
const Empty = "base\\gameplay\\loot\\containers\\common_suitcases\\appearances\\suitcase_small_placeholder.ent";

// REDnode's handles are remote objects: every call is a promise.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
type Remote = any;

export interface Camera {
  id: unknown;
  component: Remote;
}

export interface Vec {
  x: number;
  y: number;
  z: number;
}

/**
 * A turn about the vertical axis (0 faces +Y, as `world.spawn`'s yaw), then a pitch about the
 * camera's own side axis: up above 0. The spike's tilt, which looked down for a negative pitch.
 */
export function turn(yaw: number, pitch: number) {
  const y = (yaw * Math.PI) / 360;
  const p = (pitch * Math.PI) / 360;
  return { i: Math.cos(y) * Math.sin(p), j: Math.sin(y) * Math.sin(p), k: Math.sin(y) * Math.cos(p), r: Math.cos(y) * Math.cos(p) };
}

export function camerasOf(rn: { api: Remote; game: Remote; world: Remote }) {
  const { api, game, world } = rn;
  return {
    /** A camera at a place, off. */
    async make(name: string, position: Vec): Promise<Camera> {
      const component = await api.$new("gameCameraComponent", { name });
      const { id, entity } = await world.spawn({ template: Empty, position, yaw: 0, components: [component], alwaysSpawned: true, tags: ["edgedirector-camera"] });
      const found = entity ? await entity.FindComponentByName(name) : null;
      return { id, component: found ?? component };
    },
    /** Puts a camera somewhere, looking a way, with a lens. */
    async aim(cam: Camera, position: Vec, yaw: number, pitch: number, fov: number): Promise<void> {
      await cam.component.SetFOV(fov);
      const ok = await world.move(cam.id, position, turn(yaw, pitch));
      if (!ok) throw new Error("the camera could not be moved");
    },
    /** Moving shots: one step of a camera on the move, with no lens call. */
    async put(cam: Camera, position: Vec, yaw: number, pitch: number): Promise<void> {
      await world.move(cam.id, position, turn(yaw, pitch));
    },
    async lens(cam: Camera, fov: number): Promise<void> {
      await cam.component.SetFOV(fov);
    },
    /** Gives a camera the view: at once, or over `blend` seconds from the view before. */
    async on(cam: Camera, blend: number): Promise<void> {
      await cam.component.Activate(blend, false);
    },
    /** Gives the view back to V. */
    async toV(blend: number): Promise<void> {
      const v = await api.GetPlayer(game.instance);
      const fpp = v ? await v.GetFPPCameraComponent() : null;
      if (!fpp) throw new Error("V's own camera was not found");
      await fpp.Activate(blend, false);
    },
    async off(cam: Camera): Promise<void> {
      await cam.component.Deactivate(0, false);
    },
    async remove(cam: Camera): Promise<boolean> {
      return !!(await world.remove(cam.id));
    },
  };
}
