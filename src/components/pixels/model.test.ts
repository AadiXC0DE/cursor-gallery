import { describe, expect, it } from "vitest";
import { getCursors } from "@/lib/art/load";
import { parseSprite } from "@/lib/art/parse";
import { stillMarkup } from "@/lib/art/render";
import {
  blank,
  fill,
  flip,
  fromArt,
  line,
  resize,
  shift,
  toSprite,
} from "./model";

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
