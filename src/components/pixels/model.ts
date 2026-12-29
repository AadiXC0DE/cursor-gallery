import type { Art } from "@/lib/art/types";

/** One frame: a colour or nothing for each cell, row by row. */
export type Frame = (string | null)[];

export interface Drawing {
  size: number;
  frames: Frame[];
  fps: number;
  hotspot: [number, number];
  /** How many beats each frame stays up. Missing means one. */
  holds?: number[];
}

export const MAX_HOLD = 8;
export const SIZES = [16, 24, 32];
export const MAX_FRAMES = 12;
export const MAX_FPS = 15;

export const blank = (size: number): Frame =>
  Array.from({ length: size * size }, () => null);

export const empty = (size = 16): Drawing => ({
  size,
  frames: [blank(size)],
  fps: 4,
  hotspot: [0, 0],
});

/** Paints every connected cell of the same colour. */
export function fill(
  frame: Frame,
  size: number,
  index: number,
  color: string | null
): Frame {
  const from = frame[index];
  if (from === color) return frame;
  const next = [...frame];
  const queue = [index];
  while (queue.length) {
    const at = queue.pop()!;
    if (next[at] !== from) continue;
    next[at] = color;
    const x = at % size;
    if (x > 0) queue.push(at - 1);
    if (x < size - 1) queue.push(at + 1);
    if (at >= size) queue.push(at - size);
    if (at < size * (size - 1)) queue.push(at + size);
  }
  return next;
}

/** Cells on the straight line between two, so a fast stroke has no gaps. */
export function line(size: number, from: number, to: number): number[] {
  let x = from % size;
  let y = Math.floor(from / size);
  const endX = to % size;
  const endY = Math.floor(to / size);
  const dx = Math.abs(endX - x);
  const dy = -Math.abs(endY - y);
  const sx = x < endX ? 1 : -1;
  const sy = y < endY ? 1 : -1;
  let error = dx + dy;
  const cells = [];
  for (;;) {
    cells.push(y * size + x);
    if (x === endX && y === endY) return cells;
    const twice = error * 2;
    if (twice >= dy) {
      error += dy;
      x += sx;
    }
    if (twice <= dx) {
      error += dx;
      y += sy;
    }
  }
}

export const flip = (frame: Frame, size: number): Frame =>
  frame.map((_, i) => {
    const x = i % size;
    return frame[i - x + (size - 1 - x)];
  });

/** A quarter turn clockwise. */
export const rotate = (frame: Frame, size: number): Frame =>
  frame.map(
    (_, i) => frame[(size - 1 - (i % size)) * size + Math.floor(i / size)]
  );

/** The outline of a box between two corners, or all of it. */
export function rectangle(
  size: number,
  from: number,
  to: number,
  solid = false
): number[] {
  const [left, right] = [from % size, to % size].sort((a, b) => a - b);
  const [top, bottom] = [from, to]
    .map((cell) => Math.floor(cell / size))
    .sort((a, b) => a - b);
  const cells = [];
  for (let y = top; y <= bottom; y++)
    for (let x = left; x <= right; x++)
      if (solid || y === top || y === bottom || x === left || x === right)
        cells.push(y * size + x);
  return cells;
}

/** Lighter leans warm and darker leans blue, so shading stays colourful. */
export function shade(color: string, lighter: boolean): string {
  const target = lighter ? [255, 246, 205] : [24, 14, 62];
  return `#${target
    .map((goal, i) => {
      const from = parseInt(color.slice(1 + i * 2, 3 + i * 2), 16);
      return Math.round(from + (goal - from) * 0.2)
        .toString(16)
        .padStart(2, "0");
    })
    .join("")}`;
}

/** Swaps one colour for another in every frame. */
export const swapColor = (
  drawing: Drawing,
  from: string,
  to: string
): Drawing => ({
  ...drawing,
  frames: drawing.frames.map((frame) =>
    frame.map((color) => (color === from ? to : color))
  ),
});

/** Every colour in use, most used first. */
export function colorsIn(drawing: Drawing): string[] {
  const count = new Map<string, number>();
  for (const color of drawing.frames.flat())
    if (color) count.set(color, (count.get(color) ?? 0) + 1);
  return [...count].sort((a, b) => b[1] - a[1]).map(([color]) => color);
}

export const isBlank = (drawing: Drawing) =>
  drawing.frames.every((frame) => frame.every((color) => !color));

const HEX = /^#[0-9a-f]{6}$/i;
const whole = (value: unknown, low: number, high: number) =>
  Math.min(high, Math.max(low, Math.floor(Number(value)) || 0));

export const holdsOf = ({ frames, holds }: Drawing): number[] =>
  frames.map((_, i) => holds?.[i] ?? 1);

