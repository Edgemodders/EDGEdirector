// Types for inbox.mjs.
export function playDir(): string;
export function put(dir: string, name: string, value: unknown): void;
export function heartbeat(version: string, dir?: string): () => void;
