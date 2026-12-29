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

/** A bubble wand. Slow moves blow big ones, quick ones a stream of small. */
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
  /** The bubble still on the wand, and how big it will get. */
  const wand = {
    radius: 0,
    goal: size * 0.7,
    idle: 0,
    beat: 0,
    lean: 0,
    ux: 0,
    uy: 1,
  };

  const blow = (
    x: number,
    y: number,
    vx: number,
    vy: number,
    radius = size * (0.16 + Math.random() ** 2.4 * 0.5),
    age = 0
  ) => {
    if (live.length >= MOST) return;
    live.push({
      x,
      y,
      vx: vx + (Math.random() - 0.5) * 90,
      vy: vy + (Math.random() - 0.5) * 60,
      // Mostly small, with the odd big one.
      radius,
      age,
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

      const moved = Math.hypot(pointer.dx, pointer.dy);
      const rush = moved / dt;
      const letGo = (vx: number, vy: number) => {
        if (wand.radius > 5)
          blow(
            pointer.x - wand.ux * wand.radius * (1 + wand.lean * 0.42),
            pointer.y - wand.uy * wand.radius * (1 + wand.lean * 0.42),
            vx,
            vy,
            wand.radius,
            0.45
          );
        wand.radius = 0;
        wand.goal = size * (0.55 + Math.random() * 0.5);
      };
      if (moved > 0.2) {
        const turn = 1 - Math.exp(-9 * dt);
        wand.ux += (pointer.dx / moved - wand.ux) * turn;
        wand.uy += (pointer.dy / moved - wand.uy) * turn;
      }
      wand.beat += dt;
      wand.lean += (rush / (rush + 700) - wand.lean) * (1 - Math.exp(-8 * dt));
      wand.idle = moved > 0.2 ? 0 : wand.idle + dt;
      if (!pointer.inside) letGo(0, 0);
      else if (rush > 620) {
        // Too fast for a big one: it breaks up into a stream.
        letGo((pointer.dx / dt) * 0.25, (pointer.dy / dt) * 0.25);
        owed += (moved / 100) * amount;
        for (; owed >= 1; owed--) {
          const along = Math.random();
          blow(
            pointer.x - pointer.dx * along,
            pointer.y - pointer.dy * along,
            (pointer.dx / dt) * 0.18,
            (pointer.dy / dt) * 0.18
          );
        }
      } else {
        wand.radius += moved * 0.06 * amount;
        // Full, or left hanging too long.
        if (wand.radius > wand.goal || (wand.idle > 0.5 && wand.radius > 5))
          letGo((pointer.dx / dt) * 0.4, (pointer.dy / dt) * 0.4);
      }

      /** Film, outline, and two reflections. */
      const draw = (
        x: number,
        y: number,
        r: number,
        long: number,
        turn: number
      ) => {
        const big = r / size;
        context.beginPath();
        context.ellipse(
          x,
          y,
          Math.max(r * (1 + long), 0),
          Math.max(r * (1 - long), 0),
          turn,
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
        if (r < 7) return;
        context.strokeStyle = fill;
        context.lineWidth = r * 0.15;
        context.beginPath();
        context.arc(x, y, r * 0.66, 3.35, 4.35);
        context.stroke();
        // The window on the far side, only worth it on the big ones.
        if (r < 18) return;
        context.lineWidth = r * 0.08;
        context.beginPath();
        context.arc(x, y, r * 0.7, 0.35, 0.95);
        context.stroke();
      };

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
        // The wand pushes air ahead of it.
        if (pointer.inside && moved > 1) {
          const away = Math.hypot(bubble.x - pointer.x, bubble.y - pointer.y);
          const wind = (Math.max(1 - away / 150, 0) * 2.6) / (0.5 + big);
          bubble.vx += pointer.dx * wind;
          bubble.vy += pointer.dy * wind;
        }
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
        draw(x, y, Math.max(r, 0), jelly, 0);
        return true;
      });

      if (wand.radius > 1) {
        // Dragged out behind the wand, still holding on by its edge.
        const r = wand.radius;
        const long = wand.lean * 0.42 + Math.sin(wand.beat * 11) * 0.03;
        draw(
          pointer.x - wand.ux * r * (1 + long),
          pointer.y - wand.uy * r * (1 + long),
          r,
          long,
          Math.atan2(wand.uy, wand.ux)
        );
      }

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
      return live.length || pops.length || wand.radius > 5 ? undefined : false;
    },
  });
}
