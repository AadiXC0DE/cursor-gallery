import type { Ground } from "@/lib/art/grounds";

export interface Game {
  id: "quick" | "steady" | "you" | "herd";
  name: string;
  about: string;
  rules: string;
  ground: Ground;
  /** Drawings for its card. */
  art: string[];
  /** Needs a pointer that hovers, so it can't work with a finger. */
  mouseOnly: boolean;
  /** How to print a score. Lower is better in all of them. */
  unit: "s" | "ms";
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
];
