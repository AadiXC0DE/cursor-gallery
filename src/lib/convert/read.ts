import type { Bitmap } from "@/lib/art/windows";

/** An entry whose picture is a whole PNG file. The browser decodes those. */
export interface PngEntry {
  size: number;
  hotspot: [number, number];
  png: Uint8Array;
}

export type Entry = Bitmap | PngEntry;

export interface AniFile {
  /** Every stored frame, each with all of its sizes. */
  frames: Entry[][];
  /** Which frame each step shows, and for how many milliseconds. */
  steps: { frame: number; ms: number }[];
  title?: string;
  author?: string;
}

/** Real files hold a handful of sizes. Thousands is a trap, not a cursor. */
const MOST_SIZES = 64;
/** Longer than anyone waits, and short enough for a browser timer. */
const LONGEST_STEP = 60_000;

const PNG = [0x89, 0x50, 0x4e, 0x47];
const viewOf = (bytes: Uint8Array) =>
  new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
const tag = (bytes: Uint8Array, at: number) =>
  String.fromCharCode(...bytes.subarray(at, at + 4));

export function sniff(bytes: Uint8Array): "cur" | "ico" | "ani" | "other" {
  if (bytes.length < 12) return "other";
  if (tag(bytes, 0) === "RIFF" && tag(bytes, 8) === "ACON") return "ani";
  if (bytes[0] === 0 && bytes[1] === 0 && bytes[3] === 0) {
    if (bytes[2] === 2) return "cur";
    if (bytes[2] === 1) return "ico";
  }
  return "other";
}

export const isPng = (entry: Entry): entry is PngEntry => "png" in entry;

/**
 * The bitmap inside a .cur: a header, a palette when there are few colours,
 * the picture, then a 1-bit mask saying which pixels are see-through.
 */
function readDib(bytes: Uint8Array): {
  width: number;
  height: number;
  data: Uint8ClampedArray;
} {
  if (bytes.length < 40) throw new Error("This file is cut short.");
  const view = viewOf(bytes);
  const header = view.getUint32(0, true);
  if (header < 40) throw new Error("This bitmap header is too old to read.");
  const width = view.getInt32(4, true);
  const full = view.getInt32(8, true);
  const height = Math.abs(full) >> 1; // Picture rows plus mask rows.
  const depth = view.getUint16(14, true);
  const compression = view.getUint32(16, true);
  if (width < 1 || height < 1 || width > 1024 || height > 1024)
    throw new Error("The size in this file makes no sense.");
  if (![1, 4, 8, 24, 32].includes(depth) || compression !== 0)
    throw new Error(`Can't read a ${depth}-bit bitmap of this kind.`);

  const colours = depth <= 8 ? view.getUint32(32, true) || 1 << depth : 0;
  const palette = header;
  const pixels = palette + colours * 4;
  const stride = Math.ceil((width * depth) / 32) * 4;
  const maskStride = Math.ceil(width / 32) * 4;
  const mask = pixels + stride * height;
  if (mask > bytes.length) throw new Error("This file is cut short.");
  const hasMask = mask + maskStride * height <= bytes.length;

  const data = new Uint8ClampedArray(width * height * 4);
  let anyAlpha = false;
  for (let y = 0; y < height; y++) {
    const row = pixels + (full > 0 ? height - 1 - y : y) * stride;
    for (let x = 0; x < width; x++) {
      const to = (y * width + x) * 4;
      let from: number;
      if (depth >= 24) from = row + x * (depth / 8);
      else {
        const byte = bytes[row + ((x * depth) >> 3)];
        const shift = 8 - depth - ((x * depth) & 7);
        from = palette + ((byte >> shift) & ((1 << depth) - 1)) * 4;
      }
      data[to] = bytes[from + 2];
      data[to + 1] = bytes[from + 1];
      data[to + 2] = bytes[from];
      data[to + 3] = depth === 32 ? bytes[from + 3] : 255;
      if (depth === 32 && bytes[from + 3]) anyAlpha = true;
    }
  }
  // Real alpha wins. Everything older says what is see-through in the mask.
  if (!anyAlpha)
    for (let y = 0; y < height; y++) {
      const row = mask + (full > 0 ? height - 1 - y : y) * maskStride;
      for (let x = 0; x < width; x++) {
        const clear =
          hasMask && (bytes[row + (x >> 3)] >> (7 - (x & 7))) & 1 ? 0 : 255;
        const at = (y * width + x) * 4;
        // Mask set and colour set meant "invert the screen". A web canvas
        // can't, so show those pixels as black, which is how they look on white.
        const inverts =
          !clear && data[at] + data[at + 1] + data[at + 2] > 0 && depth < 32;
        if (inverts) data[at] = data[at + 1] = data[at + 2] = 0;
        data[at + 3] = inverts ? 255 : clear;
      }
    }
  return { width, height, data };
}

