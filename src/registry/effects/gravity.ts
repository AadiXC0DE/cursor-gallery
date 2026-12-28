import { context2d, createStage, spring } from "./stage";

export interface GravityOptions {
  target?: HTMLElement;
  /** The threads. */
  color?: string;
  /** The weight. */
  ball?: string;
  /** Distance between threads, in pixels. */
  gap?: number;
  /** How far the dent spreads, in pixels. */
  radius?: number;
  /** How deep it goes, 0 to 1. */
  depth?: number;
}

/** Threads past each edge, so the fabric never shows its hem. */
const SPARE = 2;
/** How hard threads tug on each other, and on their way back to flat. */
const TENSION = 620;
const HOLD = 330;

/** A stretched grid with a weight on it. Press to drop a heavier one. */
export function gravity({
  target,
  color = "#ffb81f",
  ball = "#ff5436",
  gap = 32,
  radius = 190,
  depth = 0.8,
}: GravityOptions = {}) {
  let columns = 0;
  let rows = 0;
  let left = 0;
  let top = 0;
  // How far every crossing has moved from where it belongs, and how fast.
  let x = new Float32Array(0);
  let y = new Float32Array(0);
  let vx = new Float32Array(0);
  let vy = new Float32Array(0);
  const weight = spring();
  const heavy = spring();
  const size = spring();

  return createStage({
    target,
    resize({ width, height }) {
      columns = Math.ceil(width / gap) + SPARE * 2;
      rows = Math.ceil(height / gap) + SPARE * 2;
      left = (width - (columns - 1) * gap) / 2;
      top = (height - (rows - 1) * gap) / 2;
      x = new Float32Array(columns * rows);
      y = new Float32Array(columns * rows);
      vx = new Float32Array(columns * rows);
      vy = new Float32Array(columns * rows);
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      const on = pointer.inside ? 1 : 0;
      const press = pointer.down ? 1 : 0;
      weight.to(on, on ? 14 : 9, on ? 0.3 : 0, dt);
      heavy.to(press, press ? 26 : 12, press ? 0.35 : 0.1, dt);
      size.to(on * (15 + press * 15), 22, 0.4, dt);

      const pull = weight.at * (depth + (0.96 - depth) * heavy.at);
      const spread = (radius * (1 + heavy.at * 0.55)) ** 2;
      const steps = Math.ceil(dt * 130);
      const step = dt / steps;
      const drag = Math.exp(-6.5 * step);
      for (let n = 1; n <= steps; n++) {
        const atX = pointer.x - pointer.dx * (1 - n / steps);
        const atY = pointer.y - pointer.dy * (1 - n / steps);
        for (let r = 1; r < rows - 1; r++)
          for (let c = 1; c < columns - 1; c++) {
            const i = r * columns + c;
            const up = i - columns;
            const down = i + columns;
            const toX = atX - left - c * gap;
            const toY = atY - top - r * gap;
            const dent = pull * Math.exp(-(toX * toX + toY * toY) / spread);
            // Neighbours tug on each other, which is what carries the waves.
            const tugX = x[i - 1] + x[i + 1] + x[up] + x[down] - 4 * x[i];
            const tugY = y[i - 1] + y[i + 1] + y[up] + y[down] - 4 * y[i];
            const ax = tugX * TENSION + (toX * dent - x[i]) * HOLD;
            const ay = tugY * TENSION + (toY * dent - y[i]) * HOLD;
            vx[i] = (vx[i] + ax * step) * drag;
            vy[i] = (vy[i] + ay * step) * drag;
          }
        for (let i = 0; i < x.length; i++) {
          x[i] += vx[i] * step;
          y[i] += vy[i] * step;
        }
      }
      let restless = 0;
      for (let i = 0; i < x.length; i++)
        restless = Math.max(restless, Math.abs(vx[i]), Math.abs(vy[i]));

      context.beginPath();
      const thread = (start: number, stride: number, count: number) => {
        let fromX = 0;
        let fromY = 0;
        for (let n = 0; n < count; n++) {
          const i = start + n * stride;
          const toX = left + (i % columns) * gap + x[i];
          const toY = top + Math.floor(i / columns) * gap + y[i];
          if (n === 0) context.moveTo(toX, toY);
          else
            context.quadraticCurveTo(
              fromX,
              fromY,
              (fromX + toX) / 2,
              (fromY + toY) / 2
            );
          fromX = toX;
          fromY = toY;
        }
        context.lineTo(fromX, fromY);
      };
      for (let r = 0; r < rows; r++) thread(r * columns, 1, columns);
      for (let c = 0; c < columns; c++) thread(c, columns, rows);
      context.strokeStyle = color;
      context.lineWidth = 1.5;
      context.stroke();

      context.beginPath();
      context.arc(pointer.x, pointer.y, Math.max(size.at, 0), 0, Math.PI * 2);
      context.fillStyle = ball;
      context.fill();
      const settling =
        Math.abs(weight.speed) + Math.abs(heavy.speed) > 0.01 ||
        Math.abs(size.speed) > 0.1;
      return restless > 0.6 || settling ? undefined : false;
    },
  });
}
