import type { Shape } from "./shapes";

export interface Design {
  shape: Shape | null;
  /** An uploaded image, as a data address. Used when there is no shape. */
  image: string | null;
  fill: string;
  line: string;
  /** Outline width in grid units. */
  width: number;
  /** Degrees, around the hotspot. */
  turn: number;
  shadow: boolean;
  /** Finished size in pixels. */
  size: number;
  /** Hotspot on the 32 unit grid. */
  hotspot: [number, number];
}

export const GRID = 32;

/** The design as SVG, on a 32 unit grid. */
export function draw(design: Design, size = design.size) {
  const { shape, image, fill, line, width, turn, shadow, hotspot } = design;
  const body = shape
    ? shape.body
        .replaceAll("{fill}", fill)
        .replaceAll("{line}", line)
        .replaceAll("{w}", String(width * 2))
        .replaceAll("calc3", String(3 + width * 2))
    : image
      ? `<image href="${image}" width="${GRID}" height="${GRID}" preserveAspectRatio="xMidYMid meet"/>`
      : "";
  const turned = turn
    ? `<g transform="rotate(${turn} ${hotspot[0]} ${hotspot[1]})">${body}</g>`
    : body;
  // Drawn twice instead of filtered, so every export looks the same.
  const shade =
    shadow && shape
      ? `<g transform="translate(1.4 1.8)" opacity="0.28">${turned
          .replaceAll(fill, "#000000")
          .replaceAll(line, "#000000")}</g>`
      : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${GRID} ${GRID}" fill="none">${shade}${turned}</svg>`;
}

export const pixelHotspot = ({ hotspot, size }: Design) =>
  hotspot.map((v) =>
    Math.min(size - 1, Math.max(0, Math.round((v / GRID) * size)))
  ) as [number, number];
