import type { Ground } from "@/lib/art/grounds";
import { ROLE_IDS, type Role } from "@/lib/art/roles";
import type { Mix } from "@/lib/mix";

/** The four resizes only make sense together, and so do an open and shut hand. */
const TOGETHER: Role[] = [
  "ns-resize",
  "ew-resize",
  "nwse-resize",
  "nesw-resize",
];
const PAIR: Role[] = ["grab", "grabbing"];

/** Everything that changes when one pointer does. */
export const withFriends = (role: Role): Role[] =>
  [TOGETHER, PAIR].find((roles) => roles.includes(role)) ?? [role];

const UNITS = ROLE_IDS.map(withFriends).filter(
  (unit, i, all) => all.findIndex((other) => other[0] === unit[0]) === i
);

/** Pointers people look at often enough to notice a stranger. */
const NOTICED: Role[] = ["arrow", "hand", "wait", "help", "not-allowed"];

/** A rule the shuffle keeps to. */
export interface Theme {
  id: string;
  name: string;
  about: string;
  ground: Ground;
  /** Packs it may draw from. Left out, it may use all of them. */
  packs?: string[];
  /** One pack for everything, apart from a single pointer. */
  odd?: boolean;
}

export const THEMES: Theme[] = [
  {
    id: "animals",
    name: "Fur and tentacles",
    about: "One cat, one octopus, sharing a job neither applied for.",
    ground: "lilac",
    packs: ["whiskers", "tentacle"],
  },
  {
    id: "mono",
    name: "Black and white",
    about: "Three packs that never got on with paint.",
    ground: "coral",
    packs: ["onebit", "gallery", "statue"],
  },
  {
    id: "odd",
    name: "Odd one out",
    about: "Sixteen pointers from one pack, and one impostor.",
    ground: "marigold",
    odd: true,
  },
  {
    id: "handmade",
    name: "Craft table",
    about: "Wax, lino, denim, paper and a box of matches.",
    ground: "sky",
    packs: ["crayon", "garden", "stitch", "papercut", "matchstick"],
  },
  {
    id: "lunch",
    name: "Cat in the deli",
    about:
      "Seventeen snacks, and somebody who should not be behind the counter.",
    ground: "mint",
    packs: ["deli", "whiskers"],
  },
  {
    id: "site",
    name: "Site office",
    about: "Road signs, flight hardware and a drawing nobody has read.",
    ground: "slate",
    packs: ["signal", "orbit", "blueprint"],
  },
  {
    id: "spooky",
    name: "Museum after hours",
    about: "Old bones and broken marble, up past closing time.",
    ground: "plum",
    packs: ["bones", "statue"],
  },
  {
    id: "shiny",
    name: "Sweet and shiny",
    about: "Foil, chrome and wooden toys. Mind the fingerprints.",
    ground: "blush",
    packs: ["bubblegum", "chrome", "blocks"],
  },
  {
    id: "any",
    name: "Lost property",
    about: "Thirteen packs, no two alike. Nobody has come to claim them.",
    ground: "lemon",
  },
];

/** What the page opens on, so nobody meets seventeen empty choices. */
export const START: Partial<Mix> = {
  arrow: "arcade",
  hand: "whiskers",
  text: "blocks",
  wait: "deli",
  progress: "crayon",
  help: "bubblegum",
  crosshair: "signal",
  "not-allowed": "tentacle",
  move: "chrome",
  "ns-resize": "papercut",
  "ew-resize": "papercut",
  "nwse-resize": "papercut",
  "nesw-resize": "papercut",
  grab: "garden",
  grabbing: "garden",
  pen: "crayon",
  up: "matchstick",
};

function shuffled<T>(list: T[], random: () => number) {
  const next = [...list];
  for (let i = next.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [next[i], next[j]] = [next[j], next[i]];
  }
  return next;
}

/**
 * Deals a set by a theme's rule. Packs are dealt from a shuffled deck, so each
 * one turns up before any repeats. Locked pointers stay where they are.
 */
export function deal(
  theme: Theme,
  packs: string[],
  mix: Mix,
  locked: Role[] = [],
  random = Math.random
): Mix {
  const named = theme.packs?.filter((id) => packs.includes(id)) ?? [];
  const pool = named.length ? named : packs;
  const next = { ...mix };
  const give = (unit: Role[], pack: string) => {
    for (const role of unit) if (!locked.includes(role)) next[role] = pack;
  };
  if (theme.odd) {
    const [base, stranger] = shuffled(pool, random);
    for (const unit of UNITS) give(unit, base);
    const open = NOTICED.filter((role) => !locked.includes(role));
    if (open.length && stranger)
      give([open[Math.floor(random() * open.length)]], stranger);
    return next;
  }
  let deck: string[] = [];
  for (const unit of shuffled(UNITS, random)) {
    if (!deck.length) deck = shuffled(pool, random);
    give(unit, deck.pop()!);
  }
  return next;
}
