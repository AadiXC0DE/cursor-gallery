/** The flat colours cursors are shown on. Pick one that lets the drawing pop. */
export const GROUNDS = {
  tomato: "#ff5436",
  coral: "#ff9a7a",
  marigold: "#ffb81f",
  lemon: "#f6e45a",
  mint: "#8be3b4",
  grass: "#1f7a4a",
  sky: "#9bd6ff",
  cobalt: "#2a4bff",
  lilac: "#cbb8ff",
  plum: "#4b2173",
  blush: "#ffc4d1",
  bone: "#efe8da",
  slate: "#5b6472",
  ink: "#18181b",
} as const;

export type Ground = keyof typeof GROUNDS;

/** Grounds dark enough to need light text. */
export const DARK_GROUNDS: Ground[] = [
  "grass",
  "cobalt",
  "plum",
  "slate",
  "ink",
];
