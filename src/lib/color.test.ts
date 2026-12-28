import { describe, expect, it } from "vitest";
import { recolor } from "./color";

describe("recolor", () => {
  it("swaps named colours exactly, even with each other", () => {
    expect(
      recolor("#ff0000 #0000ff", [
        ["#ff0000", "#0000ff"],
        ["#0000ff", "#ff0000"],
      ])
    ).toBe("#0000ff #ff0000");
  });
  it("carries shades along and leaves neutrals alone", () => {
    const [shade, white, gray] = recolor("#a00000 #ffffff #808080", [
      ["#e00000", "#00a040"],
    ]).split(" ");
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(shade.slice(i, i + 2), 16));
    expect(g).toBeGreaterThan(r + 40);
    expect(g).toBeGreaterThan(b);
    expect([white, gray]).toEqual(["#ffffff", "#808080"]);
  });
  it("changes nothing when nothing changed", () => {
    const text = "#123456 #abcdef";
    expect(recolor(text, [["#123456", "#123456"]])).toBe(text);
  });
});
