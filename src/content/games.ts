import type { Ground } from "@/lib/art/grounds";

export interface Game {
  id: "quick" | "steady" | "you" | "herd" | "spill" | "hotspot" | "laser";
  name: string;
  about: string;
  rules: string;
  ground: Ground;
  /** Drawings for its card. */
  art: string[];
  /** Needs a pointer that hovers, so it can't work with a finger. */
  mouseOnly: boolean;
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
      "Every arrow follows your mouse, but only one does it honestly. Work out which, and touch the flag with it. Eight flags, more arrows each time.",
    ground: "lemon",
    art: ["gallery~arrow", "gallery~arrow", "gallery~arrow"],
    mouseOnly: true,
    unit: "s",
  },
  {
    id: "herd",
    name: "Herd",
    about: "You are the dog. The ducklings are not impressed.",
    rules:
      "Ducklings run from you. Use that to get every one of them into the pond, three times over.",
    ground: "grass",
    art: ["dog", "extras~duckling", "extras~duckling"],
    mouseOnly: false,
    unit: "s",
  },
  {
    id: "steady",
    name: "Steady",
    about: "Follow the line. Don’t touch the sides.",
    rules:
      "Start on the dot, stay inside the line, reach the other end. Touch the edge and you go back. Five lines, each thinner than the last.",
    ground: "cobalt",
    art: ["pencil", "soldering-iron", "heron"],
    mouseOnly: true,
    unit: "s",
  },
  {
    id: "quick",
    name: "Quick",
    about: "Twenty-four targets, and a law of nature at the end.",
    rules:
      "Hit twenty-four targets as fast as you can without missing. They get smaller. Your results get plotted.",
    ground: "tomato",
    art: ["dart", "foam-finger", "narwhal"],
    mouseOnly: false,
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
    mouseOnly: false,
    unit: "%",
    higherWins: true,
  },
  {
    id: "hotspot",
    name: "Hotspot",
    about: "Every cursor clicks with one pixel. Find it.",
    rules:
      "Ten cursors, very large. Click the exact spot you think does the clicking. You are scored on how far off you were, in pixels of the real thing.",
    ground: "lilac",
    art: ["scissors", "hand-ok", "witch-hat"],
    mouseOnly: false,
    unit: "px",
  },
  {
    id: "laser",
    name: "Laser",
    about: "You are the red dot. Keep the cat interested for a minute.",
    rules:
      "Too close and it catches you. Too far away, or too still, and it gets bored. Three catches or one bored cat and it is over. The cat speeds up.",
    ground: "plum",
    art: ["cat", "extras~laser-dot", "extras~paw"],
    mouseOnly: false,
    unit: "s",
    higherWins: true,
  },
];
