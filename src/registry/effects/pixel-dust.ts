import { context2d, createStage } from "./stage";

export interface PixelDustOptions {
  target?: HTMLElement;
  /** Colours a cell steps through before it switches off. */
  colors?: string[];
  /** Side of one cell, in pixels. */
  cell?: number;
  /** Width of the path, in cells. */
  spread?: number;
  /** Seconds the longest-lived cells stay on. */
  life?: number;
}

/** A grid of cells that switch on under the pointer and crumble at random. */
export function pixelDust({
  target,
  colors = ["#ffffff", "#f6e45a", "#ff9a7a"],
  cell = 16,
  spread = 5,
  life = 1.5,
}: PixelDustOptions = {}) {
  let columns = 0;
  let rows = 0;
  /** Seconds left per cell, and how many it started with. */
  let left = new Float32Array(0);
  let full = new Float32Array(0);
  let lit: number[] = [];

  const light = (x: number, y: number, radius: number, last: number) => {
    const reach = Math.ceil(radius);
    const column = Math.floor(x / cell);
    const row = Math.floor(y / cell);
    for (let r = row - reach; r <= row + reach; r++)
      for (let c = column - reach; c <= column + reach; c++) {
        if (r < 0 || c < 0 || r >= rows || c >= columns) continue;
        const away = Math.hypot(c + 0.5 - x / cell, r + 0.5 - y / cell);
        // Solid in the middle, broken at the edge.
        if (away > radius || Math.random() < (away / radius) ** 3 * 0.9)
          continue;
        const at = r * columns + c;
        if (left[at] <= 0) lit.push(at);
        const time = last * (0.12 + Math.random() ** 1.8 * 0.88);
        if (time > left[at]) left[at] = full[at] = time;
      }
  };

  return createStage({
    target,
    resize({ width, height }) {
      columns = Math.ceil(width / cell);
      rows = Math.ceil(height / cell);
      left = new Float32Array(columns * rows);
      full = new Float32Array(columns * rows);
      lit = [];
    },
    press({ pointer }) {
      light(pointer.x, pointer.y, spread * 1.5, life * 1.4);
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
        for (let i = 1; i <= stamps; i++)
          if (Math.random() < wanted)
            light(
              pointer.x - pointer.dx * (1 - i / stamps),
              pointer.y - pointer.dy * (1 - i / stamps),
              Math.max(spread / 2, 0.75),
              life
            );
      }

      lit = lit.filter((at) => (left[at] -= dt) > 0);
      colors.forEach((color, step) => {
        context.beginPath();
        for (const at of lit) {
          const spent = 1 - left[at] / full[at];
          if (Math.floor(spent * colors.length) !== step) continue;
          context.rect(
            (at % columns) * cell,
            Math.floor(at / columns) * cell,
            cell,
            cell
          );
        }
        context.fillStyle = color;
        context.fill();
      });
      return lit.length ? undefined : false;
    },
  });
}
