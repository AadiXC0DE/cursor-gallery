import { describe, expect, it } from "vitest";
import { ani, cur, type Bitmap } from "@/lib/art/windows";
import { fixCursor, parseCursor } from "./check";
import { isPng, readAni, readCur, sniff } from "./read";
import { aniWithRates } from "./write";

const picture = (size: number, seed = 1): Bitmap => ({
  size,
  hotspot: [3, size - 2],
  data: Uint8Array.from({ length: size * size * 4 }, (_, i) =>
    i % 4 === 3 ? (i % 3 ? 255 : 90) : (i * 7 * seed) % 256
  ),
});
const same = (a: unknown, b: Bitmap) => {
  const read = a as Bitmap;
  expect(read.size).toBe(b.size);
  expect(read.hotspot).toEqual(b.hotspot);
  expect([...read.data]).toEqual([...b.data]);
};

/** A hand-made .cur around any body, for the depths we don't write. */
function wrap(body: Uint8Array, size: number, hotspot = [1, 2]) {
  const out = new Uint8Array(22 + body.length);
  const view = new DataView(out.buffer);
  view.setUint16(2, 2, true);
  view.setUint16(4, 1, true);
  out[6] = out[7] = size;
  view.setUint16(10, hotspot[0], true);
  view.setUint16(12, hotspot[1], true);
  view.setUint32(14, body.length, true);
  view.setUint32(18, 22, true);
  out.set(body, 22);
  return out;
}

/** 2 by 2, red, green / blue, clear, at any depth. */
function tiny(depth: 1 | 4 | 8 | 24) {
  const colours = depth > 8 ? 0 : 1 << depth;
  const stride = depth === 24 ? 8 : 4;
  const body = new Uint8Array(40 + colours * 4 + stride * 2 + 8);
  const view = new DataView(body.buffer);
  view.setUint32(0, 40, true);
  view.setInt32(4, 2, true);
  view.setInt32(8, 4, true);
  view.setUint16(12, 1, true);
  view.setUint16(14, depth, true);
  const bgr = [
    [0, 0, 0],
    [0, 0, 255],
    [0, 255, 0],
    [255, 0, 0],
  ];
  if (depth <= 8)
    bgr.slice(0, colours).forEach((c, i) => body.set(c, 40 + i * 4));
  const rows =
    depth === 1
      ? [
          [1, 0],
          [1, 1],
        ]
      : [
          [3, 0],
          [1, 2],
        ]; // Bottom row first.
  rows.forEach((row, y) =>
    row.forEach((c, x) => {
      const at = 40 + colours * 4 + y * stride;
      if (depth === 24) body.set(bgr[c], at + x * 3);
      else
        body[at + ((x * depth) >> 3)] |= c << (8 - depth - ((x * depth) & 7));
    })
  );
  body[40 + colours * 4 + stride * 2] = 0b01000000; // Bottom right is clear.
  return wrap(body, 2);
}

describe("reading .cur", () => {
  it("gets back every size it wrote", () => {
    const pictures = [picture(32), picture(48, 3), picture(256, 5)];
    const file = cur(pictures);
    expect(sniff(file)).toBe("cur");
    readCur(file).forEach((entry, i) => same(entry, pictures[i]));
  });

  it.each([4, 8, 24] as const)("reads %i-bit colour with a mask", (depth) => {
    const [entry] = readCur(tiny(depth)) as Bitmap[];
    expect(entry.hotspot).toEqual([1, 2]);
    expect([...entry.data]).toEqual([
      255, 0, 0, 255, 0, 255, 0, 255, 0, 0, 255, 255, 0, 0, 0, 0,
    ]);
  });

  it("reads 1-bit", () => {
    const [entry] = readCur(tiny(1)) as Bitmap[];
    expect([...entry.data]).toEqual([
      255, 0, 0, 255, 255, 0, 0, 255, 255, 0, 0, 255, 0, 0, 0, 0,
    ]);
  });

  it("hands over PNG entries whole", () => {
    const png = new Uint8Array(40);
    png.set([0x89, 0x50, 0x4e, 0x47]);
    new DataView(png.buffer).setUint32(16, 64);
    new DataView(png.buffer).setUint32(20, 64);
    const [entry] = readCur(wrap(png, 64));
    expect(isPng(entry) && entry.png).toEqual(png);
    expect(entry.size).toBe(64);
  });

  it("says so when a file is broken", () => {
    expect(() => readCur(new Uint8Array(30))).toThrow();
    expect(() => readCur(cur([picture(32)]).subarray(0, 900))).toThrow(/short/);
    expect(() => readCur(wrap(new Uint8Array(10), 32))).toThrow(/short/);
    const png = new Uint8Array(10);
    png.set([0x89, 0x50, 0x4e, 0x47]);
    expect(() => readCur(wrap(png, 32))).toThrow(/short/);
  });

  it("refuses a PNG that claims to be enormous", () => {
    const png = new Uint8Array(40);
    png.set([0x89, 0x50, 0x4e, 0x47]);
    new DataView(png.buffer).setUint32(16, 60_000);
    expect(() => readCur(wrap(png, 32))).toThrow(/no sense/);
  });

  it("refuses thousands of entries sharing one picture", () => {
    const file = new Uint8Array(6 + 16 * 5000);
    const view = new DataView(file.buffer);
    view.setUint16(2, 2, true);
    view.setUint16(4, 5000, true);
    expect(() => readCur(file)).toThrow(/too many/);
  });

  it("keeps a wild hotspot inside the picture", () => {
    const file = cur([picture(32)]);
    new DataView(file.buffer).setUint16(10, 999, true);
    expect(readCur(file)[0].hotspot).toEqual([31, 30]);
  });
});

