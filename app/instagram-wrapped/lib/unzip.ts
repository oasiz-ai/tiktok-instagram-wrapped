
const EOCD_SIGNATURE = 0x06054b50;
const CENTRAL_SIGNATURE = 0x02014b50;
const LOCAL_SIGNATURE = 0x04034b50;

type Entry = { name: string; method: number; compressedSize: number; localOffset: number };

function findEndOfCentralDirectory(view: DataView): number {
  const stop = Math.max(0, view.byteLength - 22 - 65535);
  for (let at = view.byteLength - 22; at >= stop; at -= 1) {
    if (view.getUint32(at, true) === EOCD_SIGNATURE) return at;
  }
  throw new Error("This file isn't a ZIP we can read.");
}

function listEntries(buffer: ArrayBuffer): Entry[] {
  const view = new DataView(buffer);
  const eocd = findEndOfCentralDirectory(view);
  const count = view.getUint16(eocd + 10, true);
  let at = view.getUint32(eocd + 16, true);
  const decoder = new TextDecoder();
  const entries: Entry[] = [];
  for (let index = 0; index < count; index += 1) {
    if (view.getUint32(at, true) !== CENTRAL_SIGNATURE) break;
    const method = view.getUint16(at + 10, true);
    const compressedSize = view.getUint32(at + 20, true);
    const nameLength = view.getUint16(at + 28, true);
    const extraLength = view.getUint16(at + 30, true);
    const commentLength = view.getUint16(at + 32, true);
    const localOffset = view.getUint32(at + 42, true);
    const name = decoder.decode(new Uint8Array(buffer, at + 46, nameLength));
    entries.push({ name, method, compressedSize, localOffset });
    at += 46 + nameLength + extraLength + commentLength;
  }
  return entries;
}

async function inflate(bytes: Uint8Array<ArrayBuffer>): Promise<ArrayBuffer> {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
  return new Response(stream).arrayBuffer();
}

async function readEntry(buffer: ArrayBuffer, entry: Entry): Promise<string> {
  const view = new DataView(buffer);
  if (view.getUint32(entry.localOffset, true) !== LOCAL_SIGNATURE) throw new Error("The ZIP looks damaged.");
  const nameLength = view.getUint16(entry.localOffset + 26, true);
  const extraLength = view.getUint16(entry.localOffset + 28, true);
  const start = entry.localOffset + 30 + nameLength + extraLength;
  const bytes = new Uint8Array(buffer, start, entry.compressedSize);
  if (entry.method === 0) return new TextDecoder().decode(bytes);
  if (entry.method === 8) return new TextDecoder().decode(await inflate(bytes));
  throw new Error("This ZIP uses a compression we can't open.");
}

export async function readJsonFiles(buffer: ArrayBuffer, keep: (name: string) => boolean): Promise<Map<string, string>> {
  const files = new Map<string, string>();
  for (const entry of listEntries(buffer)) {
    const name = entry.name.replace(/\\/g, "/");
    if (!name.toLowerCase().endsWith(".json") || name.includes("__MACOSX/") || !keep(name)) continue;
    files.set(name, await readEntry(buffer, entry));
  }
  return files;
}

export function holdsOnlyHtml(buffer: ArrayBuffer): boolean {
  const names = listEntries(buffer).map((entry) => entry.name.toLowerCase());
  return names.some((name) => name.endsWith(".html")) && !names.some((name) => name.endsWith(".json"));
}

export function looksLikeZip(buffer: ArrayBuffer): boolean {
  return buffer.byteLength > 4 && new DataView(buffer).getUint32(0, true) === LOCAL_SIGNATURE;
}
