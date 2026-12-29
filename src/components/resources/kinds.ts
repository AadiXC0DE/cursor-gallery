import * as set from "@/components/site/arrange";
import type { Actor } from "@/components/site/scene";
import type { Ground } from "@/lib/art/grounds";
import type data from "@/content/resources.json";

export type Resource = (typeof data)[number];

/** A mother duck and everyone who depends on her. */
const ducks: Actor[] = [
  ...Array.from(
    { length: 9 },
    (_, i): Actor => ({
      art: "extras~duckling",
      x: 88 - (i % 3) * 30,
      y: 66 + Math.floor(i / 3) * 15,
      size: 25,
      does: "follow",
      by: 0.16,
      lag: 1.3 + i * 0.35,
    })
  ),
  { art: "rubber-duck", x: 42, y: 34, size: 54, does: "follow", by: 0.2 },
];

/** In page order. The ids are linked from articles, so they stay. */
export const KINDS: {
  id: string;
  title: string;
  about: string;
  ground: Ground;
  actors: (arrows: string[]) => Actor[];
}[] = [
  {
    id: "library",
    title: "Libraries",
    about: "Cursors and trails you can add to a site today.",
    ground: "sky",
    actors: () => ducks,
  },
  {
    id: "effect",
    title: "Effects",
    about: "Single demos worth taking apart.",
    ground: "plum",
    actors: () =>
      set.crowd(["soap-bubble", "zap", "flame", "snowflake", "kaleidoscope"], {
        cols: 3,
        rows: 4,
        size: 34,
      }),
  },
  {
    id: "theme",
    title: "Desktop themes",
    about: "Full sets for Windows, macOS and Linux.",
    ground: "marigold",
    actors: (arrows) => set.wall(arrows, { cols: 4, rows: 5, size: 23 }),
  },
  {
    id: "tool",
    title: "Tools",
    about: "Draw, convert and install cursor files.",
    ground: "mint",
    actors: () =>
      set.lineup(
        [
          "screwdriver",
          "stapler",
          "pencil",
          "tape-measure",
          "scissors",
          "soldering-iron",
        ],
        6
      ),
  },
  {
    id: "read",
    title: "Reading",
    about: "Specs, bug reports, history and good arguments.",
    ground: "lilac",
    actors: () => [
      { art: "owl", x: 56, y: 60, size: 92, does: "follow", by: 0.05 },
      { art: "typewriter", x: 16, y: 20, size: 38, does: "hop" },
      { art: "magnifier", x: 84, y: 16, size: 36, does: "look" },
      { art: "fountain-pen", x: 10, y: 88, size: 40, does: "look" },
      { art: "lantern", x: 92, y: 92, size: 34, does: "follow", by: 0.12 },
    ],
  },
  {
    id: "inspiration",
    title: "Sites",
    about: "Places that did something with the pointer.",
    ground: "tomato",
    actors: () =>
      set
        .ring(["eye", "camera", "periscope", "compass", "hot-air-balloon"], 8)
        .map((actor) => ({ ...actor, size: actor.size * 1.45 })),
  },
];

const OPEN = /^(MIT$|ISC|L?GPL|BSD|Apache|Unlicense|CC0)/;

/** Which licence filter an entry falls under. */
export function terms({ license }: Resource) {
  if (OPEN.test(license)) return "open";
  if (/^proprietary/i.test(license)) return "closed";
  if (/^not stated/i.test(license)) return "unknown";
  return "other";
}

/**
 * Whether using it means putting a script on your site. Only answered where
 * the question makes sense: an article or a site to visit is neither.
 */
export function script({ kind, platforms }: Resource) {
  if (kind === "library" || kind === "effect")
    return platforms.includes("web") ? "yes" : "no";
  return kind === "theme" || kind === "tool" ? "no" : "";
}

export const PLATFORMS: Record<string, string> = {
  web: "Web",
  windows: "Windows",
  macos: "macOS",
  linux: "Linux",
};

export const host = (url: string) =>
  new URL(url).hostname.replace(/^www\./, "");

/** The four to open first. The reason is ours, the facts are in the list. */
export const PICKS: {
  url: string;
  why: string;
  ground: Ground;
  actors: Actor[];
}[] = [
  {
    url: "https://ericwbailey.website/published/dont-use-custom-css-mouse-cursors/",
    why: "The best argument against this entire website. Read it first, then decide.",
    ground: "bone",
    actors: [
      {
        art: "traffic-light",
        x: 72,
        y: 56,
        size: 92,
        does: "follow",
        by: 0.05,
      },
      { art: "hand-crossed", x: 26, y: 72, size: 48, turn: -8, does: "hop" },
    ],
  },
  {
    url: "https://otheroffice.net/",
    why: "A second cursor does everything yours does, backwards. One small idea, and very little code.",
    ground: "cobalt",
    actors: [
      { art: "gallery~arrow", x: 50, y: 50, size: 44, does: "lie", by: 0 },
      {
        art: "gallery~arrow",
        x: 50,
        y: 50,
        size: 44,
        turn: 180,
        does: "lie",
        by: 3,
      },
    ],
  },
  {
    url: "https://github.com/adryd325/oneko.js",
    why: "It is one small script, it is a cat, and it checks whether you asked for less motion.",
    ground: "lemon",
    actors: [
      ...Array.from(
        { length: 5 },
        (_, i): Actor => ({
          art: "extras~paw",
          x: 12 + i * 15,
          y: i % 2 ? 80 : 62,
          size: 15,
          turn: 80,
        })
      ),
      { art: "cat", x: 78, y: 54, size: 66, does: "follow", by: 0.5, lag: 2.4 },
    ],
  },
  {
    url: "https://github.com/sevmeyer/mocu-xcursor",
    why: "Plain arrows for both hands, in the public domain. Nobody to ask and nobody to credit.",
    ground: "coral",
    actors: [
      ...[14, 37].map(
        (x, i): Actor => ({
          art: "onebit~arrow",
          x,
          y: 64,
          size: 38 + i * 8,
          does: "hop",
        })
      ),
      ...[65, 89].map(
        (x, i): Actor => ({
          art: "onebit~arrow",
          x,
          y: 64,
          size: 46 - i * 8,
          flip: true,
          does: "hop",
        })
      ),
    ],
  },
];
