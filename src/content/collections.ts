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
      "quiet-arrow quiet-petals quiet-half quiet-stack quiet-dart quiet-ring quiet-dot quiet-target quiet-cross quiet-wedge quiet-pin quiet-blinds quiet-chevrons"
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
      "jellyfish anglerfish seahorse hermit-crab octopus pufferfish narwhal axolotl swordfish periscope message-bottle pixel-fish pixel-crab lighthouse"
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
      "yoyo slinky pinball newtons-cradle domino gumball pinwheel cuckoo-clock gyroscope snow-globe kaleidoscope hand-puppet foam-finger labyrinth"
    ),
    also: [{ label: "The Blocks pack", href: "/packs/blocks" }],
  },
  {
    id: "eighties",
    name: "Made in the eighties",
    about: "Dials, tapes and a computer that fits on a desk.",
    ground: "lemon",
    cursors: list(
      "cassette dial pixel-floppy typewriter pixel-joystick record-needle vinyl gamepad arcade-coin lava-lamp disco-ball camera alarm-clock oscilloscope"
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
      "pizza boba chopsticks ramen chili donut ice-lolly coffee asparagus carrot pixel-mushroom hand-pinch acorn"
    ),
  },
  {
    id: "quest",
    name: "A small quest",
    about: "One sword, one wizard, several bad decisions.",
    ground: "grass",
    cursors: list(
      "sword pixel-wizard pixel-chest pixel-dragon pixel-map pixel-slime saber pixel-potion key pixel-bomb crown pixel-fireball gem pixel-heart"
    ),
    also: [{ label: "The Arcade pack", href: "/packs/arcade" }],
  },
  {
    id: "space",
    name: "A long way up",
    about: "Past the clouds and most of the way to somewhere else.",
    ground: "ink",
    cursors: list(
      "astronaut rocket ufo planet pixel-alien pixel-ufo moon moon-phase pixel-rocket hot-air-balloon paper-plane cloud atom radar"
    ),
  },
  {
    id: "slow",
    name: "Slow down",
    about: "Cursors in no particular hurry, for pages that aren’t either.",
    ground: "lilac",
    cursors: list(
      "zen snail sloth lantern pixel-turtle origami-crane dandelion lava-lamp moon koi hourglass coffee jellyfish cactus"
    ),
    also: [{ label: "Grass", href: "/effects/grass" }],
  },
  {
    id: "workshop",
    name: "Workshop",
    about: "Tools with a proper tip on them, so they click where they point.",
    ground: "sky",
    cursors: list(
      "pencil screwdriver scissors soldering-iron pneumatic-drill tape-measure paintbrush fountain-pen trowel match drafting-compass caliper magnifier gear-train"
    ),
    also: [{ label: "The Blueprint pack", href: "/packs/blueprint" }],
  },
  {
    id: "kitchen",
    name: "Something’s burning",
    about: "A kitchen where everything goes off at once, mostly on purpose.",
    ground: "mint",
    cursors: list(
      "toaster egg kettle whisk frying-pan ramen chopsticks coffee match chili flame gumball"
    ),
  },
  {
    id: "stationery",
    name: "The stationery cupboard",
    about: "Borrowed from work. The stapler came willingly and still bites.",
    ground: "lilac",
    cursors: list(
      "stapler highlighter rubber-stamp paperclip tape-measure pencil fountain-pen scissors drafting-compass typewriter magnifier paper-plane"
    ),
    also: [{ label: "The Blueprint pack", href: "/packs/blueprint" }],
  },
  {
    id: "zoo",
    name: "Please don’t feed them",
    about: "Beaks, tongues and one set of teeth, all pointed at your links.",
    ground: "coral",
    cursors: list(
      "crocodile flamingo chameleon giraffe toucan hedgehog sloth axolotl penguin pixel-snake pixel-dino owl"
    ),
  },
  {
    id: "sports-day",
    name: "Sports day",
    about: "It’s the taking part that counts. The bowling pin disagrees.",
    ground: "grass",
    cursors: list(
      "tennis-racket bowling golf foam-finger dart yoyo pinball domino hand-fist-bump arcade-coin pixel-joystick crown"
    ),
  },
  {
    id: "campsite",
    name: "A night in a tent",
    about: "One fire, one lantern and a noise nobody wants to go and check.",
    ground: "slate",
    cursors: list(
      "pixel-campfire pixel-lantern metal-detector pixel-storm pixel-map compass tree owl hedgehog moon match pixel-ufo"
    ),
    also: [{ label: "Spotlight", href: "/effects/spotlight" }],
  },
  {
    id: "band-practice",
    name: "Band practice",
    about: "Everyone turned up. Nobody agreed on the song.",
    ground: "blush",
    cursors: list(
      "trumpet violin drumstick maracas hand-rock metronome vinyl cassette record-needle disco-ball pixel-parrot quiet-bars"
    ),
  },
  {
    id: "allotment",
    name: "The allotment",
    about: "Something is eating the carrots, and the gnome isn’t talking.",
    ground: "sky",
    cursors: list(
      "sunflower garden-gnome mole watering-can venus-flytrap trowel carrot asparagus dandelion bee ladybug snail pixel-plant"
    ),
    also: [{ label: "Grass", href: "/effects/grass" }],
  },
  {
    id: "high-street",
    name: "The high street",
    about: "Ten minutes on the meter and a pigeon that wants your lunch.",
    ground: "lilac",
    cursors: list(
      "taxi pigeon parking-meter street-lamp pixel-tram traffic-light ice-cream umbrella coffee pizza arrow-sign hand-wave pixel-slots"
    ),
  },
  {
    id: "castle",
    name: "Trouble at the castle",
    about: "Two knights, one egg and a pumpkin on its way over the wall.",
    ground: "plum",
    cursors: list(
      "jousting-knight dragon-egg trebuchet pixel-knight genie-lamp pixel-cannon pixel-bubble-dragon pixel-dragon pixel-portal wand crown sword key"
    ),
    also: [{ label: "The Arcade pack", href: "/packs/arcade" }],
  },
];
