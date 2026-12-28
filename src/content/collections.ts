import type { Ground } from "@/lib/art/grounds";

export interface Collection {
  id: string;
  name: string;
  about: string;
  ground: Ground;
  /** Cursor ids, best first. The first four are its cover. */
  cursors: string[];
  /** Things from the rest of the site that go with it. */
  also?: { label: string; href: string }[];
}

const list = (ids: string) => ids.trim().split(/\s+/);

export const COLLECTIONS: Collection[] = [
  {
    id: "portfolio",
    name: "Dressed for work",
    about:
      "Plain shapes that do one thing well. These are the ones to put on a real site.",
    ground: "bone",
    cursors: list(
      "quiet-arrow quiet-petals quiet-half quiet-stack quiet-dart quiet-ring quiet-dot quiet-target quiet-cross quiet-wedge quiet-pin quiet-orbit"
    ),
    also: [{ label: "The Gallery pack", href: "/packs/gallery" }],
  },
  {
    id: "haunted",
    name: "Haunted house",
    about: "For the last week of October, or all year if that’s who you are.",
    ground: "plum",
    cursors: list(
      "ghost witch-hat skull pixel-bat hand-skeleton potion pixel-ghost crystal-ball hand-ghost pixel-eye match owl"
    ),
    also: [
      { label: "The Tube pack", href: "/packs/tube" },
      { label: "Spotlight", href: "/effects/spotlight" },
    ],
  },
  {
    id: "under-water",
    name: "Under water",
    about: "Things that float, swim or would rather be left alone.",
    ground: "cobalt",
    cursors: list(
      "jellyfish octopus pufferfish narwhal koi swordfish pixel-fish pixel-crab rubber-duck heron lighthouse soap-bubble"
    ),
    also: [
      { label: "Bubbles", href: "/effects/bubbles" },
      { label: "Ripple", href: "/effects/ripple" },
    ],
  },
  {
    id: "toy-box",
    name: "Toy box",
    about: "Everything in here is better with a bit of a poke.",
    ground: "marigold",
    cursors: list(
      "yoyo slinky pinball newtons-cradle domino pinwheel gyroscope snow-globe kaleidoscope hand-puppet foam-finger labyrinth"
    ),
    also: [{ label: "The Blocks pack", href: "/packs/blocks" }],
  },
  {
    id: "eighties",
    name: "Made in the eighties",
    about: "Dials, tapes and a computer that fits on a desk.",
    ground: "lemon",
    cursors: list(
      "cassette dial pixel-floppy typewriter vinyl gamepad arcade-coin lava-lamp disco-ball camera alarm-clock oscilloscope"
    ),
    also: [
      { label: "The One Bit pack", href: "/packs/onebit" },
      { label: "Snake", href: "/effects/snake" },
    ],
  },
  {
    id: "lunch",
    name: "Lunch",
    about: "Don’t point with your food. Unless it’s these.",
    ground: "tomato",
    cursors: list(
      "pizza boba chopsticks chili donut ice-lolly coffee asparagus carrot pixel-mushroom hand-pinch acorn"
    ),
  },
  {
    id: "quest",
    name: "A small quest",
    about: "One sword, one wizard, several bad decisions.",
    ground: "grass",
    cursors: list(
      "sword pixel-wizard pixel-chest pixel-slime saber pixel-potion key pixel-bomb crown pixel-fireball gem pixel-heart"
    ),
    also: [{ label: "The Arcade pack", href: "/packs/arcade" }],
  },
  {
    id: "space",
    name: "A long way up",
    about: "Past the clouds and most of the way to somewhere else.",
    ground: "ink",
    cursors: list(
      "astronaut rocket ufo planet moon moon-phase pixel-rocket hot-air-balloon paper-plane cloud atom radar"
    ),
  },
  {
    id: "slow",
    name: "Slow down",
    about: "Cursors in no particular hurry, for pages that aren’t either.",
    ground: "lilac",
    cursors: list(
      "zen snail lantern origami-crane dandelion lava-lamp moon koi hourglass coffee jellyfish cactus"
    ),
    also: [{ label: "Grass", href: "/effects/grass" }],
  },
  {
    id: "workshop",
    name: "Workshop",
    about: "Tools with a proper tip on them, so they click where they point.",
    ground: "sky",
    cursors: list(
      "pencil screwdriver scissors soldering-iron paintbrush fountain-pen trowel match drafting-compass caliper magnifier gear-train"
    ),
    also: [{ label: "The Blueprint pack", href: "/packs/blueprint" }],
  },
];
