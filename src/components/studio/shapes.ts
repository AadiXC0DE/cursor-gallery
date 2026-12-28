/**
 * Starting points for the studio, on a 32 by 32 grid. `{fill}` and `{line}`
 * are swapped for the chosen colours; `{w}` for the outline width.
 */
export interface Shape {
  id: string;
  name: string;
  hotspot: [number, number];
  body: string;
}

const outlined = (d: string) =>
  `<path d="${d}" fill="{line}" stroke="{line}" stroke-width="{w}" stroke-linejoin="round"/><path d="${d}" fill="{fill}"/>`;

export const SHAPES: Shape[] = [
  {
    id: "classic",
    name: "Classic",
    hotspot: [5, 4],
    body: outlined(
      "M5 4 L5 25 L10.4 20.2 L14 28 L18.2 26.1 L14.7 18.6 L22 18 Z"
    ),
  },
  {
    id: "dart",
    name: "Dart",
    hotspot: [5, 5],
    body: outlined("M5 5 L27 13.5 L17 17 L13.5 27 Z"),
  },
  {
    id: "wedge",
    name: "Wedge",
    hotspot: [5, 5],
    body: outlined("M5 5 L26 5 L5 26 Z"),
  },
  {
    id: "leaf",
    name: "Leaf",
    hotspot: [5, 5],
    body: outlined(
      "M5 5 C18 4 27 10 27 18.5 A8.5 8.5 0 0 1 18.5 27 C10 27 4 18 5 5 Z"
    ),
  },
  {
    id: "drop",
    name: "Drop",
    hotspot: [6, 4],
    body: outlined(
      "M6 4 C7 12 6 16 8.6 21.4 A9 9 0 0 0 24.6 13 C20 7.6 13 7 6 4 Z"
    ),
  },
  {
    id: "bolt",
    name: "Bolt",
    hotspot: [6, 4],
    body: outlined("M6 4 L20 10.5 L15 14.5 L26 19 L11 28 L14.5 20.5 L7 18 Z"),
  },
  {
    id: "dot",
    name: "Dot",
    hotspot: [16, 16],
    body: `<circle cx="16" cy="16" r="6" fill="{fill}" stroke="{line}" stroke-width="{w}" paint-order="stroke"/>`,
  },
  {
    id: "ring",
    name: "Ring",
    hotspot: [16, 16],
    body: `<circle cx="16" cy="16" r="9" stroke="{line}" stroke-width="calc3"/><circle cx="16" cy="16" r="9" stroke="{fill}" stroke-width="3"/><circle cx="16" cy="16" r="1.6" fill="{fill}"/>`,
  },
  {
    id: "cross",
    name: "Cross",
    hotspot: [16, 16],
    body: outlined(
      "M14.6 4 H17.4 V14.6 H28 V17.4 H17.4 V28 H14.6 V17.4 H4 V14.6 H14.6 Z"
    ),
  },
  {
    id: "star",
    name: "Star",
    hotspot: [16, 16],
    body: outlined(
      "M16 3.6 L19 13 L28.4 16 L19 19 L16 28.4 L13 19 L3.6 16 L13 13 Z"
    ),
  },
];
