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
  /** Loose marbles lying on the fabric, waiting for a slope. */
  marbles?: number;
}

const GLASS = ["#f6e45a", "#9bd6ff", "#ffc4d1", "#ffffff", "#8be3b4"];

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
  marbles = 9,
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
  type Marble = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    r: number;
    /** How far it has rolled, and which way. */
    roll: number;
    way: number;
    color: string;
  };
  let glass: Marble[] = [];
  let still = 0;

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
      glass = Array.from({ length: marbles }, (_, i) => ({
        // Spread by the golden ratio, so they never start in a clump.
        x: width * (0.08 + 0.84 * ((i * 0.618 + 0.21) % 1)),
        y: height * (0.1 + 0.8 * ((i * 0.382 + 0.13 + (i % 3) * 0.29) % 1)),
        vx: 0,
        vy: 0,
        r: 6 + ((i * 7) % 5) * 2.4,
        roll: i,
        way: i,
        color: GLASS[i % GLASS.length],
      }));
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      const on = pointer.inside ? 1 : 0;
      const press = pointer.down ? 1 : 0;
      weight.to(on, on ? 14 : 9, on ? 0.3 : 0, dt);
      heavy.to(press, press ? 26 : 12, press ? 0.35 : 0.1, dt);
      size.to(on * (21 + press * 13), 22, 0.4, dt);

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
      context.lineWidth = 1.75;
      context.stroke();

      // The marbles roll down whatever slope they are on, and knock together.
      let rolling = 0;
      still = pointer.dx || pointer.dy || pointer.down ? 0 : still + dt;
      const rub = Math.exp(-0.85 * dt);
      const inner = Math.max(size.at, 0);
      for (const marble of glass) {
        const toX = pointer.x - marble.x;
        const toY = pointer.y - marble.y;
        const slope = pull * Math.exp(-(toX * toX + toY * toY) / spread) * 26;
        marble.vx = (marble.vx + toX * slope * dt) * rub;
        marble.vy = (marble.vy + toY * slope * dt) * rub;
        const speed = Math.hypot(marble.vx, marble.vy);
        // Cloth holds on to anything slow, and more so the longer it lies.
        const grip = Math.max(
          1 - (26 * (1 + 2 * still * still) * dt) / (speed || 1),
          0
        );
        marble.vx *= grip;
        marble.vy *= grip;
        marble.x += marble.vx * dt;
        marble.y += marble.vy * dt;
        const { r } = marble;
        const away = Math.hypot(toX, toY) || 1;
        const short = inner + r - away;
        if (on && short > 0) {
          const nx = -toX / away;
          const ny = -toY / away;
          marble.x += nx * short;
          marble.y += ny * short;
          // Knocked away by the weight, harder if the weight was moving.
          const hit =
            (marble.vx - pointer.dx / dt / 2) * nx +
            (marble.vy - pointer.dy / dt / 2) * ny;
          if (hit < 0) {
            marble.vx -= nx * hit * 1.5;
            marble.vy -= ny * hit * 1.5;
          }
        }
        if (marble.x < r || marble.x > stage.width - r) {
          marble.x = Math.min(Math.max(marble.x, r), stage.width - r);
          marble.vx *= -0.6;
        }
        if (marble.y < r || marble.y > stage.height - r) {
          marble.y = Math.min(Math.max(marble.y, r), stage.height - r);
          marble.vy *= -0.6;
        }
        const top = Math.hypot(marble.vx, marble.vy);
        if (top > 1400) {
          marble.vx *= 1400 / top;
          marble.vy *= 1400 / top;
        }
        if (top > 4) marble.way = Math.atan2(marble.vy, marble.vx);
        marble.roll += (top / r) * dt;
        rolling = Math.max(rolling, top);
      }
      for (let i = 0; i < glass.length; i++)
        for (let j = i + 1; j < glass.length; j++) {
          const a = glass[i];
          const b = glass[j];
          const dx = b.x - a.x;
          const dy = b.y - a.y;
          const away = Math.hypot(dx, dy) || 1;
          const short = a.r + b.r - away;
          if (short <= 0) continue;
          const nx = dx / away;
          const ny = dy / away;
          a.x -= (nx * short) / 2;
          a.y -= (ny * short) / 2;
          b.x += (nx * short) / 2;
          b.y += (ny * short) / 2;
          const hit = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
          if (hit > 0) continue;
          a.vx += nx * hit * 0.85;
          a.vy += ny * hit * 0.85;
          b.vx -= nx * hit * 0.85;
          b.vy -= ny * hit * 0.85;
        }
      for (const { x: atX, y: atY, r, roll, way, color: tint } of glass) {
        context.fillStyle = tint;
        context.beginPath();
        context.arc(atX, atY, r, 0, Math.PI * 2);
        context.fill();
        // The twist inside comes round as it rolls.
        const turn = Math.cos(roll);
        if (turn < 0) continue;
        const out = Math.sin(roll) * r * 0.72;
        context.fillStyle = ball;
        context.beginPath();
        context.ellipse(
          atX + Math.cos(way) * out,
          atY + Math.sin(way) * out,
          r * 0.3 * turn,
          r * 0.42,
          way,
          0,
          Math.PI * 2
        );
        context.fill();
      }

      context.beginPath();
      context.arc(pointer.x, pointer.y, Math.max(size.at, 0), 0, Math.PI * 2);
      context.fillStyle = ball;
      context.fill();
      if (inner > 4) {
        // One flat glint is enough to make it iron.
        context.beginPath();
        context.arc(pointer.x, pointer.y, inner * 0.66, 3.5, 4.5);
        context.strokeStyle = "#ffffff";
        context.lineCap = "round";
        context.lineWidth = inner * 0.15;
        context.stroke();
      }
      const settling =
        Math.abs(weight.speed) + Math.abs(heavy.speed) > 0.01 ||
        Math.abs(size.speed) > 0.1;
      return restless > 0.6 || rolling > 2 || settling ? undefined : false;
    },
  });
}