describe("reading .ani", () => {
  const steps = [[picture(32)], [picture(32, 2)], [picture(32, 3)]];

  it("gets back frames and speed", () => {
    const file = readAni(ani(steps, 15));
    expect(file.frames).toHaveLength(3);
    file.frames.forEach((frame, i) => same(frame[0], steps[i][0]));
    file.steps.forEach((step, i) => {
      expect(step.frame).toBe(i);
      expect(step.ms).toBeCloseTo(1000 / 15);
    });
  });

  it("keeps a different time for each step", () => {
    const file = readAni(aniWithRates(steps, [50, 500, 100]));
    expect(file.steps.map(({ ms }) => Math.round(ms))).toEqual([50, 500, 100]);
    same(file.frames[2][0], steps[2][0]);
  });

  it("survives endless waits and endless nesting", () => {
    const slow = ani(steps, 10);
    new DataView(slow.buffer).setUint32(48, 0xffffffff, true);
    expect(readAni(slow).steps[0].ms).toBe(60_000);
    const deep = new Uint8Array(12 + 12 * 50_000);
    const view = new DataView(deep.buffer);
    const write = (text: string, at: number) =>
      deep.set(new TextEncoder().encode(text), at);
    write("RIFF", 0);
    write("ACON", 8);
    for (let at = 12; at < deep.length; at += 12) {
      write("LIST", at);
      view.setUint32(at + 4, deep.length - at - 8, true);
    }
    expect(() => readAni(deep)).toThrow(/folded/);
  });

  it("plays frames in seq order", () => {
    const file = ani(steps, 10);
    const seq = new Uint8Array(8 + 16);
    seq.set([0x73, 0x65, 0x71, 0x20]);
    const view = new DataView(seq.buffer);
    view.setUint32(4, 16, true);
    [0, 1, 2, 1].forEach((n, i) => view.setUint32(8 + i * 4, n, true));
    const joined = new Uint8Array([...file, ...seq]);
    expect(readAni(joined).steps.map(({ frame }) => frame)).toEqual([
      0, 1, 2, 1,
    ]);
  });
});

describe("checking CSS", () => {
  it("accepts a good line, however it is pasted", () => {
    for (const text of [
      'cursor: url("/a.png") 4 28, crosshair;',
      '.x { color: red; cursor: url("/a.png") 4 28, crosshair; }',
      'url("/a.png") 4 28, crosshair',
    ]) {
      const parsed = parseCursor(text);
      expect(parsed.problems).toEqual([]);
      expect(parsed.keyword).toBe("crosshair");
      expect(parsed.images[0]).toMatchObject({ url: "/a.png", x: 4, y: 28 });
    }
  });

  it("copes with data addresses", () => {
    const url = "data:image/svg+xml;utf8,<svg width='3'/>";
    expect(parseCursor(`cursor: url("${url}"), auto;`).images[0].url).toBe(url);
  });

  it.each([
    ["cursor: url(/a.png) 4 28;", /fallback/],
    ["cursor: url(/a.png) 4, auto;", /two numbers/],
    ["cursor: url(/a.png) 4px 28px, auto;", /without units/],
    ["cursor: hand;", /pointer/],
    ["cursor: auto, url(/a.png);", /last/],
    ["cursor: url(/a.png, auto;", /never closed/],
  ])("finds what is wrong with %s", (text, problem) => {
    expect(parseCursor(text).problems.join(" ")).toMatch(problem);
  });

  it("fixes the fallback and the hotspot", () => {
    expect(
      fixCursor(parseCursor("cursor: url(/a.png) 40 -2"), [
        { width: 32, height: 32 },
      ])
    ).toBe('cursor: url("/a.png") 31 0, auto;');
  });
});
