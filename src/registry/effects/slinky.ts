import { context2d, createStage, ease } from "./stage";

export interface SlinkyOptions {
  target?: HTMLElement;
  /** Coils take these in turn. */
  colors?: string[];
  /** Outline round each coil. */
  ink?: string;
  /** How many coils. */
  coils?: number;
  /** Width of one, in pixels. */
  size?: number;
}

/** Coils passed along per second. The pace of a wave down the spring. */
const PACE = 190;
/** Seconds per step of the simulation. */
const STEP = 1 / 480;

/** A toy spring on the end of the pointer that stretches, whips and stacks up. */
export function slinky({
  target,
  colors = ["#ff5436", "#ffb81f", "#8be3b4", "#2a4bff", "#cbb8ff"],
  ink = "#18181b",
  coils = 44,
  size = 78,
}: SlinkyOptions = {}) {
  type Coil = { x: number; y: number; vx: number; vy: number };
  let chain: Coil[] = [];
  let shown = 0;
  let owed = 0;
  /** How fast it is dropping once nobody holds it. */
  let drop = 0;
  /** Gap between coils when it hangs still. */
  const rest = size / 17;

  return createStage({
    target,
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (!chain.length) {
        if (!pointer.inside) return false;
        chain = Array.from({ length: coils }, (_, i) => ({
          x: pointer.x,
          y: pointer.y + i * rest * 0.3,
          vx: 0,
          vy: 0,
        }));
      }
      shown += (1 - shown) * ease(10, dt);
      drop = pointer.inside ? 0 : drop + 2400 * dt;

      const head = chain[0];
      const steps = Math.floor((owed += dt) / STEP);
      owed -= steps * STEP;
      const goX = drop ? 0 : (pointer.x - head.x) / (steps || 1);
      const goY = drop ? drop * STEP : (pointer.y - head.y) / (steps || 1);
      const drag = Math.exp(-3.6 * STEP);
      for (let n = 0; n < steps; n++) {
        head.x += goX;
        head.y += goY;
        for (let i = 1; i < chain.length; i++) {
          const coil = chain[i];
          const before = chain[i - 1];
          const after = chain[i + 1];
          let pullX = before.x - coil.x;
          let pullY = before.y + rest - coil.y;
          if (after) {
            pullX += after.x - coil.x;
            pullY += after.y - rest - coil.y;
          }
          coil.vx = (coil.vx + pullX * PACE * PACE * STEP) * drag;
          coil.vy = (coil.vy + pullY * PACE * PACE * STEP) * drag;
        }
        for (let i = 1; i < chain.length; i++) {
          chain[i].x += chain[i].vx * STEP;
          chain[i].y += chain[i].vy * STEP;
        }
      }

      let busy = 1 - shown > 0.01;
      const thick = size / 15;
      for (let i = chain.length - 1; i >= 0; i--) {
        const coil = chain[i];
        busy ||= Math.hypot(coil.vx, coil.vy) > 6;
        // Coils sit square to the spring, and open up as it stretches.
        const before = chain[Math.max(i - 1, 0)];
        const after = chain[Math.min(i + 1, chain.length - 1)];
        const alongX = after.x - before.x;
        const alongY = after.y - before.y;
        const gap = Math.hypot(alongX, alongY) / 2;
        const angle = Math.atan2(alongY, alongX) - Math.PI / 2;
        const open = 0.34 - 0.16 * Math.min(gap / (rest * 6), 1);
        const wide = (size / 2) * shown;
        context.beginPath();
        context.ellipse(
          coil.x,
          coil.y,
          wide,
          wide * open,
          angle,
          0,
          Math.PI * 2
        );
        context.strokeStyle = ink;
        context.lineWidth = thick + 3;
        context.stroke();
        context.strokeStyle = colors[i % colors.length];
        context.lineWidth = thick;
        context.stroke();
      }
      if (pointer.inside) return busy ? undefined : false;
      // Let go of, it falls off the page.
      if (chain.some(({ y }) => y < stage.height + size)) return;
      chain = [];
      shown = 0;
      return false;
    },
  });
}
