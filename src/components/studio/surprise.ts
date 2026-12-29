import {
  hotspotOf,
  mainColors,
  PATTERNS,
  START,
  type Arts,
  type Design,
  type Source,
} from "./build";
import type { MotionKind } from "./motion";
import { SHAPES } from "./shapes";

export interface Palette {
  name: string;
  ground: string;
  fill: string;
  second: string;
  line: string;
  edge: string;
}

const palette = (
  name: string,
  ground: string,
  fill: string,
  second: string,
  line: string,
  edge: string
): Palette => ({ name, ground, fill, second, line, edge });

export const PALETTES = [
  palette("Fire engine", "#9bd6ff", "#ff5436", "#ffb81f", "#111111", "#ffffff"),
  palette("Lido", "#ff9a7a", "#2a4bff", "#9bd6ff", "#101a4d", "#ffffff"),
  palette("Allotment", "#f6e45a", "#1f7a4a", "#8be3b4", "#0d2f1d", "#fff8e4"),
  palette("Sherbet", "#4b2173", "#f6e45a", "#ffc4d1", "#1d0c30", "#ff9a7a"),
  palette("Night bus", "#ffb81f", "#4b2173", "#cbb8ff", "#17091f", "#ffffff"),
  palette("Biscuit tin", "#1f7a4a", "#ffc4d1", "#ff5436", "#2b1012", "#efe8da"),
  palette("Newsprint", "#ff5436", "#efe8da", "#18181b", "#18181b", "#ffffff"),
  palette("Mint sauce", "#2a4bff", "#8be3b4", "#efe8da", "#0c2a1d", "#f6e45a"),
];

const pick = <T>(list: readonly T[]) =>
  list[Math.floor(Math.random() * list.length)];

/** Which drawing comes next, so it can be fetched before anything changes. */
export const surpriseSource = (ids: string[]): Source =>
  Math.random() < 0.65 && ids.length
    ? { kind: "art", id: pick(ids) }
    : { kind: "shape", id: pick(SHAPES).id };

/** Everything random, inside limits that were chosen because they look good. */
export function surprise(source: Source, arts: Arts, old: Design): Design {
  const colors = pick(PALETTES.filter(({ ground }) => ground !== old.ground));
  const { ground, fill, second, line, edge } = colors;
  const art = source.kind === "art";
  const own = art ? mainColors(arts[source.id] ?? "") : [];
  const round =
    source.kind === "shape" &&
    ["dot", "ring", "cross", "star"].includes(source.id);
  const sticker = Math.random() < 0.6;
  const shadow = Math.random() < 0.5;
  const motion: MotionKind = pick(
    round
      ? (["spin", "pulse", "tick", "none"] as const)
      : (["wiggle", "bob", "hop", "shake", "none"] as const)
  );
  return {
    ...START,
    source,
    swaps: own.map((from, i) => [
      from,
      i === 0 ? fill : i === 1 ? second : from,
    ]),
    fill,
    second,
    pattern: art ? "solid" : pick(PATTERNS),
    line,
    width: art ? (sticker ? 0 : 0.75) : pick([1.25, 1.5, 2]),
    edge,
    edgeWidth: sticker ? pick([1.25, 1.75]) : 0,
    shadow,
    shade: line,
    shadeX: 1.75,
    shadeY: 1.75,
    motion,
    speed: pick([0.75, 1, 1.25]),
    extra:
      !art && !round && Math.random() < 0.4
        ? {
            source: { kind: "shape", id: pick(["star", "dot", "ring"]) },
            color: second,
            size: 14,
            x: 24,
            y: 23,
          }
        : null,
    size: old.size,
    aim: hotspotOf(source, arts),
    ground,
  };
}
