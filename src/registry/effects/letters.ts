import { context2d, createStage } from "./stage";

export interface LettersOptions {
  target?: HTMLElement;
  /** Falls out in this order, over and over. */
  text?: string;
  colors?: string[];
  /** Letter height, in pixels. */
  size?: number;
  /** Seconds each one lies about before it goes. */
  life?: number;
}

const MOST = 150;
const STEP = 1 / 120;

/** Letters that spill from the pointer and pile up on the floor. */
export function letters({
  target,
  text = "WHOOPS",
  colors = ["#18181b", "#ff5436", "#ffffff"],
  size = 54,
  life = 7,
}: LettersOptions = {}) {
  type Letter = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    angle: number;
    spin: number;
    radius: number;
    glyph: string;
    color: string;
    age: number;
  };
  let heap: Letter[] = [];
  const glyphs = [...text.replace(/\s/g, "")];
  let next = 0;
  let travelled = 0;
  let owed = 0;
  let font = "";

  const spill = (x: number, y: number, vx: number, vy: number) => {
    if (!glyphs.length) return;
    heap.push({
      x,
      y,
      vx: vx * 0.25 + (Math.random() - 0.5) * 160,
      vy: Math.min(vy * 0.25, 200) - 120 - Math.random() * 120,
      angle: (Math.random() - 0.5) * 0.8,
      spin: (Math.random() - 0.5) * 7,
      radius: size * (0.36 + Math.random() * 0.04),
      glyph: glyphs[next % glyphs.length],
      color: colors[Math.floor(next / glyphs.length) % colors.length],
      age: 0,
    });
    next++;
    if (heap.length > MOST) heap.shift();
  };

  return createStage({
    target,
    resize({ layer }) {
      font = `900 ${size}px ${getComputedStyle(layer).fontFamily}`;
    },
    press({ pointer }) {
      glyphs.forEach(() => spill(pointer.x, pointer.y, 0, -900));
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { width, height, pointer } = stage;
      context.clearRect(0, 0, width, height);
      if (pointer.inside) {
        travelled += Math.hypot(pointer.dx, pointer.dy);
        if (travelled > size * 0.65) {
          travelled = 0;
          spill(pointer.x, pointer.y, pointer.dx / dt, pointer.dy / dt);
        }
      }

      const steps = Math.floor((owed += dt) / STEP);
      owed -= steps * STEP;
      for (let n = 0; n < steps; n++) {
        for (const one of heap) {
          one.vy += 1900 * STEP;
          one.x += one.vx * STEP;
          one.y += one.vy * STEP;
          one.angle += one.spin * STEP;
        }
        for (let i = 0; i < heap.length; i++) {
          const a = heap[i];
          for (let j = i + 1; j < heap.length; j++) {
            const b = heap[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const reach = a.radius + b.radius;
            if (dx > reach || dx < -reach || dy > reach || dy < -reach)
              continue;
            const away = Math.hypot(dx, dy) || 1;
            if (away > reach) continue;
            const nx = dx / away;
            const ny = dy / away;
            const push = (reach - away) * 0.4;
            a.x -= nx * push;
            a.y -= ny * push;
            b.x += nx * push;
            b.y += ny * push;
            const closing = (a.vx - b.vx) * nx + (a.vy - b.vy) * ny;
            if (closing > 0) {
              const hit = closing * 0.58;
              a.vx -= nx * hit;
              a.vy -= ny * hit;
              b.vx += nx * hit;
              b.vy += ny * hit;
            }
            const rub = Math.exp(-7 * STEP);
            a.vx *= rub;
            b.vx *= rub;
            a.spin *= rub;
            b.spin *= rub;
          }
          const floor = height - a.radius;
          if (a.y > floor) {
            a.y = floor;
            a.vy *= a.vy > 90 ? -0.32 : 0;
            a.vx *= Math.exp(-5 * STEP);
            // On the ground it rolls instead of spinning freely.
            a.spin = a.vx / a.radius;
          }
          if (a.x < a.radius || a.x > width - a.radius) {
            a.x = Math.max(a.radius, Math.min(width - a.radius, a.x));
            a.vx *= -0.4;
          }
        }
      }

      context.font = font;
      context.textAlign = "center";
      context.textBaseline = "alphabetic";
      heap = heap.filter((one) => {
        one.age += dt;
        const gone = Math.max((one.age - life) / 0.35, 0);
        if (gone >= 1) return false;
        const scale = Math.min(one.age / 0.12, 1) * (1 - gone * gone);
        context.save();
        context.translate(one.x, one.y);
        context.rotate(one.angle);
        context.scale(scale, scale);
        context.fillStyle = one.color;
        context.fillText(one.glyph, 0, size * 0.36);
        context.restore();
        return true;
      });
      return heap.length ? undefined : false;
    },
  });
}
