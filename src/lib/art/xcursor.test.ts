import { describe, expect, it } from "vitest";
import { ROLE_IDS } from "./roles";
import type { Bitmap } from "./windows";
import {
  themeFolder,
  xcursor,
  XCURSOR_NAMES,
  XCURSOR_SIZES,
  xcursorTheme,
} from "./xcursor";

/** A reader written from the manual page, not from the writer. */
function parse(bytes: Uint8Array) {
  const view = new DataView(bytes.buffer, bytes.byteOffset);
  const u32 = (at: number) => view.getUint32(at, true);
  expect(String.fromCharCode(...bytes.slice(0, 4))).toBe("Xcur");
  expect(u32(4)).toBe(16);
  const count = u32(12);
  const images = Array.from({ length: count }, (_, i) => {
    const toc = 16 + i * 12;
    const at = u32(toc + 8);
    expect(u32(toc)).toBe(0xfffd0002);
    // The chunk repeats its type and size, and readers reject a mismatch.
    expect(u32(at)).toBe(36);
    expect(u32(at + 4)).toBe(u32(toc));
    expect(u32(at + 8)).toBe(u32(toc + 4));
    expect(u32(at + 12)).toBe(1);
    const [width, height, x, y, delay] = [16, 20, 24, 28, 32].map((offset) =>
      u32(at + offset)
    );
    return {
      nominal: u32(toc + 4),
      width,
      height,
      hotspot: [x, y],
      delay,
      end: at + 36 + width * height * 4,
      pixel: (px: number, py: number) => u32(at + 36 + (py * width + px) * 4),
    };
  });
  return { images, version: u32(8) };
}

const bitmap = (size: number, rgba: number[]): Bitmap => ({
  size,
  hotspot: [size / 4, size],
  data: Uint8Array.from({ length: size * size * 4 }, (_, i) => rgba[i % 4]),
});

describe("xcursor", () => {
  const frame = (rgba: number[]) =>
    XCURSOR_SIZES.map((size) => bitmap(size, rgba));

  it("reads back a still cursor in every size", () => {
    const bytes = xcursor([frame([255, 128, 0, 255])], 15);
    const { images, version } = parse(bytes);
    expect(version).toBe(0x10000);
    expect(images.map(({ nominal }) => nominal)).toEqual([24, 32, 48, 64]);
    expect(images.at(-1)!.end).toBe(bytes.length);
    for (const { nominal, width, height, hotspot, delay, pixel } of images) {
      expect([width, height]).toEqual([nominal, nominal]);
      // A hotspot on the far edge is pulled back inside the picture.
      expect(hotspot).toEqual([nominal / 4, nominal - 1]);
      expect(delay).toBe(0);
      expect(pixel(3, 5)).toBe(0xffff8000);
    }
  });

  it("multiplies colours by their alpha", () => {
    const { images } = parse(xcursor([[bitmap(24, [200, 100, 50, 128])]], 15));
    expect(images[0].pixel(0, 0)).toBe(0x80643219);
  });

  it("lists the frames of each size together, in order", () => {
    const { images } = parse(
      xcursor([frame([1, 0, 0, 255]), frame([2, 0, 0, 255])], 15)
    );
    expect(images.map(({ nominal }) => nominal)).toEqual([
      24, 24, 32, 32, 48, 48, 64, 64,
    ]);
    expect(images.map(({ pixel }) => pixel(0, 0) & 0xffffff)).toEqual([
      0x10000, 0x20000, 0x10000, 0x20000, 0x10000, 0x20000, 0x10000, 0x20000,
    ]);
    expect(images.every(({ delay }) => delay === 67)).toBe(true);
  });

  it("can label a picture with another size", () => {
    const { images } = parse(
      xcursor([[{ ...bitmap(32, [0, 0, 0, 255]), nominal: 24 }]], 15)
    );
    expect(images[0]).toMatchObject({ nominal: 24, width: 32 });
  });
});

describe("a Linux theme", () => {
  it("never gives one name to two pointers", () => {
    const names = Object.values(XCURSOR_NAMES).flat();
    expect(new Set(names).size).toBe(names.length);
    for (const name of names)
      expect(name).toMatch(/^([a-z][\w-]*|[\da-f]{32})$/);
  });

  it("links every other name to a file beside it", () => {
    const theme = xcursorTheme(
      "Arcade",
      ROLE_IDS.map((role) => ({ role, bytes: new Uint8Array(4) })),
      "Hello"
    );
    const files = theme.filter(({ type }) => type === "file");
    expect(files.map(({ path }) => path)).toContain("Arcade/index.theme");
    const links = new Map(
      theme.flatMap((entry) =>
        entry.type === "link" ? [[entry.path, entry.target]] : []
      )
    );
    for (const target of links.values())
      expect(files.map(({ path }) => path)).toContain(
        `Arcade/cursors/${target}`
      );
    expect(links.get("Arcade/cursors/default")).toBe("left_ptr");
    expect(links.get("Arcade/cursors/pointer")).toBe("hand2");
    expect(links.get("Arcade/cursors/text")).toBe("xterm");
    expect(links.get("Arcade/cursors/wait")).toBe("watch");
    expect(links.get("Arcade/cursors/progress")).toBe("left_ptr_watch");
  });

  it("covers every keyword CSS can ask for that a pack draws", async () => {
    const { ROLES } = await import("./roles");
    for (const role of ROLE_IDS)
      expect(XCURSOR_NAMES[role]).toEqual(
        expect.arrayContaining([...ROLES[role].css])
      );
  });

  it("makes a folder name that needs no quoting", () => {
    expect(themeFolder("My Mix")).toBe("My-Mix");
    expect(themeFolder("../é!")).toBe("e");
    expect(themeFolder("!!!")).toBe("Cursor");
  });
});
