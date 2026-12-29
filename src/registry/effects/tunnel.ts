import { context2d, createStage, ease } from "./stage";

export interface TunnelOptions {
  target?: HTMLElement;
  /** Every other wall. The page shows through the rest. */
  color?: string;
  /** The way out at the far end. */
  exit?: string;
  /** How many walls deep it goes. */
  depth?: number;
  /** How far each wall turns from the one before, in degrees. */
  twist?: number;
}

/** The page becomes a corridor, and the far end goes wherever you point. */
export function tunnel({
  target,
  color = "#18181b",
  exit = "#ff5436",
  depth = 16,
  twist = 3,
}: TunnelOptions = {}) {
  let bends: { x: number; y: number }[] = [];
  let spin = 0;

  return createStage({
    target,
    resize(stage) {
      bends = Array.from({ length: depth + 1 }, () => ({
        x: stage.width / 2,
        y: stage.height / 2,
      }));
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { width, height, pointer } = stage;
      const middleX = width / 2;
      const middleY = height / 2;
      context.clearRect(0, 0, width, height);

      const goalX = pointer.inside ? pointer.x : middleX;
      const goalY = pointer.inside ? pointer.y : middleY;
      const goalSpin = (((goalX - middleX) / middleX) * twist * Math.PI) / 180;
      spin += (goalSpin - spin) * ease(5, dt);
      let moving = Math.abs(goalSpin - spin) > 0.0002;
      // The far end moves first and the walls nearest you catch up.
      for (let i = depth; i >= 0; i--) {
        const bend = bends[i];
        const lead = bends[i + 1] ?? { x: goalX, y: goalY };
        const lag = ease(i === depth ? 16 : 60, dt);
        bend.x += (lead.x - bend.x) * lag;
        bend.y += (lead.y - bend.y) * lag;
        moving ||= Math.abs(goalX - bend.x) + Math.abs(goalY - bend.y) > 0.3;
      }

      // Walls further off sit closer to where you point, but never cross.
      const centres: { x: number; y: number }[] = [];
      for (let i = 0; i <= depth; i++) {
        const shift = 1 - 0.83 ** i;
        const x = middleX + (bends[i].x - middleX) * shift;
        const y = middleY + (bends[i].y - middleY) * shift;
        const nearer = centres[i - 1] ?? { x, y };
        const room = 1.35 * 0.83 ** (i - 1) * 0.17 * 0.8;
        const keep = (to: number, from: number, half: number) =>
          Math.max(from - half * room, Math.min(from + half * room, to));
        centres.push({
          x: keep(x, nearer.x, middleX),
          y: keep(y, nearer.y, middleY),
        });
      }
      const wall = (i: number) => {
        const scale = 1.35 * 0.83 ** i;
        const { x, y } = centres[i];
        const cos = Math.cos(spin * i) * scale;
        const sin = Math.sin(spin * i) * scale;
        [
          [-middleX, -middleY],
          [middleX, -middleY],
          [middleX, middleY],
          [-middleX, middleY],
        ].forEach(([dx, dy], corner) => {
          const toX = x + dx * cos - dy * sin;
          const toY = y + dx * sin + dy * cos;
          if (corner) context.lineTo(toX, toY);
          else context.moveTo(toX, toY);
        });
        context.closePath();
      };
      context.fillStyle = color;
      context.beginPath();
      for (let i = 0; i <= depth; i++) wall(i);
      context.fill("evenodd");
      context.fillStyle = exit;
      context.beginPath();
      wall(depth);
      context.fill();
      return moving ? undefined : false;
    },
  });
}
