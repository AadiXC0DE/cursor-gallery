import * as set from "@/components/site/arrange";
import type { Actor } from "@/components/site/scene";
import type { Ground } from "@/lib/art/grounds";
import type { Cursor } from "@/lib/art/load";

/** A ground for each tag, and what its cursors do on it. */
const SCENES: Record<string, [Ground, (arts: string[]) => Actor[]]> = {
  // Their tips are where they click, so they show you.
  pointing: ["marigold", (a) => set.wall(a, { cols: 4, rows: 4, size: 27 })],
  minimal: ["bone", (a) => set.lineup(a, 12)],
  pixel: ["cobalt", (a) => set.lanes(a, 30)],
  hands: [
    "blush",
    (a) => set.wall(a, { cols: 4, rows: 4, size: 27, does: "hop" }),
  ],
  animals: ["mint", (a) => set.crowd(a, { cols: 4, rows: 4, size: 28 })],
  magic: ["plum", (a) => set.orbit(a)],
  toys: ["lemon", (a) => set.giant(a)],
  tools: ["sky", (a) => set.fan(a)],
  retro: ["coral", (a) => set.lanes(a, 32)],
  tech: ["marigold", (a) => set.giant(a, "left")],
  calm: ["lilac", (a) => set.ring(a, 9)],
  plants: ["blush", (a) => set.steps(a)],
  food: [
    "tomato",
    (a) => set.crowd(a, { cols: 4, rows: 4, size: 28, does: "hop" }),
  ],
  travel: ["sky", (a) => set.lanes(a, 32)],
  space: ["ink", (a) => set.orbit(a)],
  weather: [
    "cobalt",
    (a) =>
      set.crowd(a, { cols: 4, rows: 3, size: 32, does: "follow", by: 0.1 }),
  ],
  music: ["lilac", (a) => set.steps(a)],
};

export function tagScene(tag: string, cursors: Cursor[]) {
  const [ground, actors] = SCENES[tag] ?? ["lemon", (a) => set.crowd(a)];
  // Drawings made for this colour go first, because the first are the biggest.
  const arts = [...cursors]
    .sort((a, b) => Number(b.ground === ground) - Number(a.ground === ground))
    .map(({ id }) => id);
  return { ground, actors: actors(arts) };
}
