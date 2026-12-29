import { describe, expect, it } from "vitest";
import { getCursors } from "@/lib/art/load";
import { parseSprite } from "@/lib/art/parse";
import { stillMarkup } from "@/lib/art/render";
import { ani } from "@/lib/art/windows";
import { withRates } from "./export";
import {
  blank,
  empty,
  fill,
  flip,
  fromArt,
  line,
  rectangle,
  resize,
  restore,
  rotate,
  shift,
  toSprite,
} from "./model";
import { wiggle, WIGGLES } from "./wiggle";

describe("pixel editor", () => {
  it("fills only what is connected", () => {
    const frame = blank(4);
    for (const i of [1, 5, 9, 13]) frame[i] = "#000000";
    const filled = fill(frame, 4, 0, "#ff0000");
    expect(filled.filter((c) => c === "#ff0000")).toHaveLength(4);
    expect(filled[2]).toBeNull();
  });
  it("draws unbroken lines", () => {
    const cells = line(16, 0, 16 * 5 + 12);
    expect(cells).toHaveLength(13);
    expect(cells.at(-1)).toBe(16 * 5 + 12);
  });
  it("flips and shifts back to where it started", () => {
    const frame = blank(16);
    frame[3] = frame[20] = "#123456";
    expect(flip(flip(frame, 16), 16)).toEqual(frame);
    expect(shift(shift(frame, 16, 1, -1), 16, -1, 1)).toEqual(frame);
  });
  it("keeps the drawing when the canvas grows", () => {
    const frame = blank(16);
    frame[17] = "#123456";
    const big = resize(
      { size: 16, frames: [frame], fps: 4, hotspot: [1, 1] },
      24
    );
    expect(big.frames[0][25]).toBe("#123456");
  });
  it("opens every sprite in the gallery and writes it back the same", () => {
    const sprites = getCursors().filter(({ pixelated }) => pixelated);
    expect(sprites.length).toBeGreaterThan(20);
    for (const art of sprites) {
      const drawing = fromArt(art);
      expect(drawing.frames.length, art.id).toBeGreaterThan(0);
      const again = fromArt(parseSprite(art.id, toSprite(drawing)));
      expect(again.frames, art.id).toEqual(drawing.frames);
      expect(stillMarkup(parseSprite(art.id, toSprite(drawing)))).toContain(
        "<path"
      );
    }
  });
});

describe("pixel editor, files from anywhere", () => {
  const pix = (box: number, head = "a: #ff0000") =>
    `${head}\n---\n${Array(box).fill("a".repeat(box)).join("\n")}\n`;
  const open = (text: string) => fromArt(parseSprite("x", text));
  it("refuses what it can't hold", () => {
    expect(() => open(pix(48))).toThrow();
    expect(() => open(pix(16, 'a: red"/><script>'))).toThrow();
  });
  it("tames odd speeds and hotspots", () => {
    const { fps, hotspot } = open(
      pix(16, "a: #ff0000\nfps: 0\nhotspot: 99 foo")
    );
    expect(fps).toBe(1);
    expect(hotspot).toEqual([15, 0]);
    expect(open(pix(16, "a: #ff0000\nhotspot: 0.5 15.5")).hotspot).toEqual([
      0, 15,
    ]);
  });
  it("ignores or repairs a damaged save", () => {
    const save = { ...empty(16), hotspot: [99, "x"], fps: 1e9, holds: [0] };
    expect(restore(JSON.stringify(save))).toMatchObject({
      hotspot: [15, 0],
      fps: 15,
      holds: [1],
    });
    const frames = [Array(256).fill({ a: 1 })];
    expect(restore(JSON.stringify({ ...save, frames }))).toBeNull();
  });
});

describe("pixel editor, wave two", () => {
  it("turns four times back to the start", () => {
    const frame = blank(16);
    frame[3] = frame[20] = "#123456";
    expect(rotate(frame, 16)[3 * 16 + 15]).toBe("#123456");
    let turned = frame;
    for (let i = 0; i < 4; i++) turned = rotate(turned, 16);
    expect(turned).toEqual(frame);
  });
  it("outlines and fills boxes from any corner", () => {
    expect(rectangle(8, 9, 27)).toHaveLength(8);
    expect(rectangle(8, 27, 9, true)).toHaveLength(9);
  });
  it("keeps how long a frame is held through .pix", () => {
    const one = blank(16);
    one[5] = "#123456";
    const two = blank(16);
    two[6] = "#123456";
    const drawing = {
      ...empty(),
      frames: [one, two],
      holds: [3, 1],
    };
    const again = fromArt(parseSprite("held", toSprite(drawing)));
    expect(again.frames).toHaveLength(2);
    expect(again.holds).toEqual([3, 1]);
  });
  it("refuses a saved drawing it can't use", () => {
    expect(restore("")).toBeNull();
    expect(restore('{"size":16,"frames":[[]]}')).toBeNull();
    expect(restore(JSON.stringify(empty()))).not.toBeNull();
  });
  it("wiggles every sprite without losing it", () => {
    let blinks = 0;
    for (const art of getCursors().filter(({ pixelated }) => pixelated)) {
      const drawing = fromArt(art);
      for (const kind of WIGGLES) {
        const next = wiggle(drawing, 0, kind);
        if (kind !== "bob" && !next) continue;
        if (kind === "blink") blinks++;
        expect(next!.frames.length, `${art.id} ${kind}`).toBeGreaterThan(1);
        expect(next!.frames.length).toBeLessThan(5);
        expect(next!.holds).toHaveLength(next!.frames.length);
      }
    }
    expect(blinks).toBeGreaterThan(3);
  });
  it("writes a rate for every frame of an .ani", () => {
    const size = 32;
    const step = [
      { size, hotspot: [0, 0] as [number, number], data: new Uint8Array(4096) },
    ];
    const bytes = withRates(ani([step, step], 6), [30, 10]);
    const text = String.fromCharCode(...bytes.slice(0, 100));
    const view = new DataView(bytes.buffer);
    expect(text.slice(0, 4)).toBe("RIFF");
    expect(text.slice(8, 12)).toBe("ACON");
    expect(text.slice(56, 60)).toBe("rate");
    expect(view.getUint32(64, true)).toBe(30);
    expect(text.slice(72, 76)).toBe("LIST");
    expect(view.getUint32(4, true)).toBe(bytes.length - 8);
  });
});
