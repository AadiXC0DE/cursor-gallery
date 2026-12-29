import { context2d, createStage } from "./stage";

export interface KaleidoscopeOptions {
  target?: HTMLElement;
  /** The line takes these in turn as it goes. */
  colors?: string[];
  /** How many mirrors. */
  mirrors?: number;
  /** Widest part of the line, in pixels. */
  width?: number;
  /** Seconds before the line has closed up. */
  life?: number;
}

/** Pixels of travel per colour. */
const PATCH = 90;

/** Your line, drawn again in every mirror around the middle of the page. */
export function kaleidoscope({
  target,
  colors = ["#ff5436", "#ffb81f", "#8be3b4", "#ffc4d1"],
  mirrors = 8,
  width = 30,
  life = 1.5,
}: KaleidoscopeOptions = {}) {
  type Point = {
    x: number;
    y: number;
    age: number;
    color: number;
    joined: boolean;
  };
  const points: Point[] = [];
  let travelled = 0;
  let was = false;
  let lastX = 0;
  let lastY = 0;

  return createStage({
    target,
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      const middleX = stage.width / 2;
      const middleY = stage.height / 2;
      context.clearRect(0, 0, stage.width, stage.height);

      if (pointer.inside) {
        const moved = Math.hypot(pointer.x - lastX, pointer.y - lastY);
        if (!was || moved > 3) {
          travelled += was ? moved : 0;
          points.push({
            x: pointer.x - middleX,
            y: pointer.y - middleY,
            age: 0,
            color: Math.floor(travelled / PATCH) % colors.length,
            joined: was,
          });
          lastX = pointer.x;
          lastY = pointer.y;
        }
      }
      was = pointer.inside;
      for (const point of points) point.age += dt;
      while (points.length && points[0].age > life) points.shift();
      if (!points.length) return false;

      // One line, cut up by colour and thickness, then stamped in each mirror.
      const strokes: { path: Path2D; color: string; width: number }[] = [];
      const dots = colors.map(() => new Path2D());
      for (let i = 1; i < points.length; i++) {
        const from = points[i - 1];
        const to = points[i];
        if (!to.joined) continue;
        const left = 1 - to.age / life;
        const wide = Math.max(Math.round(width * Math.sqrt(left)), 1);
        const last = strokes[strokes.length - 1];
        if (last?.color === colors[to.color] && last.width === wide) {
          last.path.lineTo(to.x, to.y);
        } else {
          const path = new Path2D();
          path.moveTo(from.x, from.y);
          path.lineTo(to.x, to.y);
          strokes.push({ path, color: colors[to.color], width: wide });
        }
        // A bead where the colour changes, in the colour after next.
        if (from.color !== to.color) {
          const radius = wide * 0.85;
          const dot = dots[(to.color + 1) % colors.length];
          dot.moveTo(to.x + radius, to.y);
          dot.arc(to.x, to.y, radius, 0, Math.PI * 2);
        }
      }
      context.lineCap = context.lineJoin = "round";
      const { dpr } = stage;
      const each = (draw: () => void) => {
        for (let n = 0; n < mirrors * 2; n++) {
          const angle = (Math.floor(n / 2) / mirrors) * Math.PI * 2;
          const cos = Math.cos(angle) * dpr;
          const sin = Math.sin(angle) * dpr;
          const flip = n % 2 ? -1 : 1;
          context.setTransform(
            cos,
            sin,
            -sin * flip,
            cos * flip,
            middleX * dpr,
            middleY * dpr
          );
          draw();
        }
      };
      for (const stroke of strokes) {
        context.strokeStyle = stroke.color;
        context.lineWidth = stroke.width;
        each(() => context.stroke(stroke.path));
      }
      dots.forEach((dot, i) => {
        context.fillStyle = colors[i];
        each(() => context.fill(dot));
      });
    },
  });
}
