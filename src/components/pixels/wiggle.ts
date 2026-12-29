import { blank, type Drawing, type Frame } from "./model";

export const WIGGLES = ["bob", "blink", "wobble"] as const;
export type Wiggle = (typeof WIGGLES)[number];

const light = (color: string) =>
  [1, 3, 5].reduce((sum, i) => sum + parseInt(color.slice(i, i + 2), 16), 0) /
  765;

/** Slides whole rows. Nothing wraps round, so nothing appears from nowhere. */
const slide = (
  frame: Frame,
  size: number,
  by: (y: number) => [number, number]
): Frame =>
  frame.map((_, i) => {
    const y = Math.floor(i / size);
    const [dx, dy] = by(y);
    const [x, from] = [(i % size) - dx, y - dy];
    return x < 0 || x >= size || from < 0 || from >= size
      ? null
      : frame[from * size + x];
  });

/** The rows and columns the drawing reaches. */
function extent(frame: Frame, size: number) {
  const cells = frame.flatMap((color, i) => (color ? [i] : []));
  const xs = cells.map((i) => i % size);
  const ys = cells.map((i) => Math.floor(i / size));
  return {
    top: Math.min(...ys),
    bottom: Math.max(...ys),
    left: Math.min(...xs),
    right: Math.max(...xs),
  };
}

interface Blob {
  cells: number[];
  color: string;
  /** The colour around it, or nothing when it touches the outside. */
  around: string | null;
}

function blobs(frame: Frame, size: number): Blob[] {
  const seen = new Set<number>();
  const found: Blob[] = [];
  frame.forEach((color, start) => {
    if (!color || seen.has(start)) return;
    const cells: number[] = [];
    const edge = new Map<string, number>();
    let open = false;
    const queue = [start];
    seen.add(start);
    while (queue.length) {
      const at = queue.pop()!;
      cells.push(at);
      const x = at % size;
      for (const [near, inside] of [
        [at - 1, x > 0],
        [at + 1, x < size - 1],
        [at - size, at >= size],
        [at + size, at < size * (size - 1)],
      ] as const) {
        const other = inside ? frame[near] : null;
        if (!other) open = true;
        else if (other !== color) edge.set(other, (edge.get(other) ?? 0) + 1);
        else if (!seen.has(near)) {
          seen.add(near);
          queue.push(near);
        }
      }
    }
    const around = [...edge].sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;
    found.push({ cells, color, around: open ? null : around });
  });
  return found;
}

/** Two small matching marks, level with each other, are probably eyes. */
export function findEyes(frame: Frame, size: number): Blob[] | null {
  const small = blobs(frame, size).filter(
    ({ cells, color, around }) =>
      around &&
      cells.length <= size / 2 &&
      Math.abs(light(color) - light(around)) > 0.25
  );
  const top = ({ cells }: Blob) => Math.floor(Math.min(...cells) / size);
  let best: Blob[] | null = null;
  for (const one of small)
    for (const two of small) {
      const gap = (two.cells[0] % size) - (one.cells[0] % size);
      if (
        gap >= 2 &&
        one.color === two.color &&
        one.around === two.around &&
        one.cells.length === two.cells.length &&
        top(one) === top(two) &&
        (!best || light(one.color) < light(best[0].color))
      )
        best = [one, two];
    }
  return best;
}

function shut(frame: Frame, size: number, eyes: Blob[]): Frame {
  const next = [...frame];
  for (const { cells, color, around } of eyes) {
    const low = Math.max(...cells.map((i) => Math.floor(i / size)));
    const tall = cells.some((i) => Math.floor(i / size) !== low);
    for (const i of cells)
      next[i] = tall && Math.floor(i / size) === low ? color : around;
  }
  return next;
}

/** Turns one frame into a short loop, or nothing when it can't. */
export function wiggle(
  drawing: Drawing,
  at: number,
  kind: Wiggle
): Drawing | null {
  const { size } = drawing;
  const rest = drawing.frames[at] ?? blank(size);
  if (!rest.some(Boolean)) return null;
  const { top, bottom, left, right } = extent(rest, size);
  const waist = Math.round(top + (bottom - top) * 0.6);
  let frames: Frame[];
  let holds: number[];
  if (kind === "bob") {
    // Losing one row at the waist reads as a knee bend.
    const squash = rest.map((_, i) => {
      const y = Math.floor(i / size);
      return y > waist ? rest[i] : y > 0 ? rest[i - size] : null;
    });
    const up = top > 0 && slide(rest, size, () => [0, -1]);
    frames = up ? [rest, up, rest, squash] : [rest, squash];
    holds = up ? [1, 2, 1, 1] : [2, 2];
  } else if (kind === "blink") {
    const eyes = findEyes(rest, size);
    if (!eyes) return null;
    frames = [rest, shut(rest, size, eyes)];
    holds = [8, 1];
  } else {
    const lean = (dx: number) =>
      slide(rest, size, (y) => [y <= waist ? dx : 0, 0]);
    frames = [
      rest,
      ...(left > 0 ? [lean(-1)] : []),
      rest,
      ...(right < size - 1 ? [lean(1)] : []),
    ];
    // No room on either side, and leaning would cut the edges off.
    if (frames.length === 2) return null;
    holds = frames.map(() => 1);
  }
  return { ...drawing, frames, holds, fps: 6 };
}
