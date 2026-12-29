import { beforeEach, describe, expect, it, vi } from "vitest";
import { readDaily, saveDaily } from "./feel";

describe("the daily round", () => {
  beforeEach(() => {
    const kept = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => kept.set(key, value),
    });
  });

  it("only counts the first go of a day", () => {
    saveDaily("quick", "2026-12-29", 400);
    expect(saveDaily("quick", "2026-12-29", 200).score).toBe(400);
  });

  it("builds a streak, and a lost round uses up the day and ends it", () => {
    saveDaily("quick", "2026-12-28", 400);
    expect(saveDaily("quick", "2026-12-29", 390).streak).toBe(2);
    expect(saveDaily("quick", "2026-12-30", null)).toMatchObject({
      score: null,
      streak: 0,
    });
    saveDaily("quick", "2026-12-30", 100);
    expect(readDaily("quick")?.score).toBeNull();
    expect(saveDaily("quick", "2026-12-31", 380).streak).toBe(1);
  });

  it("ignores a note that makes no sense", () => {
    for (const bad of [
      "{",
      "3",
      '"yes"',
      '{"day":"2026-12-28"}',
      '{"day":"2026-12-28","streak":2,"score":"fast"}',
      '{"day":"2026-12-28","streak":null,"score":3}',
    ]) {
      localStorage.setItem("cursor-gallery:daily:quick", bad);
      expect(readDaily("quick")).toBeNull();
      expect(saveDaily("quick", "2026-12-29", 400).streak).toBe(1);
    }
  });

  it("starts again after a missed day", () => {
    saveDaily("quick", "2026-12-27", 400);
    expect(saveDaily("quick", "2026-12-29", 400).streak).toBe(1);
  });
});
