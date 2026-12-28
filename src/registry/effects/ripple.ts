import { context2d, createStage } from "./stage";

export interface RippleOptions {
  target?: HTMLElement;
  /** Dots at rest. */
  color?: string;
  /** Dots on the crest of a wave. */
  crest?: string;
  /** Distance between dots, in pixels. */
  gap?: number;
  /** How far a wave pushes a dot, in pixels. */
  strength?: number;
  /** Pixels a wave covers per second. */
  speed?: number;
}

const LIFE = 2.2;
const MOST = 16;

/** A sheet of dots that waves run through. */
export function ripple({
  target,
  color = "#a48fe0",
  crest = "#2a4bff",
  gap = 22,
  strength = 17,
  speed = 330,
}: RippleOptions = {}) {
  let waves: { x: number; y: number; age: number; force: number }[] = [];
  let travelled = 0;
  const drop = (x: number, y: number, force: number) => {
    if (waves.length >= MOST) waves.shift();
    waves.push({ x, y, age: 0, force });
  };

  return createStage({
    target,
    press({ pointer }) {
      drop(pointer.x, pointer.y, 2.1);
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);

      const moved = Math.hypot(pointer.dx, pointer.dy);
      travelled += moved;
      if (pointer.inside && travelled > 95) {
        travelled = 0;
        drop(pointer.x, pointer.y, Math.min(0.55 + moved / dt / 900, 1.1));
      }
      waves = waves.filter((wave) => (wave.age += dt) < LIFE);

      const still = new Path2D();
      const lifted = new Path2D();
      const wide = gap * 2.1;
      for (let y = 0; y < height + gap; y += gap)
        for (let x = 0; x < width + gap; x += gap) {
          let dx = 0;
          let dy = 0;
          let lift = 0;
          for (const wave of waves) {
            const ox = x - wave.x;
            const oy = y - wave.y;
            const far = ox * ox + oy * oy;
            const front = wave.age * speed;
            const inner = Math.max(front - wide * 2, 0);
            if (far > (front + wide * 2) ** 2 || far < inner * inner) continue;
            const away = Math.sqrt(far) || 1;
            const off = (away - front) / wide;
            const swell =
              Math.exp(-off * off * 2.2) *
              wave.force *
              (1 - wave.age / LIFE) ** 1.5;
            // Dots lean forward ahead of the crest and back behind it.
            const push = (swell * strength * Math.cos(off * 1.6)) / away;
            dx += ox * push;
            dy += oy * push;
            lift += swell;
          }
          const radius = 1.8 + Math.min(lift, 1.1) * gap * 0.29;
          const path = lift > 0.16 ? lifted : still;
          path.moveTo(x + dx + radius, y + dy);
          path.arc(x + dx, y + dy, radius, 0, Math.PI * 2);
        }
      context.fillStyle = color;
      context.fill(still);
      context.fillStyle = crest;
      context.fill(lifted);
      return waves.length ? undefined : false;
    },
  });
}
