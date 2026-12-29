import { context2d, createStage, ease } from "./stage";

export interface SundialOptions {
  target?: HTMLElement;
  /** Tops of the pegs. */
  color?: string;
  shade?: string;
  /** Space between pegs, in pixels. */
  gap?: number;
  /** Width of a peg, in pixels. */
  size?: number;
  /** How long the shadows get. */
  length?: number;
}

/** A field of pegs with the sun on your pointer. Shadows point away from it. */
export function sundial({
  target,
  color = "#ffffff",
  shade = "#18181b",
  gap = 74,
  size = 20,
  length = 0.62,
}: SundialOptions = {}) {
  let pegs: { x: number; y: number }[] = [];
  let up = 0;
  let placed = false;
  const sun = { x: 0, y: 0 };

  return createStage({
    target,
    resize({ width, height }) {
      const across = Math.ceil(width / gap) + 2;
      const down = Math.ceil(height / gap) + 2;
      pegs = Array.from({ length: across * down }, (_, i) => {
        const row = Math.floor(i / across);
        return {
          x: ((i % across) - 0.5 + (row % 2) / 2) * gap,
          y: (row - 0.5) * gap,
        };
      });
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (!placed && pointer.inside) {
        sun.x = pointer.x;
        sun.y = pointer.y;
        placed = true;
      }
      const goal = pointer.inside ? 1 : 0;
      up += (goal - up) * ease(7, dt);
      sun.x += (pointer.x - sun.x) * ease(14, dt);
      sun.y += (pointer.y - sun.y) * ease(14, dt);

      const half = size / 2;
      // One path for every shadow, so they never double up where they cross.
      context.beginPath();
      for (const { x, y } of pegs) {
        const dx = x - sun.x;
        const dy = y - sun.y;
        const away = Math.hypot(dx, dy) || 1;
        const long = Math.min(away * length, gap * 1.8) * up;
        const toX = (dx / away) * long;
        const toY = (dy / away) * long;
        // Shadows spread a little as they go.
        const far = half * (1 + (long / gap) * 0.16);
        const signX = dx < 0 ? -1 : 1;
        const signY = dy < 0 ? -1 : 1;
        // Always the same way round, or crossing shadows would cancel out.
        const outline = [
          [x - half * signX, y + half * signY],
          [x - half * signX, y - half * signY],
          [x + half * signX, y - half * signY],
          [x + toX + far * signX, y + toY - far * signY],
          [x + toX + far * signX, y + toY + far * signY],
          [x + toX - far * signX, y + toY + far * signY],
        ];
        if (signX * signY < 0) outline.reverse();
        outline.forEach(([atX, atY], i) =>
          i ? context.lineTo(atX, atY) : context.moveTo(atX, atY)
        );
        context.closePath();
      }
      context.fillStyle = shade;
      context.fill();
      context.fillStyle = color;
      for (const { x, y } of pegs)
        context.fillRect(x - half, y - half, size, size);

      if (Math.abs(goal - up) > 0.002) return;
      if (!pointer.inside) placed = false;
      return Math.hypot(pointer.x - sun.x, pointer.y - sun.y) > 0.1
        ? undefined
        : false;
    },
  });
}
