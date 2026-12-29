import type { Actor } from "@/components/site/scene";

/** Three drawings on a small square, one of them far too big for it. */
export function doorway([one, two, three]: string[], index: number): Actor[] {
  const ways: Actor[][] = [
    [
      { art: one, x: 70, y: 48, size: 96, does: "follow", by: -0.08 },
      { art: two, x: 16, y: 22, size: 34, does: "flee" },
      { art: three, x: 22, y: 76, size: 38, does: "flee" },
    ],
    [
      { art: one, x: 34, y: 40, size: 92, does: "look", lag: 2 },
      { art: two, x: 86, y: 20, size: 36, does: "follow", by: 0.2 },
      { art: three, x: 84, y: 74, size: 44, does: "follow", by: 0.3 },
    ],
    [
      { art: one, x: 50, y: 46, size: 84, does: "hop", by: 0.8 },
      { art: two, x: 9, y: 58, size: 42, does: "hop", by: 1.3 },
      { art: three, x: 92, y: 58, size: 42, does: "hop", by: 1.3 },
    ],
    [
      { art: one, x: 76, y: 30, size: 88, does: "flee", by: 0.8 },
      { art: two, x: 26, y: 34, size: 48, does: "look" },
      { art: three, x: 36, y: 84, size: 36, does: "look" },
    ],
  ];
  return ways[index % ways.length];
}
