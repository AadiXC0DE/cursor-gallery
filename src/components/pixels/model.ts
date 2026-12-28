import type { Art } from "@/lib/art/types";

/** One frame: a colour or nothing for each cell, row by row. */
export type Frame = (string | null)[];

export interface Drawing {
  size: number;
  frames: Frame[];
  fps: number;
  hotspot: [number, number];
}

export const SIZES = [16, 24, 32];
export const MAX_FRAMES = 12;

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
  return [
    `name: ${name}`,
    `hotspot: ${drawing.hotspot.join(" ")}`,
    `fps: ${drawing.fps}`,
    ...colors.map((color) => `${letter.get(color)}: ${color}`),
    ...drawing.frames.map((frame) => `---\n${rows(frame)}`),
    "",
  ].join("\n");
}

/** Opens one of our sprites for editing. Hover frames are left behind. */
export function fromArt(art: Art): Drawing {
  const size = SIZES.find((value) => value >= art.box) ?? 32;
  const frames = art.nodes
    .filter(({ motion }) =>
      motion?.loop
        ? motion.loop.values.opacity?.some((value) => value > 0)
        : true
    )
    .map((group) => {
      const frame = blank(size);
      for (const { attrs } of group.children)
        for (const [, x, y, width] of attrs.d.matchAll(/M(\d+) (\d+)h(\d+)/g))
          for (let i = 0; i < Number(width); i++)
            frame[Number(y) * size + Number(x) + i] = attrs.fill;
      return frame;
    });
  return {
    size,
    frames: frames.slice(0, MAX_FRAMES),
    fps: Number(art.meta.fps ?? 4),
    hotspot: art.hotspot,
  };
}
