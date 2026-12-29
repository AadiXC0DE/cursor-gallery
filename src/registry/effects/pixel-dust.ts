import { context2d, createStage } from "./stage";

export interface PixelDustOptions {
  target?: HTMLElement;
  /** Colours of the layers, in the order they are laid down. */
  colors?: string[];
  /** Side of one cell, in pixels. */
  cell?: number;
  /** Width of the path, in cells. */
  spread?: number;
  /** Seconds the path holds together before it crumbles. */
  life?: number;
}

/** Seconds per step of the falling sand. */
const TICK = 1 / 50;
/** Pixels of movement before the next colour comes up. */
const LAYER = 420;

/** Square sand. It hangs where you drew it, crumbles, and piles up in layers. */
export function pixelDust({
  target,
  colors = ["#ffffff", "#f6e45a", "#ff9a7a"],
  cell = 16,
  spread = 5,
  life = 1.5,
}: PixelDustOptions = {}) {
  let columns = 0;
  let rows = 0;
  /** Colour number of each cell, from 1. 0 is empty. */
  let sand = new Uint8Array(0);
  /** Seconds until it lets go, or once it lies on the pile, until it is gone. */
  let hold = new Float32Array(0);
  /** 0 hanging, 1 falling, 2 lying on the pile, 3 slipping down the pile. */
  let state = new Uint8Array(0);
  let owed = 0;
  let travelled = 0;
  let step = 0;

  const lay = (x: number, y: number, radius: number, last: number) => {
    const reach = Math.ceil(radius);
    const column = Math.floor(x / cell);
    const row = Math.floor(y / cell);
    const color = 1 + (Math.floor(travelled / LAYER) % colors.length);
    for (let r = row - reach; r <= row + reach; r++)
      for (let c = column - reach; c <= column + reach; c++) {
        if (r < 0 || c < 0 || r >= rows || c >= columns) continue;
        const away = Math.hypot(c + 0.5 - x / cell, r + 0.5 - y / cell);
        // Solid in the middle, broken at the edge.
        if (away > radius || Math.random() < (away / radius) ** 3 * 0.9)
          continue;
        const at = r * columns + c;
        if (sand[at] && state[at] === 0) continue;
        sand[at] = color;
        state[at] = 0;
        // The rim goes first and the core hangs on.
        hold[at] =
          last * (0.2 + 0.5 * (1 - away / radius) + Math.random() * 0.3);
      }
  };

  /** Moves a grain if the way is clear. */
  const shift = (from: number, to: number) => {
    if (sand[to]) return false;
    sand[to] = sand[from];
    hold[to] = hold[from];
    state[to] = state[from] >= 2 ? 3 : 1;
    sand[from] = 0;
    return true;
  };

  const settle = () => {
    step++;
    // From the bottom up, so a column falls together instead of stretching.
    for (let r = rows - 1; r >= 0; r--)
      for (let n = 0; n < columns; n++) {
        // Alternating direction keeps the heaps from leaning.
        const c = step % 2 ? n : columns - 1 - n;
        const at = r * columns + c;
        if (!sand[at] || (state[at] === 0 && hold[at] > 0)) continue;
        if (r < rows - 1) {
          const down = at + columns;
          if (shift(at, down)) continue;
          // Resting on something that still hangs in the air: slide off it.
          const side = Math.random() < 0.5 ? 1 : -1;
          if (c + side >= 0 && c + side < columns && shift(at, down + side))
            continue;
          if (c - side >= 0 && c - side < columns && shift(at, down - side))
            continue;
        }
        if (state[at] < 2) hold[at] = life * (0.2 + Math.random() * 0.8);
        state[at] = 2;
      }
  };

  return createStage({
    target,
    resize({ width, height }) {
      columns = Math.ceil(width / cell);
      rows = Math.ceil(height / cell);
      sand = new Uint8Array(columns * rows);
      hold = new Float32Array(columns * rows);
      state = new Uint8Array(columns * rows);
    },
    press({ pointer }) {
      // A bucketful, in the next colour.
      travelled += LAYER;
      lay(pointer.x, pointer.y, spread * 1.3, life * 0.35);
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);

      const moved = Math.hypot(pointer.dx, pointer.dy);
      if (pointer.inside && moved > 0) {
        // Two stamps per cell of travel, however fast the frames come.
        const wanted = (moved / cell) * 2;
        const stamps = Math.min(Math.ceil(wanted), 80);
        // A quick flick spreads the same sand thinner.
        const rush = moved / dt;
        const radius = Math.max(
          (spread / 2) * (1.15 - rush / (rush + 2600)),
          0.75
        );
        for (let i = 1; i <= stamps; i++) {
          travelled += moved / stamps;
          if (Math.random() < wanted)
            lay(
              pointer.x - pointer.dx * (1 - i / stamps),
              pointer.y - pointer.dy * (1 - i / stamps),
              radius,
              life
            );
        }
      }

      for (owed += dt; owed >= TICK; owed -= TICK) settle();

      let live = false;
      const paths = colors.map(() => new Path2D());
      for (let at = 0; at < sand.length; at++) {
        if (!sand[at]) continue;
        live = true;
        // The pile wears away from the top. Nothing goes from under the rest.
        const buried = state[at] === 2 && at >= columns && sand[at - columns];
        if (state[at] !== 1 && !buried) hold[at] -= dt;
        if (state[at] === 2 && !buried && hold[at] <= 0) {
          sand[at] = 0;
          continue;
        }
        const x = (at % columns) * cell;
        const y = Math.floor(at / columns) * cell;
        // The last moments on the pile are spent shrinking into the floor.
        const left =
          state[at] === 2 && !buried ? Math.min(hold[at] / 0.25, 1) : 1;
        const side = Math.ceil(cell * left);
        paths[sand[at] - 1].rect(
          x + (cell - side) / 2,
          y + cell - side,
          side,
          side
        );
      }
      paths.forEach((path, i) => {
        context.fillStyle = colors[i];
        context.fill(path);
      });
      return live ? undefined : false;
    },
  });
}
