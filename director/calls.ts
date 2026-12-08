// What the game app's service offers (service.mjs passes each call here with who called):
// EDGEdirector in VS Code through REDnode's editor channel, or another package. A play goes
// through the stage manager, so the window shows it as it shows its own. Bundled into mod.mjs and
// into the stand-in, which answers the same calls with no game. docs/play-through-rednode.md.
import type { PlayNow } from "./protocol";
import type { PlayerLike, Stage } from "./stage";

/** REDnode's `service.caller()`: a tool on the player's PC, another package, or an assistant. */
export interface Caller {
  editor?: string;
  id?: string;
  name?: string;
  assistant?: string;
}

export interface Calls {
  hello(): { app: string; version: string };
  play(request: unknown, caller?: Caller): Promise<PlayNow>;
  stop(caller?: Caller): Promise<PlayNow>;
  state(): PlayNow;
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

export function callsOf(stage: Stage, player: PlayerLike, version: string): Calls {
  return {
    hello: () => ({ app: "edgedirector", version }),
    async play(request, caller) {
      const r = request as { id?: string; sheet?: unknown } | undefined;
      if (!r || typeof r !== "object" || !r.sheet) throw new Error("play takes a request with EDGEdirector's cue sheet: { id, sheet, stage?, sounds?, file? }");
      const id = r.id ?? `call${Date.now().toString(36)}`;
      const asked = { ...r, id, do: "play" };
      await stage.fromEditor(asked, caller);
      // The play before it is stopped first: the answer is this play's first state, not the old one's last.
      for (let i = 0; i < 150 && player.state().id !== id; i++) await sleep(20);
      return player.state();
    },
    async stop(caller) {
      await stage.fromEditor({ do: "stop" }, caller);
      return player.state();
    },
    state: () => player.state(),
  };
}