/** Cursors are nearly always square. Pad the odd one that isn't. */
function square(width: number, height: number, data: Uint8ClampedArray) {
  if (width === height) return { size: width, data };
  const size = Math.max(width, height);
  const out = new Uint8ClampedArray(size * size * 4);
  for (let y = 0; y < height; y++)
    out.set(data.subarray(y * width * 4, (y + 1) * width * 4), y * size * 4);
  return { size, data: out };
}

/** Every size in a .cur (or .ico, whose hotspot is then the corner). */
export function readCur(bytes: Uint8Array): Entry[] {
  const kind = sniff(bytes);
  if (kind !== "cur" && kind !== "ico")
    throw new Error("This is not a .cur file.");
  const view = viewOf(bytes);
  const count = view.getUint16(4, true);
  if (!count || 6 + count * 16 > bytes.length)
    throw new Error("This file is cut short.");
  if (count > MOST_SIZES)
    throw new Error("There are far too many pictures in this file.");
  return Array.from({ length: count }, (_, i) => {
    const at = 6 + i * 16;
    // A hotspot off the edge would make browsers drop the whole cursor.
    const hotspotIn = (size: number): [number, number] =>
      kind === "cur"
        ? [
            Math.min(size - 1, view.getUint16(at + 4, true)),
            Math.min(size - 1, view.getUint16(at + 6, true)),
          ]
        : [0, 0];
    const length = view.getUint32(at + 8, true);
    const offset = view.getUint32(at + 12, true);
    if (offset + length > bytes.length)
      throw new Error("This file is cut short.");
    const body = bytes.subarray(offset, offset + length);
    if (PNG.every((byte, n) => body[n] === byte)) {
      if (body.length < 24) throw new Error("This file is cut short.");
      const head = viewOf(body);
      const size = Math.max(head.getUint32(16), head.getUint32(20));
      if (size < 1 || size > 1024)
        throw new Error("The size in this file makes no sense.");
      return { size, hotspot: hotspotIn(size), png: body.slice() };
    }
    const { width, height, data } = readDib(body);
    const picture = square(width, height, data);
    return { ...picture, hotspot: hotspotIn(picture.size) };
  });
}

/** One jiffy is a sixtieth of a second, the unit .ani files count in. */
const JIFFY = 1000 / 60;

export function readAni(bytes: Uint8Array): AniFile {
  if (sniff(bytes) !== "ani") throw new Error("This is not an .ani file.");
  const view = viewOf(bytes);
  const frames: Entry[][] = [];
  let rate = 10;
  let count = 0;
  let rates: number[] = [];
  let order: number[] = [];
  let title: string | undefined;
  let author: string | undefined;
  const numbers = (at: number, length: number) =>
    Array.from({ length: length >> 2 }, (_, i) =>
      view.getUint32(at + i * 4, true)
    );
  const text = (at: number, length: number) =>
    new TextDecoder("latin1")
      .decode(bytes.subarray(at, at + length))
      .split(String.fromCharCode(0))[0]
      .trim() || undefined;

  const walk = (from: number, to: number, depth = 0) => {
    if (depth > 8) throw new Error("This .ani is folded in on itself.");
    let at = from;
    while (at + 8 <= to) {
      const id = tag(bytes, at);
      const length = view.getUint32(at + 4, true);
      const body = at + 8;
      const end = Math.min(body + length, to);
      if (id === "LIST") walk(body + 4, end, depth + 1);
      else if (id === "anih" && end - body >= 36) {
        count = view.getUint32(body + 8, true);
        rate = view.getUint32(body + 28, true) || rate;
        if (!(view.getUint32(body + 32, true) & 1))
          throw new Error(
            "This .ani stores bare bitmaps instead of cursors, which is too rare to support."
          );
      } else if (id === "rate") rates = numbers(body, end - body);
      else if (id === "seq ") order = numbers(body, end - body);
      else if (id === "icon") frames.push(readCur(bytes.subarray(body, end)));
      else if (id === "INAM") title = text(body, end - body);
      else if (id === "IART") author = text(body, end - body);
      at = body + length + (length % 2);
    }
  };
  walk(12, bytes.length);
  if (!frames.length) throw new Error("There are no frames in this file.");

  const length = order.length || count || frames.length;
  const steps = Array.from({ length: Math.min(length, 2000) }, (_, i) => ({
    frame: Math.min(order[i] ?? i % frames.length, frames.length - 1),
    ms: Math.min(LONGEST_STEP, (rates[i] || rate) * JIFFY),
  }));
  return { frames, steps, title, author };
}
