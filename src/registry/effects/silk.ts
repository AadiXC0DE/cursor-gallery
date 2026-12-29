import { context2d, createStage, ease } from "./stage";

export interface SilkOptions {
  target?: HTMLElement;
  /** Ribbon colours, front to back. */
  colors?: string[];
  /** Widest point of each ribbon, in pixels. */
  width?: number;
  /** Points per ribbon. More is longer. */
  length?: number;
}

/** Ribbons that weave behind the pointer and swing wide on turns. */
export function silk({
  target,
  colors = ["#ff5436", "#ffb81f", "#2a4bff"],
  width = 30,
  length = 34,
}: SilkOptions = {}) {
  type Point = { x: number; y: number };
  type Ribbon = { points: Point[]; vx: number; vy: number };
  let ribbons: Ribbon[] = [];
  let shown = 0;
  let travelled = 0;
  let speed = 0;
  // Unit vector across the direction of travel.
  let acrossX = 0;
  let acrossY = 0;

  /** Short round strokes, so the ribbon stays whole even when it doubles back. */
  const trace = (context: CanvasRenderingContext2D, points: Point[]) => {
    const last = points.length - 1;
    // Bunched up it would only be a blot, so it narrows as it catches up.
    let long = 0;
    for (let i = 1; i <= last; i++)
      long += Math.hypot(
        points[i].x - points[i - 1].x,
        points[i].y - points[i - 1].y
      );
    const full = width * shown * Math.min(long / (width * 5), 1) ** 0.7;
    let { x, y } = points[0];
    let fromX = x;
    let fromY = y;
    for (let i = 1; i < last; i++) {
      const turn = points[i];
      const toX = (turn.x + points[i + 1].x) / 2;
      const toY = (turn.y + points[i + 1].y) / 2;
      const pieces = Math.ceil(Math.hypot(toX - fromX, toY - fromY) / 3) || 1;
      for (let n = 1; n <= pieces; n++) {
        const t = n / pieces;
        // Swells quickly behind the pointer, then draws out to a point.
        const along = (i - 1 + t) / (last - 1);
        const swell = Math.sin(Math.PI * along ** 0.55);
        context.lineWidth = Math.max(full * swell, 0.1);
        context.beginPath();
        context.moveTo(x, y);
        x = (1 - t) ** 2 * fromX + 2 * t * (1 - t) * turn.x + t * t * toX;
        y = (1 - t) ** 2 * fromY + 2 * t * (1 - t) * turn.y + t * t * toY;
        context.lineTo(x, y);
        context.stroke();
      }
      fromX = toX;
      fromY = toY;
    }
  };

  return createStage({
    target,
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (!ribbons.length) {
        if (!pointer.inside) return false;
        const { x, y } = pointer;
        ribbons = colors.map(() => ({
          points: Array.from({ length }, () => ({ x, y })),
          vx: 0,
          vy: 0,
        }));
      }

      const moved = Math.hypot(pointer.dx, pointer.dy);
      shown += ((pointer.inside ? 1 : 0) - shown) * ease(6, dt);
      speed += (moved / dt - speed) * ease(8, dt);
      travelled += moved;
      if (moved > 0.1) {
        const turn = ease(12, dt);
        acrossX += (-pointer.dy / moved - acrossX) * turn;
        acrossY += (pointer.dx / moved - acrossY) * turn;
      }

      const steps = Math.ceil(dt * 240);
      const step = dt / steps;
      let restless = 0;
      ribbons.forEach((ribbon, layer) => {
        const { points } = ribbon;
        // The front ribbon is quick and tidy, the back one loose and late.
        const slack = layer / Math.max(ribbons.length - 1, 1);
        const pull = 27 - slack * 15;
        const drag = 2 * pull * (0.7 - slack * 0.32);
        // Even phases make the ribbons braid over each other.
        const phase = (layer / ribbons.length) * Math.PI * 2;
        const weave =
          Math.sin(travelled / 95 + phase) *
          width *
          1.15 *
          (speed / (speed + 220));
        const aimX = pointer.x + acrossX * weave;
        const aimY = pointer.y + acrossY * weave;

        const head = points[0];
        for (let n = 0; n < steps; n++) {
          ribbon.vx += ((aimX - head.x) * pull ** 2 - ribbon.vx * drag) * step;
          ribbon.vy += ((aimY - head.y) * pull ** 2 - ribbon.vy * drag) * step;
          head.x += ribbon.vx * step;
          head.y += ribbon.vy * step;
        }
        for (let i = 1; i < points.length; i++) {
          const lag = ease((34 - slack * 9) * (1 - (i / length) * 0.42), dt);
          points[i].x += (points[i - 1].x - points[i].x) * lag;
          points[i].y += (points[i - 1].y - points[i].y) * lag;
        }
        const tail = points[points.length - 1];
        restless = Math.max(
          restless,
          Math.hypot(tail.x - pointer.x, tail.y - pointer.y),
          Math.hypot(ribbon.vx, ribbon.vy) / 10
        );
      });

      if (restless < 0.5) {
        if (!pointer.inside) ribbons = [];
        return false;
      }
      context.lineCap = "round";
      for (let layer = ribbons.length - 1; layer >= 0; layer--) {
        context.strokeStyle = colors[layer];
        trace(context, ribbons[layer].points);
      }
    },
  });
}
