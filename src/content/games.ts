import type { Ground } from "@/lib/art/grounds";

export interface Game {
  id: "quick" | "steady" | "you" | "herd" | "spill" | "hotspot" | "laser";
  name: string;
  about: string;
  rules: string;
  ground: Ground;
  /** Drawings for its card. */
  art: string[];
  /** The rules for a finger, when they are different. */
  touch?: string;
  /** What to do, in a few words, for the countdown. */
  goal?: string;
  /** Has a round that is the same for everyone each day. This is what is the same. */
  daily?: string;
  /** How to print a score. Seconds are counted in milliseconds. */
  unit: "s" | "ms" | "px" | "%";
  /** Which way is up. Left out, a lower score is the better one. */
  higherWins?: boolean;
}

export const GAMES: Game[] = [
  {
    id: "you",
    name: "Which one is you?",
    about: "Dozens of arrows move when you do. One of them is real.",
    rules:
      "Every arrow follows your mouse, but only one does it honestly. Work out which, and touch the flag with it before another arrow does. Eight flags, more arrows each time.",
    touch:
      "Drag anywhere, like on a trackpad. Every arrow follows your finger, but only one does it honestly. Work out which, and touch the flag with it before another arrow does.",
    ground: "lemon",
    art: ["gallery~arrow", "gallery~arrow", "gallery~arrow"],
    unit: "s",
  },
  {
    id: "herd",
    name: "Herd",
    about: "You are the dog. The ducklings are not impressed.",
    rules:
      "Ducklings run from you. Use that to get every one of them into the pond, three times over, before it gets dark.",
    goal: "Chase the ducklings into the pond.",
    ground: "grass",
    art: ["dog", "extras~duckling", "extras~duckling"],
    unit: "s",
  },
  {
    id: "steady",
    name: "Steady",
    about: "Follow the line. Don’t touch the sides.",
    rules:
      "Start on the dot, stay inside the line, reach the other end. Touch the edge and the pencil snaps. You have eight pencils for five lines, each thinner than the last.",
    ground: "cobalt",
    art: ["pencil", "soldering-iron", "heron"],
    unit: "s",
  },
  {
    id: "quick",
    name: "Quick",
    about: "Twenty-four targets, and a law of nature at the end.",
    rules:
      "Hit twenty-four targets as fast as you can without missing. They get smaller. Ten misses and we take the darts away. Your results get plotted.",
    daily: "the same targets in the same places",
    ground: "tomato",
    art: ["dart", "foam-finger", "narwhal"],
    unit: "ms",
  },
  {
    id: "spill",
    name: "Spill",
    about: "Three full cups, one steady hand, and a dog in the office.",
    rules:
      "Pick up the cup at the machine and carry it to the desk. Stop or start too fast and it slops over. After seven seconds it is cold and nobody wants it.",
    ground: "coral",
    art: ["coffee", "dog", "typewriter"],
    unit: "%",
    higherWins: true,
  },
  {
    id: "hotspot",
    name: "Hotspot",
    about: "Every cursor clicks with one pixel. Find it.",
    rules:
      "Ten cursors, very large. Click the exact spot you think does the clicking. The obvious ones come first. You are scored on how far off you were, in pixels of the real thing.",
    daily: "the same ten cursors",
    ground: "lilac",
    art: ["scissors", "hand-ok", "witch-hat"],
    unit: "px",
  },
  {
    id: "laser",
    name: "Laser",
    about: "You are the red dot. Keep the cat interested for a minute.",
    rules:
      "Too close and it catches you. Too far away, or too still, and it gets bored. Three catches or one bored cat and it is over. The cat speeds up, and the furniture is not insured.",
    ground: "plum",
    art: ["cat", "extras~laser-dot", "extras~paw"],
    unit: "s",
    higherWins: true,
  },
];
