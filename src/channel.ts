// REDnode's editor channel, as the extension uses it for Play in Game (docs/play-through-rednode.md):
// a call to a function of the game app's service file, after the player's Allow in the game.
// While REDnode runs it writes %LOCALAPPDATA%\REDnode\editor.json with its port and a token made
// new each run; only the player's own programs can read that file, and the channel listens on
// 127.0.0.1 only. Every refusal is turned into one of a few named reasons, so the extension can
// say which it was. No VS Code in here. REDnode's docs/overlay-apps.md, "Editor tools: the editor channel".
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

/** How the extension names itself to REDnode: the player sees it in the Editor request window. */
export const Editor = "EDGEdirector";

/** The REDnode whose channel can call a package's service (#48). */
export const RednodeNeeded = "0.70.0";

/**
 * Why a call got no answer:
 * `noRednode` REDnode is not running (no game, or the channel is switched off);
 * `noGame` REDnode runs and the game is not linked to it yet;
 * `noApp` REDnode has no such package running, or it offers no service;
 * `denied` the player said no in the game: it holds until REDnode is started again;
 * `noAnswer` nobody answered REDnode's request window in time: nothing is stored, and the next call asks again;
 * `failed` the function is not there, threw, or took too long: `message` has the words.
 */
export type Refusal = "noRednode" | "noGame" | "noApp" | "denied" | "noAnswer" | "failed";

export class ChannelError extends Error {
  constructor(
    readonly reason: Refusal,
    message: string,
    /** The HTTP status, when REDnode answered. */
    readonly status?: number,
  ) {
    super(message);
    this.name = "ChannelError";
  }
}

export interface ChannelOptions {
  /** REDnode's editor.json; the real one when left out. */
  file?: string;
  /** How long a call may take, in milliseconds. */
  timeout?: number;
}

/** REDnode's own file: its port and this run's token. */
export function channelFile(): string {
  const local = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
  return path.join(local, "REDnode", "editor.json");
}

interface Door {
  port: number;
  token: string;
}

const running = (pid: unknown): boolean => {
  if (typeof pid !== "number") return true;
  try {
    process.kill(pid, 0);
    return true;
  } catch (e) {
    // No right to signal it still means it runs.
    return (e as NodeJS.ErrnoException).code === "EPERM";
  }
};

function door(file: string): Door {
  let read: { port?: unknown; token?: unknown; pid?: unknown };
  try {
    read = JSON.parse(fs.readFileSync(file, "utf8"));
  } catch {
    throw new ChannelError("noRednode", "REDnode is not running");
  }
  // When the game ends, Windows ends REDnode at once and the file stays behind.
  if (typeof read.port !== "number" || typeof read.token !== "string" || !running(read.pid)) throw new ChannelError("noRednode", "REDnode is not running");
  return { port: read.port, token: read.token };
}

async function ask(method: "GET" | "POST", call: string, body: unknown, options: ChannelOptions, timeout: number): Promise<Record<string, unknown>> {
  const { port, token } = door(options.file ?? channelFile());
  let res: Response;
  try {
    res = await fetch(`http://127.0.0.1:${port}/editor/${call}`, {
      method,
      headers: { authorization: `Bearer ${token}`, ...(method === "POST" ? { "content-type": "application/json" } : {}) },
      ...(method === "POST" ? { body: JSON.stringify(body) } : {}),
      signal: AbortSignal.timeout(options.timeout ?? timeout),
    });
  } catch (e) {
    if ((e as Error).name === "TimeoutError" || (e as Error).name === "AbortError") throw new ChannelError("failed", "REDnode did not answer in time");
    // A refused connection: the file is left from a game that has ended.
    throw new ChannelError("noRednode", "REDnode is not running");
  }
  let answer: Record<string, unknown> = {};
  try {
    answer = (await res.json()) as Record<string, unknown>;
  } catch {
    // An answer with no body is told by its status below.
  }
  if (res.ok && answer.ok !== false) return answer;
  const said = typeof answer.reason === "string" && answer.reason ? answer.reason : `REDnode answered ${res.status}`;
  // A token that does not fit: the file is another run's.
  if (res.status === 401) throw new ChannelError("noRednode", "REDnode is not running", 401);
  if (res.status === 409) throw new ChannelError("noGame", said, 409);
  if (res.status === 404) throw new ChannelError("noApp", said, 404);
  // A request window nobody answered: 408 from REDnode 0.105.3 on (after 280 s; the request stays up in the game for 15 minutes,
  // and an Allow given later is kept for the next call). Before that it was a 403 whose words start "No answer". Only a Deny holds.
  if (res.status === 408) throw new ChannelError("noAnswer", said, 408);
  if (res.status === 403) throw new ChannelError(/^no answer/i.test(said) ? "noAnswer" : "denied", said, 403);
  throw new ChannelError("failed", said, res.status);
}

/** REDnode's version, and whether the game is linked to it. Throws `noRednode` when it is not running. */
export async function info(options: ChannelOptions = {}): Promise<{ version: string; connected: boolean }> {
  const a = await ask("GET", "info", undefined, options, 3000);
  return { version: String(a.version ?? "0"), connected: a.connected === true };
}

/** The largest call REDnode takes. */
export const MaxCall = 2 * 1024 * 1024;

/**
 * Calls a function of a package's service file and answers what it returned. The first call from
 * this tool to a package waits for the player's Allow in the game (up to 5 minutes, REDnode's own
 * wait), so the default time is long.
 */
export async function call<T = unknown>(pkg: string, fn: string, args: unknown[] = [], options: ChannelOptions = {}): Promise<T> {
  const body = { editor: Editor, package: pkg, call: fn, args };
  const size = Buffer.byteLength(JSON.stringify(body));
  if (size > MaxCall) throw new ChannelError("failed", `It is too large to send to the game (${(size / 1024 / 1024).toFixed(1)} MB; REDnode takes 2 MB)`);
  const a = await ask("POST", "service.call", body, options, 6 * 60 * 1000);
  return a.result as T;
}