/** Reads a saved drawing, or nothing if it isn't one. */
export function restore(json: string): Drawing | null {
  try {
    const saved = JSON.parse(json) as Drawing;
    const cells = saved.size * saved.size;
    const fine =
      SIZES.includes(saved.size) &&
      saved.frames.length > 0 &&
      saved.frames.every(
        (frame) =>
          frame.length === cells &&
          frame.every((color) => color === null || HEX.test(color))
      ) &&
      saved.fps > 0 &&
      saved.hotspot.length === 2;
    if (!fine) return null;
    return {
      size: saved.size,
      frames: saved.frames.slice(0, MAX_FRAMES),
      fps: whole(saved.fps, 1, MAX_FPS),
      hotspot: [
        whole(saved.hotspot[0], 0, saved.size - 1),
        whole(saved.hotspot[1], 0, saved.size - 1),
      ],
      holds: saved.frames
        .slice(0, MAX_FRAMES)
        .map((_, i) => whole(saved.holds?.[i] ?? 1, 1, MAX_HOLD)),
    };
  } catch {
    return null;
  }
}

/** Moves everything one step. Whatever leaves one side returns on the other. */
export const shift = (
  frame: Frame,
  size: number,
  dx: number,
  dy: number
): Frame =>
  frame.map((_, i) => {
    const x = ((i % size) - dx + size) % size;
    const y = (Math.floor(i / size) - dy + size) % size;
    return frame[y * size + x];
  });

/** Changes the canvas and keeps the drawing in its top left corner. */
export function resize(drawing: Drawing, size: number): Drawing {
  return {
    ...drawing,
    size,
    hotspot: drawing.hotspot.map((v) => Math.min(v, size - 1)) as [
      number,
      number,
    ],
    frames: drawing.frames.map((frame) =>
      blank(size).map((_, i) => {
        const x = i % size;
        const y = Math.floor(i / size);
        return x < drawing.size && y < drawing.size
          ? frame[y * drawing.size + x]
          : null;
      })
    ),
  };
}

const LETTERS =
  "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** The text format from docs/drawing.md, ready for a pull request. */
export function toSprite(drawing: Drawing, name = "My cursor") {
  const colors = [
    ...new Set(drawing.frames.flat().filter((color) => color !== null)),
  ];
  if (colors.length > LETTERS.length) throw new Error("Too many colours");
  const letter = new Map(colors.map((color, i) => [color, LETTERS[i]]));
  const rows = (frame: Frame) =>
    Array.from({ length: drawing.size }, (_, y) =>
      frame
        .slice(y * drawing.size, (y + 1) * drawing.size)
        .map((color) => (color ? letter.get(color) : "."))
        .join("")
    ).join("\n");
  const holds = holdsOf(drawing);
  return [
    `name: ${name}`,
    `hotspot: ${drawing.hotspot.join(" ")}`,
    `fps: ${drawing.fps}`,
    ...colors.map((color) => `${letter.get(color)}: ${color}`),
    // The format has no durations, so a held frame is written out again.
    ...drawing.frames.flatMap((frame, i) =>
      Array.from({ length: holds[i] }, () => `---\n${rows(frame)}`)
    ),
    "",
  ].join("\n");
}

/** Opens one of our sprites for editing. Hover frames are left behind. */
export function fromArt(art: Art): Drawing {
  const size = SIZES.find((value) => value >= art.box);
  if (!size) throw new Error("Too big for the canvas");
  const frames = art.nodes
    // The gallery wraps a sprite so that it can be pressed.
    .flatMap((node) => (node.motion?.press ? node.children : node))
    .filter(({ motion }) =>
      motion?.loop
        ? motion.loop.values.opacity?.some((value) => value > 0)
        : true
    )
    .map((group) => {
      const frame = blank(size);
      for (const { attrs } of group.children) {
        if (!HEX.test(attrs.fill)) throw new Error("Not a plain colour");
        for (const [, x, y, width] of attrs.d.matchAll(/M(\d+) (\d+)h(\d+)/g))
          for (let i = 0; i < Number(width); i++)
            frame[Number(y) * size + Number(x) + i] = attrs.fill;
      }
      return frame;
    });
  // The same frame twice in a row is one frame, held.
  const kept: Frame[] = [];
  const holds: number[] = [];
  for (const frame of frames) {
    const last = kept.at(-1);
    if (
      last?.every((color, i) => color === frame[i]) &&
      holds[holds.length - 1] < MAX_HOLD
    )
      holds[holds.length - 1]++;
    else {
      kept.push(frame);
      holds.push(1);
    }
  }
  return {
    size,
    frames: kept.slice(0, MAX_FRAMES),
    holds: holds.slice(0, MAX_FRAMES),
    fps: whole(art.meta.fps ?? 4, 1, MAX_FPS),
    // A few sprites click between two cells. Here it has to be one of them.
    hotspot: [
      whole(art.hotspot[0], 0, size - 1),
      whole(art.hotspot[1], 0, size - 1),
    ],
  };
}
