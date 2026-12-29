import { context2d, createStage, ease, spring } from "./stage";

export interface StringOptions {
  target?: HTMLElement;
  /** Length of the string, in pixels. */
  length?: number;
  /** Width of the weight, in pixels. */
  weight?: number;
  color?: string;
  /** The string, and the metal on the weight. */
  line?: string;
}

const LINKS = 22;

/** A plumb bob on a string that hums when it snaps tight. Hold to reel it in. */
export function string({
  target,
  length = 210,
  weight = 54,
  color = "#ff5436",
  line = "#18181b",
}: StringOptions = {}) {
  type Knot = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    /** Where this step started. */
    fromX: number;
    fromY: number;
  };
  let knots: Knot[] = [];
  let held = false;
  let reach = 0;
  const hum = spring();
  let slack = 0;

  return createStage({
    target,
    press() {
      hum.speed += 420;
    },
    release() {
      hum.speed -= 420;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (pointer.inside && !held) {
        // A new string drops out of the pointer.
        knots = Array.from({ length: LINKS + 1 }, (_, i) => ({
          x: pointer.x + i * 0.2,
          y: pointer.y + i * 0.2,
          vx: 0,
          vy: 0,
          fromX: 0,
          fromY: 0,
        }));
        reach = length * 0.1;
      }
      held = pointer.inside;
      if (!knots.length) return false;

      // In a small box the bob still has to fit.
      const goal =
        Math.min(length, stage.height * 0.42) * (pointer.down ? 0.3 : 1);
      reach += (goal - reach) * ease(7, dt);
      const link = reach / LINKS;
      const steps = Math.ceil(dt * 180);
      const step = dt / steps;
      const air = Math.exp(-0.7 * step);
      for (let n = 1; n <= steps; n++) {
        for (const knot of knots) {
          knot.fromX = knot.x;
          knot.fromY = knot.y;
          knot.vx *= air;
          knot.vy = knot.vy * air + 2600 * step;
          knot.x += knot.vx * step;
          knot.y += knot.vy * step;
        }
        for (let pass = 0; pass < 26; pass++) {
          if (held) {
            knots[0].x = pointer.x - pointer.dx * (1 - n / steps);
            knots[0].y = pointer.y - pointer.dy * (1 - n / steps);
          }
          for (let i = 0; i < LINKS; i++) {
            const a = knots[i];
            const b = knots[i + 1];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const gap = Math.hypot(dx, dy) || 1e-4;
            // String can go slack but never stretch.
            if (gap <= link) continue;
            // The pointer never gives, and the weight barely does.
            const give = i === 0 && held ? 0 : 1;
            const take = i === LINKS - 1 ? 0.08 : 1;
            const pull = (gap - link) / gap / (give + take);
            a.x += dx * pull * give;
            a.y += dy * pull * give;
            b.x -= dx * pull * take;
            b.y -= dy * pull * take;
          }
        }
        for (const knot of knots) {
          knot.vx = (knot.x - knot.fromX) / step;
          knot.vy = (knot.y - knot.fromY) / step;
        }
      }

      if (!held && knots.every(({ y }) => y > stage.height + weight)) {
        knots = [];
        return false;
      }

      const end = knots[LINKS];
      const straight =
        Math.hypot(end.x - knots[0].x, end.y - knots[0].y) / (reach || 1);
      slack = Math.max(slack - dt * 0.4, 1 - straight);
      if (slack > 0.05 && straight > 0.985) {
        // The slack just ran out, so it twangs.
        hum.speed += Math.min(slack * 5200, 900) * (hum.at < 0 ? -1 : 1);
        slack = 0;
      }
      hum.to(0, 82, 0.955, dt);
      const alongX = (end.x - knots[0].x) / (reach || 1);
      const alongY = (end.y - knots[0].y) / (reach || 1);
      const shape = knots.map(({ x, y }, i) => {
        const swell = Math.sin((i / LINKS) * Math.PI) * hum.at;
        return { x: x - alongY * swell, y: y + alongX * swell };
      });
      context.beginPath();
      context.moveTo(knots[0].x, knots[0].y);
      for (let i = 1; i < LINKS; i++)
        context.quadraticCurveTo(
          shape[i].x,
          shape[i].y,
          (shape[i].x + shape[i + 1].x) / 2,
          (shape[i].y + shape[i + 1].y) / 2
        );
      context.lineTo(end.x, end.y);
      context.lineWidth = 3.5;
      context.lineCap = context.lineJoin = "round";
      context.strokeStyle = line;
      context.stroke();

      // The bob hangs in line with the last stretch of string.
      const above = knots[LINKS - 3];
      context.translate(end.x, end.y);
      context.rotate(
        Math.atan2(end.y - above.y, end.x - above.x) - Math.PI / 2
      );
      context.scale(weight / 40, weight / 40);
      context.fillStyle = line;
      context.fillRect(-6, -2, 12, 12);
      context.beginPath();
      context.moveTo(-7.2, 45);
      context.lineTo(7.2, 45);
      context.lineTo(0, 66);
      context.fill();
      context.fillStyle = color;
      context.beginPath();
      context.moveTo(-14, 9);
      context.lineTo(14, 9);
      context.quadraticCurveTo(20, 9, 20, 16);
      context.quadraticCurveTo(20, 24, 7.2, 46);
      context.lineTo(-7.2, 46);
      context.quadraticCurveTo(-20, 24, -20, 16);
      context.quadraticCurveTo(-20, 9, -14, 9);
      context.fill();

      const moving =
        pointer.dx !== 0 ||
        pointer.dy !== 0 ||
        Math.abs(goal - reach) > 0.1 ||
        Math.abs(hum.at) + Math.abs(hum.speed) / 80 > 0.1 ||
        knots.some(({ vx, vy }) => Math.abs(vx) + Math.abs(vy) > 2);
      return moving || !held ? undefined : false;
    },
  });
}
