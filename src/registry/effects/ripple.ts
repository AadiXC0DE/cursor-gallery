import { context2d, createStage } from "./stage";

export interface RippleOptions {
  target?: HTMLElement;
  /** Discs at rest. */
  color?: string;
  /** The back of a disc, shown as a wave turns it over. */
  crest?: string;
  /** Distance between discs, in pixels. */
  gap?: number;
  /** How far a wave pushes a disc, in pixels. */
  strength?: number;
  /** Pixels a wave covers per second. */
  speed?: number;
}

const LIFE = 2.2;
const MOST = 16;

/** A wall of discs. Waves run through it and flip them over. */
export function ripple({
  target,
  color = "#a48fe0",
  crest = "#2a4bff",
  gap = 22,
  strength = 17,
  speed = 330,
}: RippleOptions = {}) {
  type Wave = {
    x: number;
    y: number;
    age: number;
    force: number;
    /** Heading, and how strongly it favours it, 0 to 1. */
    ux: number;
    uy: number;
    lean: number;
  };
  let waves: Wave[] = [];
  let travelled = 0;
  /** A disc at rest. Most of them are, so it is drawn once. */
  const stamp = document.createElement("canvas");
  const drop = (
    x: number,
    y: number,
    force: number,
    ux = 0,
    uy = 0,
    lean = 0
  ) => {
    if (waves.length >= MOST) waves.shift();
    waves.push({ x, y, age: 0, force, ux, uy, lean });
  };

  return createStage({
    target,
    resize({ dpr }) {
      const half = gap * 0.27 + 1;
      stamp.width = stamp.height = Math.ceil(half * 2 * dpr);
      const context = stamp.getContext("2d")!;
      context.scale(stamp.width / (half * 2), stamp.width / (half * 2));
      context.fillStyle = color;
      context.arc(half, half, half - 1, 0, Math.PI * 2);
      context.fill();
    },
    press({ pointer }) {
      drop(pointer.x, pointer.y, 2.1);
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);

      const moved = Math.hypot(pointer.dx, pointer.dy);
      travelled += moved;
      if (
        pointer.inside &&
        (travelled > 95 || (!waves.length && travelled > 8))
      ) {
        travelled = 0;
        const rush = moved / dt;
        drop(
          pointer.x,
          pointer.y,
          Math.min(0.6 + rush / 900, 1.25),
          pointer.dx / (moved || 1),
          pointer.dy / (moved || 1),
          rush / (rush + 900)
        );
      }
      waves = waves.filter((wave) => (wave.age += dt) < LIFE);

      const still = new Path2D();
      const lifted = new Path2D();
      const wide = gap * 2.1;
      const disc = gap * 0.27;
      const half = disc + 1;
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
            // Quick moves throw the wave forward and leave little behind.
            const facing =
              1 + (wave.lean * (ox * wave.ux + oy * wave.uy)) / away;
            const swell =
              Math.exp(-off * off * 2.2) *
              wave.force *
              facing *
              (1 - wave.age / LIFE) ** 1.3;
            // Discs lean forward ahead of the crest and back behind it.
            const push = (swell * strength * Math.cos(off * 1.6)) / away;
            dx += ox * push;
            dy += oy * push;
            lift += swell;
          }
          if (lift < 0.05) {
            context.drawImage(stamp, x - half, y - half, half * 2, half * 2);
            continue;
          }
          // A strong wave turns a disc right over. A weak one only rocks it.
          const over = Math.cos(Math.min(lift * 1.25, 1) * Math.PI);
          const radius = disc * (1 + Math.min(lift, 1.2) * 0.5);
          const path = over < 0 ? lifted : still;
          const squash = Math.max(Math.abs(over), 0.12) * radius;
          // Two curves make an ellipse, and cost a fraction of a real one.
          const away = Math.hypot(dx, dy) || 1;
          const ux = (dx / away) * squash * 1.333;
          const uy = (dy / away) * squash * 1.333;
          const vx = (-dy / away) * radius;
          const vy = (dx / away) * radius;
          const atX = x + dx;
          const atY = y + dy;
          path.moveTo(atX + vx, atY + vy);
          path.bezierCurveTo(
            atX + vx + ux,
            atY + vy + uy,
            atX - vx + ux,
            atY - vy + uy,
            atX - vx,
            atY - vy
          );
          path.bezierCurveTo(
            atX - vx - ux,
            atY - vy - uy,
            atX + vx - ux,
            atY + vy - uy,
            atX + vx,
            atY + vy
          );
        }
      context.fillStyle = color;
      context.fill(still);
      context.fillStyle = crest;
      context.fill(lifted);
      return waves.length ? undefined : false;
    },
  });
}
