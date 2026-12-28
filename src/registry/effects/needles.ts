import { context2d, createStage, ease } from "./stage";

export interface NeedlesOptions {
  target?: HTMLElement;
  /** The end that points. */
  color?: string;
  /** The other end. */
  tail?: string;
  /** Distance between needles, in pixels. */
  gap?: number;
  /** Degrees away from the pointer. 0 faces it, 90 circles it. */
  twist?: number;
  /** How long they keep swinging, 0 to 1. */
  swing?: number;
}

/** Which way they point when nothing is near. */
const NORTH = -Math.PI / 4;
const ROUND = Math.PI * 2;

/** A field of compass needles that swing round to face the pointer. */
export function needles({
  target,
  color = "#ffffff",
  tail = "#c93318",
  gap = 30,
  twist = 0,
  swing = 0.7,
}: NeedlesOptions = {}) {
  let columns = 0;
  let rows = 0;
  let angles = new Float32Array(0);
  let speeds = new Float32Array(0);
  let shown = 0;
  const damping = 1 - swing * 0.85;
  const offset = (twist * Math.PI) / 180;

  return createStage({
    target,
    resize({ width, height }) {
      columns = Math.ceil(width / gap);
      rows = Math.ceil(height / gap);
      angles = new Float32Array(columns * rows).fill(NORTH);
      speeds = new Float32Array(columns * rows);
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      const goal = pointer.inside ? 1 : 0;
      shown += (goal - shown) * ease(5, dt);
      let restless = Math.abs(goal - shown);
      const steps = Math.ceil(dt * 120);
      const step = dt / steps;
      const left = (width - (columns - 1) * gap) / 2;
      const top = (height - (rows - 1) * gap) / 2;

      const heads = new Path2D();
      const tails = new Path2D();
      for (let i = 0; i < angles.length; i++) {
        const x = left + (i % columns) * gap;
        const y = top + Math.floor(i / columns) * gap;
        const dx = pointer.x - x;
        const dy = pointer.y - y;
        const near = shown / (1 + (dx * dx + dy * dy) / 42000);
        const aim = pointer.inside ? Math.atan2(dy, dx) + offset : NORTH;
        // Close needles snap round, distant ones take their time.
        const pull = 6 + near * 17;
        let angle = angles[i];
        let speed = speeds[i];
        // The short way round.
        let off = aim - angle;
        off -= Math.round(off / ROUND) * ROUND;
        for (let n = 0; n < steps; n++) {
          speed += (off * pull * pull - speed * 2 * pull * damping) * step;
          angle += speed * step;
          off -= speed * step;
        }
        angles[i] = angle;
        speeds[i] = speed;
        restless = Math.max(restless, Math.abs(speed), Math.abs(off));

        const size = gap * (0.31 + 0.36 * near);
        const half = gap * (0.05 + 0.11 * near);
        const ux = Math.cos(angle);
        const uy = Math.sin(angle);
        heads.moveTo(x - uy * half, y + ux * half);
        heads.lineTo(x + ux * size, y + uy * size);
        heads.lineTo(x + uy * half, y - ux * half);
        tails.moveTo(x - uy * half, y + ux * half);
        tails.lineTo(x - ux * size, y - uy * size);
        tails.lineTo(x + uy * half, y - ux * half);
      }
      context.fillStyle = tail;
      context.fill(tails);
      context.fillStyle = color;
      context.fill(heads);
      return restless > 0.004 ? undefined : false;
    },
  });
}
