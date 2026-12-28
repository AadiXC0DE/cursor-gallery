import { context2d, createStage } from "./stage";

export interface BubblesOptions {
  target?: HTMLElement;
  /** Outline and pop marks. */
  color?: string;
  /** Inside of a bubble, and its glint. */
  fill?: string;
  /** Radius of the largest bubbles, in pixels. */
  size?: number;
  /** Bubbles per 100 pixels of movement. */
  amount?: number;
}

interface Bubble {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  age: number;
  phase: number;
  /** Seconds until a press reaches it. */
  fuse: number;
}
interface Pop {
  x: number;
  y: number;
  radius: number;
  age: number;
  turn: number;
}

const MOST = 90;
const POP = 0.32;

/** Bubbles that rise, wobble, and pop at the top or when you press. */
export function bubbles({
  target,
  color = "#2a4bff",
  fill = "#ffffff",
  size = 42,
  amount = 3,
}: BubblesOptions = {}) {
  let live: Bubble[] = [];
  let pops: Pop[] = [];
  let owed = 0;

  const blow = (x: number, y: number, vx: number, vy: number) => {
    if (live.length >= MOST) return;
    live.push({
      x,
      y,
      vx: vx + (Math.random() - 0.5) * 90,
      vy: vy + (Math.random() - 0.5) * 60,
      // Mostly small, with the odd big one.
      radius: size * (0.18 + Math.random() ** 2.2 * 0.82),
      age: 0,
      phase: Math.random() * 7,
      fuse: Infinity,
    });
  };

  return createStage({
    target,
    press({ pointer }) {
      // The pop spreads outward from the pointer.
      for (const bubble of live)
        bubble.fuse =
          Math.hypot(bubble.x - pointer.x, bubble.y - pointer.y) / 1500;
      for (let i = 0; i < 7; i++) {
        const angle = Math.random() * Math.PI * 2;
        blow(
          pointer.x,
          pointer.y,
          Math.cos(angle) * 190,
          Math.sin(angle) * 190
        );
      }
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);

      if (pointer.inside) {
        owed += (Math.hypot(pointer.dx, pointer.dy) / 100) * amount;
        for (; owed >= 1; owed--) {
          const along = Math.random();
          blow(
            pointer.x - pointer.dx * along,
            pointer.y - pointer.dy * along,
            (pointer.dx / dt) * 0.18,
            (pointer.dy / dt) * 0.18
          );
        }
      }

      context.lineCap = "round";
      const settle = 1 - Math.exp(-2.6 * dt);
      live = live.filter((bubble) => {
        const { radius, phase } = bubble;
        const big = radius / size;
        bubble.age += dt;
        bubble.fuse -= dt;
        const sway =
          Math.cos(bubble.age * (3.4 - big * 1.6) + phase) * (34 - big * 12);
        bubble.vx += (sway - bubble.vx) * settle;
        bubble.vy += (-70 - big * 75 - bubble.vy) * settle;
        bubble.x += bubble.vx * dt;
        bubble.y += bubble.vy * dt;
        const { x, y, age } = bubble;
        if (y < radius || bubble.fuse <= 0) {
          pops.push({ x, y, radius, age: 0, turn: phase });
          return false;
        }

        // Blown up with a small overshoot, then jelly for a moment.
        const r = radius * (1 - Math.exp(-9 * age) * Math.cos(age * 13));
        const jelly =
          Math.sin(age * 7 + phase) * (0.035 + 0.14 * Math.exp(-2.4 * age));
        context.beginPath();
        context.ellipse(
          x,
          y,
          Math.max(r * (1 + jelly), 0),
          Math.max(r * (1 - jelly), 0),
          0,
          0,
          Math.PI * 2
        );
        context.globalAlpha = 0.38;
        context.fillStyle = fill;
        context.fill();
        context.globalAlpha = 1;
        context.lineWidth = 2 + big * 2;
        context.strokeStyle = color;
        context.stroke();
        if (r > 7) {
          context.beginPath();
          context.arc(x, y, r * 0.66, 3.35, 4.35);
          context.strokeStyle = fill;
          context.lineWidth = r * 0.15;
          context.stroke();
        }
        return true;
      });

      pops = pops.filter((pop) => (pop.age += dt) < POP);
      context.strokeStyle = color;
      for (const { x, y, radius, age, turn } of pops) {
        // Short strokes shoot out, then get eaten from behind.
        const t = age / POP;
        const out = 1 - (1 - t) ** 3;
        const outer = radius * (0.95 + out * 0.75);
        const inner = radius * (0.7 + t * 1.02);
        if (inner >= outer) continue;
        const ticks = radius > 14 ? 9 : 6;
        context.beginPath();
        for (let i = 0; i < ticks; i++) {
          const angle = turn + (i / ticks) * Math.PI * 2;
          const ux = Math.cos(angle);
          const uy = Math.sin(angle);
          context.moveTo(x + ux * inner, y + uy * inner);
          context.lineTo(x + ux * outer, y + uy * outer);
        }
        context.lineWidth = 1.75 + (radius / size) * 2;
        context.stroke();
      }
      return live.length || pops.length ? undefined : false;
    },
  });
}
