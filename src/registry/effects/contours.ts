import { context2d, createStage, ease } from "./stage";

export interface ContoursOptions {
  target?: HTMLElement;
  /** Lines on low ground. */
  color?: string;
  /** Lines on the hill under the pointer. */
  accent?: string;
  /** Height between two lines. Smaller means more of them. */
  step?: number;
  /** How wide the hill is, in pixels. */
  radius?: number;
}

/** Pixels between samples of the land. */
const CELL = 12;
/** Which sides of a cell a line crosses, by which corners are above it. */
const SIDES = [
  [],
  [3, 0],
  [0, 1],
  [3, 1],
  [1, 2],
  [3, 0, 1, 2],
  [0, 2],
  [3, 2],
  [2, 3],
  [2, 0],
  [0, 1, 2, 3],
  [2, 1],
  [1, 3],
  [1, 0],
  [0, 3],
  [],
];

/** A walker's map that grows a hill wherever the pointer goes. */
export function contours({
  target,
  color = "#1f7a4a",
  accent = "#ff5436",
  step = 0.12,
  radius = 170,
}: ContoursOptions = {}) {
  let columns = 0;
  let rows = 0;
  let land = new Float32Array(0);
  let height = new Float32Array(0);
  let rise = 0;
  let placed = false;
  // The peak keeps up; the foothills arrive late, so the hill leans.
  const peak = { x: 0, y: 0 };
  const foot = { x: 0, y: 0 };

  return createStage({
    target,
    resize(stage) {
      columns = Math.ceil(stage.width / CELL) + 1;
      rows = Math.ceil(stage.height / CELL) + 1;
      land = new Float32Array(columns * rows);
      height = new Float32Array(columns * rows);
      for (let row = 0; row < rows; row++)
        for (let column = 0; column < columns; column++) {
          const x = (column * CELL) / 150;
          const y = (row * CELL) / 150;
          land[row * columns + column] =
            0.34 * Math.sin(x * 0.9 + 1.3 * Math.sin(y * 0.7)) +
            0.28 * Math.sin(y * 1.3 - x * 0.5 + 2) +
            0.14 * Math.sin(x * 2.1 + y * 1.7);
        }
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (!placed && pointer.inside) {
        peak.x = foot.x = pointer.x;
        peak.y = foot.y = pointer.y;
        placed = true;
      }
      const goal = pointer.inside ? (pointer.down ? 3.4 : 1.9) : 0;
      rise += (goal - rise) * ease(6, dt);
      peak.x += (pointer.x - peak.x) * ease(16, dt);
      peak.y += (pointer.y - peak.y) * ease(16, dt);
      foot.x += (pointer.x - foot.x) * ease(4, dt);
      foot.y += (pointer.y - foot.y) * ease(4, dt);

      const tight = 1 / (radius * 0.6) ** 2;
      const wide = 1 / radius ** 2;
      for (let row = 0, i = 0; row < rows; row++) {
        const y = row * CELL;
        const peakY = (y - peak.y) ** 2 * tight;
        const footY = (y - foot.y) ** 2 * wide;
        for (let column = 0; column < columns; column++, i++) {
          const x = column * CELL;
          const near = (x - peak.x) ** 2 * tight + peakY;
          const far = (x - foot.x) ** 2 * wide + footY;
          height[i] =
            land[i] +
            rise *
              ((near < 9 ? 0.6 * Math.exp(-near) : 0) +
                (far < 9 ? 0.7 * Math.exp(-far) : 0));
        }
      }

      const lines = new Map<number, Path2D>();
      const at = (
        side: number,
        x: number,
        y: number,
        c: number[],
        h: number
      ) => {
        const from = c[side];
        const share = (h - from) / (c[(side + 1) % 4] - from);
        if (side === 0) return [x + share * CELL, y];
        if (side === 1) return [x + CELL, y + share * CELL];
        if (side === 2) return [x + CELL - share * CELL, y + CELL];
        return [x, y + CELL - share * CELL];
      };
      const corners = [0, 0, 0, 0];
      for (let row = 0; row < rows - 1; row++)
        for (let column = 0; column < columns - 1; column++) {
          const i = row * columns + column;
          corners[0] = height[i];
          corners[1] = height[i + 1];
          corners[2] = height[i + columns + 1];
          corners[3] = height[i + columns];
          const low = Math.ceil(Math.min(...corners) / step);
          const high = Math.floor(Math.max(...corners) / step);
          for (let level = low; level <= high; level++) {
            const h = level * step;
            let shape = 0;
            for (let n = 0; n < 4; n++) if (corners[n] > h) shape |= 1 << n;
            const sides = SIDES[shape];
            if (!sides.length) continue;
            let path = lines.get(level);
            if (!path) lines.set(level, (path = new Path2D()));
            const x = column * CELL;
            const y = row * CELL;
            for (let n = 0; n < sides.length; n += 2) {
              const [ax, ay] = at(sides[n], x, y, corners, h);
              const [bx, by] = at(sides[n + 1], x, y, corners, h);
              path.moveTo(ax, ay);
              path.lineTo(bx, by);
            }
          }
        }
      context.lineCap = "round";
      for (const [level, path] of lines) {
        context.strokeStyle = level * step > 0.72 ? accent : color;
        // Every fourth line is a heavy one, as on a real map.
        context.lineWidth = level % 4 ? 1.5 : 3.5;
        context.stroke(path);
      }

      if (!pointer.inside && rise < 0.01) {
        placed = false;
        return false;
      }
      return Math.abs(goal - rise) < 0.002 &&
        Math.hypot(pointer.x - foot.x, pointer.y - foot.y) < 0.2
        ? false
        : undefined;
    },
  });
}
