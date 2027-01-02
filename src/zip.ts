// A zip file written in memory, for a packed mod (docs/pack.md): plain zip with deflate, no zip64
// (a mod is far under 4 GB and 65,535 files). Node's zlib only; no VS Code, so it is unit tested.
import * as zlib from "node:zlib";

const Table = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

/** The CRC-32 a zip keeps of each file. */
export function crc32(data: Uint8Array): number {
  let c = 0xffffffff;
  for (let i = 0; i < data.length; i++) c = Table[(c ^ data[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

export interface ZipFile {
  /** The path in the zip, with `/`. A folder's own entry ends with `/` and has no data. */
  name: string;
  data?: Uint8Array;
}

/** DOS date and time, as a zip keeps them. */
function dos(d: Date): { time: number; date: number } {
  return { time: (d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1), date: (Math.max(0, d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate() };
}

/** A zip of the files, in the order given. Names are kept as UTF-8. */
export function zip(files: ZipFile[], when = new Date()): Buffer {
  const { time, date } = dos(when);
  const parts: Buffer[] = [];
  const central: Buffer[] = [];
  let offset = 0;
  const seen = new Set<string>();
  for (const f of files) {
    const name = f.name.replace(/\\/g, "/").replace(/^\/+/, "");
    if (!name || /(^|\/)\.\.(\/|$)/.test(name)) throw new Error(`A zip cannot hold the name "${f.name}"`);
    if (seen.has(name.toLowerCase())) throw new Error(`Two files in the zip are named "${name}"`);
    seen.add(name.toLowerCase());
    const raw = Buffer.from(f.data ?? new Uint8Array());
    const packed = raw.length ? zlib.deflateRawSync(raw, { level: 9 }) : raw;
    // A file that deflate does not make smaller is stored as it is.
    const stored = packed.length >= raw.length;
    const body = stored ? raw : packed;
    const nameBytes = Buffer.from(name, "utf8");
    const crc = crc32(raw);
    const head = Buffer.alloc(30);
    head.writeUInt32LE(0x04034b50, 0);
    head.writeUInt16LE(20, 4);
    head.writeUInt16LE(0x0800, 6); // names are UTF-8
    head.writeUInt16LE(stored ? 0 : 8, 8);
    head.writeUInt16LE(time, 10);
    head.writeUInt16LE(date, 12);
    head.writeUInt32LE(crc, 14);
    head.writeUInt32LE(body.length, 18);
    head.writeUInt32LE(raw.length, 22);
    head.writeUInt16LE(nameBytes.length, 26);
    head.writeUInt16LE(0, 28);
    parts.push(head, nameBytes, body);
    const entry = Buffer.alloc(46);
    entry.writeUInt32LE(0x02014b50, 0);
    entry.writeUInt16LE(20, 4);
    entry.writeUInt16LE(20, 6);
    entry.writeUInt16LE(0x0800, 8);
    entry.writeUInt16LE(stored ? 0 : 8, 10);
    entry.writeUInt16LE(time, 12);
    entry.writeUInt16LE(date, 14);
    entry.writeUInt32LE(crc, 16);
    entry.writeUInt32LE(body.length, 20);
    entry.writeUInt32LE(raw.length, 24);
    entry.writeUInt16LE(nameBytes.length, 28);
    entry.writeUInt32LE(name.endsWith("/") ? 0x10 : 0, 38);
    entry.writeUInt32LE(offset, 42);
    central.push(entry, nameBytes);
    offset += head.length + nameBytes.length + body.length;
  }
  const dir = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(files.length, 8);
  end.writeUInt16LE(files.length, 10);
  end.writeUInt32LE(dir.length, 12);
  end.writeUInt32LE(offset, 16);
  return Buffer.concat([...parts, dir, end]);
}
