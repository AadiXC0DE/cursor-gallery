import { boxOf, context2d, createStage, ease, spring } from "./stage";

export interface RingOptions {
  target?: HTMLElement;
  color?: string;
  /** Width of the ring, in pixels. */
  size?: number;
  /** Line width, in pixels. */
  weight?: number;
  /** How far behind the ring runs, 0 to 1. */
  lag?: number;
}

/** Space between the ring and a link it has closed around. */
const GAP = 7;

/** A dot that is the pointer, and a ring that catches up and hugs links. */
export function ring({
  target,
  color = "#2a4bff",
  size = 76,
  weight = 5,
  lag = 0.5,
}: RingOptions = {}) {
  const x = spring();
  const y = spring();
  const width = spring(0);
  const height = spring(0);
  const corner = spring(0);
  const dot = spring(0);
  /** Velocity, smoothed, for the stretch. */
  let vx = 0;
  let vy = 0;
  /** 1 while the ring is loose, 0 once it holds a link. */
  let loose = 1;
  let held = false;
  const chase = 34 - lag * 24;

  return createStage({
    target,
    hideCursor: true,
    front: true,
    ignoreReducedMotion: true,
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (pointer.inside && !held && width.at < 1) {
        x.at = pointer.x;
        y.at = pointer.y;
        x.speed = y.speed = 0;
      }
      held = pointer.inside;

      const over = pointer.over?.isConnected ? pointer.over : null;
      const box = over && boxOf(stage, over);
      const hug = pointer.down ? GAP - 5 : GAP;
      const round = held ? size * (pointer.down ? 0.62 : 1) : 0;
      const wide = box ? box.width + hug * 2 : round;
      const high = box ? box.height + hug * 2 : round;
      // Square corners stay square. Round ones grow with the gap.
      const bend = box ? (box.radius ? box.radius + hug : 0) : round / 2;
      const goalX = box ? box.x + box.width / 2 : pointer.x;
      const goalY = box ? box.y + box.height / 2 : pointer.y;

      const pull = box ? 24 : chase;
      x.to(goalX, pull, 0.24, dt);
      y.to(goalY, pull, 0.24, dt);
      // It can fall behind, but the dot never gets away from it.
      const behind = Math.hypot(x.at - goalX, y.at - goalY);
      if (!box && behind > size * 0.85) {
        x.at = goalX + ((x.at - goalX) * size * 0.85) / behind;
        y.at = goalY + ((y.at - goalY) * size * 0.85) / behind;
      }
      width.to(wide, 24, 0.3, dt);
      height.to(high, 24, 0.3, dt);
      corner.to(bend, 26, 0, dt);
      dot.to(held ? weight * (pointer.down ? 2.1 : 1.5) : 0, 30, 0.35, dt);
      loose += ((box ? 0 : 1) - loose) * ease(16, dt);
      vx += (x.speed - vx) * ease(26, dt);
      vy += (y.speed - vy) * ease(26, dt);

      const w = Math.max(width.at, 0);
      const h = Math.max(height.at, 0);
      context.strokeStyle = context.fillStyle = color;
      if (w > 1 && h > 1) {
        // Stretch along the way it is going, and thin out across it.
        const speed = Math.hypot(vx, vy);
        const long = 1 + (loose * 0.75 * speed) / (speed + 900);
        const thin = 1 / long;
        const ux = speed > 0.01 ? vx / speed : 1;
        const uy = speed > 0.01 ? vy / speed : 0;
        const skew = (long - thin) * ux * uy;
        context.save();
        context.translate(x.at, y.at);
        context.transform(
          long * ux * ux + thin * uy * uy,
          skew,
          skew,
          long * uy * uy + thin * ux * ux,
          0,
          0
        );
        context.beginPath();
        context.roundRect(
          -w / 2,
          -h / 2,
          w,
          h,
          Math.min(Math.max(corner.at, 0), w / 2, h / 2)
        );
        // Stroked outside the stretch, so the line keeps one width.
        context.restore();
        context.lineWidth = Math.min(weight, w / 2);
        context.stroke();
      }
      context.beginPath();
      context.arc(pointer.x, pointer.y, Math.max(dot.at, 0), 0, Math.PI * 2);
      context.fill();

      const moving =
        Math.abs(x.at - goalX) +
          Math.abs(y.at - goalY) +
          Math.abs(w - wide) +
          Math.abs(h - high) +
          Math.abs(corner.at - bend) >
          0.1 ||
        Math.abs(x.speed) + Math.abs(y.speed) + Math.abs(width.speed) > 1 ||
        Math.abs(dot.speed) > 0.5;
      return moving ? undefined : false;
    },
  });
}
