import { describe, expect, it } from "vitest";
import { cape, CAPE_NAMES, type CapeCursor } from "./cape";
import { ROLE_IDS, type Role } from "./roles";

type Plist = string | number | boolean | Uint8Array | Plist[] | PlistDict;
interface PlistDict {
  [key: string]: Plist;
}

/** The part of XML property lists a cape uses. */
function parsePlist(xml: string): PlistDict {
  const tokens = xml
    .slice(xml.indexOf("<plist"))
    .match(/<[^>]+>|[^<>]+/g)!
    .filter((token) => token.trim());
  let at = 1;
  const body = (tag: string) => {
    if (tokens[at] === `</${tag}>`) return (at++, "");
    const value = tokens[at++];
    expect(tokens[at++]).toBe(`</${tag}>`);
    return value
      .replace(/&lt;/g, "<")
      .replace(/&gt;/g, ">")
      .replace(/&amp;/g, "&");
  };
  const read = (): Plist => {
    const tag = tokens[at++].slice(1, -1);
    if (tag === "true/") return true;
    if (tag === "false/") return false;
    if (tag === "string") return body(tag);
    if (tag === "real" || tag === "integer") return Number(body(tag));
    if (tag === "data")
      return Uint8Array.from(Buffer.from(body(tag), "base64"));
    if (tag === "array") {
      const list: Plist[] = [];
      while (tokens[at] !== "</array>") list.push(read());
      at++;
      return list;
    }
    expect(tag).toBe("dict");
    const dict: PlistDict = {};
    while (tokens[at] !== "</dict>") {
      expect(tokens[at++]).toBe("<key>");
      const key = body("key");
      expect(dict).not.toHaveProperty([key]);
      dict[key] = read();
    }
    at++;
    return dict;
  };
  const result = read() as PlistDict;
  expect(tokens[at]).toBe("</plist>");
  return result;
}

// Longer than one slice of the base64 writer.
const png = Uint8Array.from({ length: 70_001 }, (_, i) => (i * 31) % 256);
const cursor = (role: Role, more: Partial<CapeCursor> = {}): CapeCursor => ({
  role,
  frames: 1,
  fps: 15,
  hotspot: [4, 3],
  images: [png, png.slice(0, 10)],
  ...more,
});

describe("cape", () => {
  it("has every key Mousecape reads", () => {
    const { Cursors, ...rest } = parsePlist(
      cape("arcade-cursors", "Salt & <Vinegar>", [
        cursor("arrow"),
        cursor("wait", { frames: 20, fps: 8, hotspot: [40, -1] }),
      ])
    );
    expect(rest).toEqual({
      Author: "Cursor Gallery",
      CapeName: "Salt & <Vinegar>",
      CapeVersion: 1,
      Cloud: false,
      HiDPI: true,
      Identifier: "app.vercel.cursor-gallery.arcade-cursors",
      MinimumVersion: 2,
      Version: 2,
    });
    const cursors = Cursors as PlistDict;
    expect(Object.keys(cursors)).toEqual([
      ...CAPE_NAMES.arrow,
      ...CAPE_NAMES.wait,
    ]);
    expect(cursors["com.apple.coregraphics.Arrow"]).toEqual({
      FrameCount: 1,
      FrameDuration: 1,
      HotSpotX: 4,
      HotSpotY: 3,
      PointsHigh: 32,
      PointsWide: 32,
      Representations: [png, png.slice(0, 10)],
    });
    expect(cursors["com.apple.coregraphics.Wait"]).toMatchObject({
      FrameCount: 20,
      FrameDuration: 0.125,
      HotSpotX: 31,
      HotSpotY: 0,
    });
  });

  it("refuses more frames than Mousecape will play", () => {
    expect(() => cape("x", "X", [cursor("wait", { frames: 25 })])).toThrow();
  });

  it("never gives one Apple cursor to two roles", () => {
    const names = ROLE_IDS.flatMap((role) => CAPE_NAMES[role]);
    expect(new Set(names).size).toBe(names.length);
    for (const name of names)
      expect(name).toMatch(
        /^com\.apple\.(coregraphics\.[A-Za-z]+|cursor\.\d+)$/
      );
  });
});
