import { context2d, createStage } from "./stage";

export interface GrassOptions {
  target?: HTMLElement;
  /** Blades standing still. */
  color?: string;
  /** Blades being pushed aside. */
  bent?: string;
  /** Length of a blade, in pixels. */
  height?: number;
  /** Reach of the pointer, in pixels. */
  radius?: number;
  /** Distance between blades, in pixels. */
  gap?: number;
}

/** Numbers kept per blade: x, y, length, natural lean, bend, speed. */
const EACH = 6;
const clamp = (value: number, most: number) =>
  Math.max(Math.min(value, most), -most);

/** A meadow that parts around the pointer and springs back. */
export function grass({
  target,
  color = "#dfca34",
  bent = "#1f7a4a",
  height = 62,
  radius = 130,
  gap = 13,
}: GrassOptions = {}) {
  let blades = new Float32Array(0);
  let across = 0;

  return createStage({
    target,
    resize(stage) {
      across = Math.ceil(stage.width / gap) + 1;
      const step = height * 0.62;
      const rows = Math.ceil(stage.height / step) + 1;
      blades = new Float32Array(across * rows * EACH);
      for (let i = 0; i < across * rows; i++) {
        const column = i % across;
        const row = Math.floor(i / across);
        const lean = (Math.random() - 0.5) * 0.5;
        const x = (column + (row % 2) / 2 + (Math.random() - 0.5) * 0.8) * gap;
        const y =
          stage.height + 4 - (rows - 1 - row - Math.random() * 0.4) * step;
        const long = height * (0.65 + Math.random() * 0.5);
        blades.set([x, y, long, lean, lean, 0], i * EACH);
      }
    },
    press({ pointer }) {
      // A gust, straight out from the pointer.
      for (let i = 0; i < blades.length; i += EACH) {
        const dx = blades[i] - pointer.x;
        const away = Math.hypot(dx, blades[i + 1] - height / 2 - pointer.y);
        const near = Math.max(1 - away / (radius * 2.4), 0);
        blades[i + 5] += Math.sign(dx) * near * 26;
      }
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      const steps = Math.ceil(dt * 120);
      const step = dt / steps;
      const drag = clamp(pointer.dx / dt / 900, 1);
      let restless = false;

      // Row by row from the back, so near blades cover far ones.
      for (let start = 0; start < blades.length; start += across * EACH) {
        const calm = new Path2D();
        const pushed = new Path2D();
        for (let i = start; i < start + across * EACH; i += EACH) {
          const x = blades[i];
          const y = blades[i + 1];
          const long = blades[i + 2];
          const lean = blades[i + 3];
          let bend = blades[i + 4];
          let speed = blades[i + 5];
          let aim = lean;
          if (pointer.inside) {
            const dx = x - pointer.x;
            const dy = y - long / 2 - pointer.y;
            const near = 1 - (dx * dx + dy * dy) / (radius * radius);
            // Away from the pointer, and along with it when it sweeps by.
            if (near > 0)
              aim += near * (clamp(dx / 22 + lean, 1) * 1.25 + drag * 0.5);
          }
          if (Math.abs(aim - bend) > 0.002 || Math.abs(speed) > 0.01) {
            restless = true;
            const pull = aim === lean ? 9 : 15;
            for (let n = 0; n < steps; n++) {
              speed += ((aim - bend) * pull * pull - speed * pull * 0.5) * step;
              bend += speed * step;
            }
            blades[i + 4] = bend = clamp(bend, 1.75);
            blades[i + 5] = speed;
          }

          const tipX = x + Math.sin(bend) * long;
          const tipY = y - Math.cos(bend) * long;
          const midX = x + Math.sin(bend * 0.3) * long * 0.55;
          const midY = y - Math.cos(bend * 0.3) * long * 0.55;
          const path = Math.abs(bend - lean) > 0.22 ? pushed : calm;
          path.moveTo(x - 2.1, y);
          path.quadraticCurveTo(midX - 2.1, midY, tipX, tipY);
          path.quadraticCurveTo(midX + 2.1, midY, x + 2.1, y);
        }
        context.fillStyle = color;
        context.fill(calm);
        context.fillStyle = bent;
        context.fill(pushed);
      }
      return restless ? undefined : false;
    },
  });
}
