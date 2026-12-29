import * as set from "@/components/site/arrange";
import type { Actor } from "@/components/site/scene";
import { ROLE_IDS } from "@/lib/art/roles";
import type { Post } from "@/lib/journal";

/** Each cover acts out its article. New posts get an arrangement by name. */
const COVERS: Record<string, (cover: string[]) => Actor[]> = {
  // Upright arrows, which lean when you arrive.
  "why-the-pointer-leans": () =>
    set.wall(["gallery~arrow"], { cols: 5, size: 25 }).map((actor) => ({
      ...actor,
      turn: 24,
      does: "gather",
      to: [actor.x, actor.y, 0],
      lag: 1 + actor.x / 60,
    })),
  "a-css-cursor-that-feels-right": (cover) => set.lineup(cover, 10),
  "before-you-replace-the-pointer": (cover) => set.giant(cover),
  // Frames of an animation, going past.
  "inside-an-ani-file": (cover) => set.lanes(cover, 26),
  "put-one-on-your-computer": (cover) => set.steps(cover),
  "seventeen-pointers": () =>
    set.wall(
      ROLE_IDS.map((role) => `blueprint~${role}`),
      { cols: 5, rows: 4, size: 19, does: "hop" }
    ),
  // The same arrow, from too small to too big.
  "how-big-should-a-cursor-be": ([, arrow]) =>
    [9, 14, 21, 32, 50].map(
      (size, i): Actor => ({
        art: arrow,
        x: [6, 17, 32, 53, 84][i],
        y: 50,
        size,
        does: "hop",
        by: 1.4 - i * 0.2,
      })
    ),
  "do-custom-cursors-slow-a-site-down": (cover) => set.lanes(cover, 26),
  "can-everyone-see-your-cursor": (cover) => set.giant(cover),
  "stop-rendering-when-the-mouse-moves": (cover) => set.crowd(cover),
  "the-cursor-that-phoned-home": (cover) => set.ring(cover, 11),
  // One in front, the rest trying to keep up.
  "the-lag-is-the-trick": ([first, second]) =>
    Array.from(
      { length: 12 },
      (_, i): Actor => ({
        art: i < 7 ? first : second,
        x: 14 + (i % 7) * 13 + (i < 7 ? 0 : 9),
        y: (i < 7 ? 30 : 72) + Math.round(Math.sin(i * 1.1) * 11),
        size: 32 - (i % 7) * 2.4,
        does: "follow",
        by: 0.7,
        lag: 1 + (i % 7) * 0.7,
      })
    ).reverse(),
};

export const coverScene = ({ slug, cover }: Post) =>
  COVERS[slug]?.(cover) ?? set.arrange(cover, slug.length);
