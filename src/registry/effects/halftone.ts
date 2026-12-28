import { context2d, createStage, ease } from "./stage";

export interface HalftoneOptions {
  target?: HTMLElement;
  /** Two inks, first plate and second plate. */
  colors?: string[];
  /** Distance between dots, in pixels. */
  gap?: number;
  /** Reach of the pointer, in pixels. */
  radius?: number;
  /** How far the second plate is out of line, in pixels. */
  slip?: number;
}

/** Screen angles far enough apart to keep the plates from clashing. */
const ANGLES = [15, 75];

/** Two printing plates that swell under the pointer and never quite line up. */
export function halftone({
  target,
  colors = ["#ff6f8f", "#2a4bff"],
  gap = 15,
  radius = 230,
  slip = 26,
}: HalftoneOptions = {}) {
  const plates = ANGLES.map((angle, i) => ({
    cos: Math.cos((angle * Math.PI) / 180),
    sin: Math.sin((angle * Math.PI) / 180),
    color: colors[i % colors.length],
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    /** x, y, x, y… */
    dots: new Float32Array(0),
  }));
  let shown = 0;
  let thump = 0;

  return createStage({
    target,
    resize({ width, height }) {
      const across = Math.ceil(Math.hypot(width, height) / 2 / gap) + 1;
      for (const plate of plates) {
        const dots: number[] = [];
        for (let r = -across; r <= across; r++)
          for (let c = -across; c <= across; c++) {
            const x = width / 2 + (c * plate.cos - r * plate.sin) * gap;
            const y = height / 2 + (c * plate.sin + r * plate.cos) * gap;
            if (x > -gap && y > -gap && x < width + gap && y < height + gap)
              dots.push(x, y);
          }
        plate.dots = Float32Array.from(dots);
      }
    },
    press() {
      thump = 1;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      if (shown < 0.01 && pointer.inside)
        for (const plate of plates) {
          plate.x = pointer.x;
          plate.y = pointer.y;
        }
      const goal = pointer.inside ? 1 : 0;
      shown += (goal - shown) * ease(6, dt);
      thump *= Math.exp(-5 * dt);
      let restless = Math.abs(goal - shown) + thump;

      // Where the inks overlap they darken, as they would on paper.
      context.globalCompositeOperation = "multiply";
      plates.forEach((plate, i) => {
        // The second plate is on a looser spring, so it slides past on turns.
        const pull = i ? 9 : 24;
        const drag = 2 * pull * (i ? 0.5 : 0.9);
        const aimX = pointer.x + (i ? slip : 0);
        const aimY = pointer.y + (i ? slip * 0.6 : 0);
        const steps = Math.ceil(dt * 120);
        const step = dt / steps;
        for (let n = 0; n < steps; n++) {
          plate.vx += ((aimX - plate.x) * pull * pull - plate.vx * drag) * step;
          plate.vy += ((aimY - plate.y) * pull * pull - plate.vy * drag) * step;
          plate.x += plate.vx * step;
          plate.y += plate.vy * step;
        }
        restless += (Math.abs(plate.vx) + Math.abs(plate.vy)) / 100;

        const { dots } = plate;
        const limit = (radius * (1 + thump * 0.45)) ** 2;
        context.beginPath();
        for (let n = 0; n < dots.length; n += 2) {
          const x = dots[n];
          const y = dots[n + 1];
          const far = ((x - plate.x) ** 2 + (y - plate.y) ** 2) / limit;
          if (far >= 1) {
            // At rest only the first plate shows, as a faint even grid.
            if (!i) context.rect(x - 1, y - 1, 2, 2);
            continue;
          }
          const dot = (i ? 0 : 1.1) + gap * 0.56 * (1 - far) * shown;
          context.moveTo(x + dot, y);
          context.arc(x, y, dot, 0, Math.PI * 2);
        }
        context.fillStyle = plate.color;
        context.fill();
      });
      context.globalCompositeOperation = "source-over";
      return restless > 0.01 ? undefined : false;
    },
  });
}
