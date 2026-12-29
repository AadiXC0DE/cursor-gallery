import { GROUNDS } from "@/lib/art/grounds";

export const PALETTES = [
  {
    id: "house",
    name: "House",
    colors:
      "#111111 #ffffff #8c93a3 #5a3420 #e5344e #ff8a2a #ffd23f #43b45c #1f6f5c #35b6f0 #2a4bff #7b3fd1 #ff7ab8 #f7c9a3 #b0633b #241536",
  },
  {
    id: "handheld",
    name: "Handheld",
    colors: "#0f380f #306230 #8bac0f #c4d64a",
  },
  {
    id: "sixteen",
    name: "Sixteen",
    colors:
      "#000000 #1d2b53 #7e2553 #008751 #ab5236 #5f574f #c2c3c7 #fff1e8 #ff004d #ffa300 #ffec27 #00e436 #29adff #83769c #ff77a8 #ffccaa",
  },
  {
    id: "candy",
    name: "Candy",
    colors:
      "#3a1c4a #7a1f4b #d6336c #ff6fa5 #ffb3d1 #fff4f8 #ffd166 #8be3c8 #7ac7ff #b79cff",
  },
  {
    id: "dusk",
    name: "Dusk",
    colors: "#14102b #2b1f52 #57307a #96407f #d95b6a #f58a5b #ffc26b #fff0b8",
  },
  {
    id: "mono",
    name: "Mono",
    colors: "#111111 #3d3d3d #6e6e6e #a3a3a3 #d6d6d6 #ffffff",
  },
  {
    id: "grounds",
    name: "Grounds",
    colors: Object.values(GROUNDS).join(" "),
  },
].map((palette) => ({ ...palette, colors: palette.colors.split(" ") }));
