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

/** Ribbons that trail the pointer with a little weight of their own. */
export function silk({
  target,
  colors = ["#ff5436", "#ffb81f", "#2a4bff"],
  width = 14,
  length = 26,
}: SilkOptions = {}) {
  type Point = { x: number; y: number };
  let ribbons: Point[][] = [];
  let shown = 0;

  return createStage({
    target,
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (!ribbons.length) {
        if (!pointer.inside) return false;
        ribbons = colors.map(() =>
          Array.from({ length }, () => ({ x: pointer.x, y: pointer.y }))
        );
      }

      shown += ((pointer.inside ? 1 : 0) - shown) * ease(6, dt);
      let spread = 0;

      ribbons.forEach((points, layer) => {
        // Each ribbon is a touch lazier than the one in front of it.
        const pull = 46 - layer * 9;
        points[0].x += (pointer.x - points[0].x) * ease(pull, dt);
        points[0].y += (pointer.y - points[0].y) * ease(pull, dt);
        for (let i = 1; i < points.length; i++) {
          const lag = ease(pull * (1 - i / (points.length * 1.6)), dt);
          points[i].x += (points[i - 1].x - points[i].x) * lag;
          points[i].y += (points[i - 1].y - points[i].y) * lag;
        }
        const tail = points[points.length - 1];
        spread = Math.max(
          spread,
          Math.hypot(tail.x - points[0].x, tail.y - points[0].y)
        );
      });

      for (let layer = ribbons.length - 1; layer >= 0; layer--) {
        const points = ribbons[layer];
        const left: Point[] = [];
        const right: Point[] = [];
        points.forEach((point, i) => {
          const before = points[Math.max(i - 1, 0)];
          const after = points[Math.min(i + 1, points.length - 1)];
          const nx = before.y - after.y;
          const ny = after.x - before.x;
          const size = Math.hypot(nx, ny) || 1;
          const t = i / (points.length - 1);
          const half = (width / 2) * Math.sin(Math.PI * Math.sqrt(t)) * shown;
          left.push({
            x: point.x + (nx / size) * half,
            y: point.y + (ny / size) * half,
          });
          right.unshift({
            x: point.x - (nx / size) * half,
            y: point.y - (ny / size) * half,
          });
        });
        context.beginPath();
        [...left, ...right].forEach(({ x, y }) => context.lineTo(x, y));
        context.closePath();
        context.fillStyle = colors[layer];
        context.fill();
      }
      return pointer.inside || spread > 0.5 ? undefined : false;
    },
  });
}
