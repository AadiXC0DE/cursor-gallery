import { describe, expect, it } from "vitest";
import { getCursors } from "@/lib/art/load";
import {
  clean,
  draw,
  fromCanvas,
  hotspotOf,
  mainColors,
  pack,
  START,
  toCanvas,
  unpack,
  type Design,
} from "./build";

const cursors = getCursors();
const arts = Object.fromEntries(
  cursors.map((art) => [art.id, JSON.stringify(art)])
);

const link = (design: object) =>
  unpack(Buffer.from(JSON.stringify(design)).toString("base64url"))!;

describe("studio designs", () => {
  it("draws whatever a hostile link asks for", () => {
    for (const source of [
      { kind: "text", text: "\ud800" },
      { kind: "text", text: "\u0001" },
      { kind: "art", id: "constructor" },
      { kind: "image", url: "javascript:alert(1)" },
    ]) {
      const design = link({ source });
      expect(design.source).toEqual(START.source);
      expect(() => encodeURIComponent(draw(design, {}))).not.toThrow();
    }
    const image = link({
      source: { kind: "image", url: 'data:image/png,"/><script>' },
    });
    expect(draw(image, {})).not.toContain("<script");
    const { source } = link({ source: { kind: "text", text: "a\ud800b!" } });
    expect(source).toEqual({ kind: "text", text: "ab!" });
  });
  it("draws every cursor with every decoration", () => {
    for (const { id } of cursors) {
      const source = { kind: "art", id } as const;
      const svg = draw(
        {
          ...START,
          source,
          pattern: "stripes",
          shadow: true,
          swaps: mainColors(arts[id]).map((from) => [from, "#ff5436"]),
          aim: hotspotOf(source, arts),
        },
        arts,
        { at: 0.3 }
      );
      expect(svg, id).not.toMatch(/NaN|undefined/);
      expect(svg.match(/<g[ >]/g)?.length, id).toBe(
        svg.match(/<\/g>/g)?.length
      );
    }
  });

  it("keeps the hotspot where it was put", () => {
    const design: Design = { ...START, turn: 40, flip: true, scale: 0.7, x: 3 };
    const [x, y] = toCanvas(design, fromCanvas(design, [12, 20]));
    expect(x).toBeCloseTo(12, 1);
    expect(y).toBeCloseTo(20, 1);
  });

  it("survives the trip through a link", () => {
    const design: Design = {
      ...START,
      source: { kind: "text", text: "é&<" },
      motion: "spin",
      turn: 12,
    };
    expect(unpack(pack(design))).toEqual(design);
    expect(unpack("nonsense")).toBeNull();
  });

  it("ignores anything odd in a link", () => {
    const design = clean({
      fill: '"/><script>',
      source: { kind: "art", id: "../secret" },
      motion: "constructor",
      size: 9000,
    });
    expect(design).toEqual({ ...START, size: 64 });
  });
});
