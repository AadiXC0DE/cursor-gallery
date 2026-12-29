import { context2d, createStage } from "./stage";

export interface CurtainOptions {
  target?: HTMLElement;
  /** Beads make zigzags of these. */
  colors?: string[];
  /** Space between strings, in pixels. */
  gap?: number;
  /** Width of a bead, in pixels. */
  bead?: number;
  /** How much room the pointer makes, in pixels. */
  radius?: number;
}

const STEP = 1 / 90;
/** Strings with the same bead order repeat this often. */
const REPEAT = 12;

/** A bead curtain across the page. Walk through it. */
export function curtain({
  target,
  colors = ["#ff5436", "#ffb81f", "#ffffff", "#2a4bff"],
  gap = 30,
  bead = 17,
  radius = 78,
}: CurtainOptions = {}) {
  type Strand = {
    home: number;
    x: Float32Array;
    y: Float32Array;
    oldX: Float32Array;
    oldY: Float32Array;
    awake: boolean;
    /** Hanging straight, so it can be drawn from the picture. */
    plumb: boolean;
  };
  let strands: Strand[] = [];
  let owed = 0;
  let still = 0;
  let handX = 0;
  let handY = 0;
  const pitch = bead * 1.5;
  // Each colour is drawn once and stamped, which is far quicker than arcs.
  const stamps = colors.map(() => document.createElement("canvas"));
  // Strings hanging still are cut from a drawing of the whole curtain.
  const hung = document.createElement("canvas");
  const colorOf = (column: number, i: number) =>
    Math.floor((i + Math.abs((column % REPEAT) - REPEAT / 2)) / 2) %
    stamps.length;

  return createStage({
    target,
    resize({ width, height, dpr }) {
      stamps.forEach((stamp, n) => {
        stamp.width = stamp.height = Math.ceil((bead + 2) * dpr);
        const context = stamp.getContext("2d")!;
        const middle = stamp.width / 2;
        context.arc(middle, middle, (bead / 2) * dpr, 0, Math.PI * 2);
        context.fillStyle = colors[n];
        context.fill();
        context.strokeStyle = "#18181b";
        context.lineWidth = 1.5 * dpr;
        context.stroke();
      });
      const across = Math.ceil(width / gap) + 1;
      const down = Math.ceil((height * 0.94) / pitch) + 1;
      const inset = (width - (across - 1) * gap) / 2;
      strands = Array.from({ length: across }, (_, i) => {
        const home = inset + i * gap;
        // Cut a little unevenly along the bottom.
        const count = down - (i % 2);
        const y = Float32Array.from({ length: count }, (_, n) => n * pitch - 4);
        const x = new Float32Array(count).fill(home);
        return {
          home,
          x,
          y,
          oldX: x.slice(),
          oldY: y.slice(),
          awake: false,
          plumb: true,
        };
      });
      hung.width = Math.ceil(REPEAT * (bead + 2) * dpr);
      hung.height = Math.ceil(height * dpr);
      const context = hung.getContext("2d")!;
      context.scale(dpr, dpr);
      context.fillStyle = "#18181b";
      const size = bead + 2;
      for (let column = 0; column < REPEAT; column++) {
        context.fillRect(
          (column + 0.5) * size - 0.75,
          0,
          1.5,
          (down - 2) * pitch
        );
        for (let i = 1; i < down; i++)
          context.drawImage(
            stamps[colorOf(column, i)],
            column * size,
            i * pitch - 4 - size / 2,
            size,
            size
          );
      }
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);

      const steps = Math.floor((owed += dt) / STEP);
      owed -= steps * STEP;
      const fromX = pointer.x - pointer.dx;
      const fromY = pointer.y - pointer.dy;
      const drag = Math.exp(-2.1 * STEP);
      const fall = 1400 * STEP * STEP;
      still = pointer.dx || pointer.dy ? 0 : still + dt;
      let busy = false;
      for (const strand of strands) {
        const { x, y, oldX, oldY } = strand;
        const near =
          pointer.inside &&
          Math.min(pointer.x, fromX) - radius - gap < strand.home &&
          Math.max(pointer.x, fromX) + radius + gap > strand.home;
        if (near && (pointer.dx || pointer.dy)) strand.awake = true;
        // Leaning on a hand that has just gone.
        if (!strand.plumb && !pointer.inside) strand.awake = true;
        if (!strand.awake) continue;
        strand.plumb = false;
        let motion = 0;
        for (let n = 1; n <= steps; n++) {
          handX = fromX + (pointer.dx * n) / steps;
          handY = fromY + (pointer.dy * n) / steps;
          for (let i = 1; i < x.length; i++) {
            const vx = (x[i] - oldX[i]) * drag;
            const vy = (y[i] - oldY[i]) * drag;
            oldX[i] = x[i];
            oldY[i] = y[i];
            x[i] += vx;
            y[i] += vy + fall;
            if (!pointer.inside) continue;
            const dx = x[i] - handX;
            const dy = y[i] - handY;
            const away = Math.hypot(dx, dy);
            // Mostly sideways, the way a hand parts a curtain. A string that has
            // been carried too far slips past.
            if (away < radius && Math.abs(x[i] - strand.home) < radius * 1.9) {
              const push = (radius - away) * 0.35;
              x[i] += (dx < 0 ? -1 : 1) * push;
              y[i] += (dy / (away || 1)) * push * 0.25;
            }
          }
          // Each bead is set at arm's length from the one above, so one pass
          // is enough. The bead above gets the tug back as speed.
          for (let i = 1; i < x.length; i++) {
            const dx = x[i] - x[i - 1];
            const dy = y[i] - y[i - 1];
            const off = pitch / (Math.hypot(dx, dy) || 1) - 1;
            x[i] += dx * off;
            y[i] += dy * off;
            if (i === 1) continue;
            oldX[i - 1] += dx * off * 0.92;
            oldY[i - 1] += dy * off * 0.92;
          }
          for (let i = 1; i < x.length; i++)
            motion = Math.max(motion, Math.abs(x[i] - oldX[i]));
        }
        const end = x.length - 1;
        if (
          steps &&
          motion < 0.014 &&
          !pointer.dx &&
          Math.abs(x[end] - strand.home) < 0.5
        ) {
          // Close enough to plumb that nobody sees the last of it.
          strand.awake = false;
          strand.plumb = true;
          x.fill(strand.home);
          for (let i = 0; i <= end; i++) y[i] = i * pitch - 4;
          oldX.set(x);
          oldY.set(y);
        }
        // Resting against a hand that is not going anywhere.
        if (pointer.inside && still > 5) strand.awake = false;
        busy ||= strand.awake;
      }

      const size = bead + 2;
      const { dpr } = stage;
      context.beginPath();
      strands.forEach(({ plumb, home, x, y }, column) => {
        if (plumb) {
          const high = Math.min(y[y.length - 1] + size / 2 + 1, stage.height);
          context.drawImage(
            hung,
            (column % REPEAT) * size * dpr,
            0,
            size * dpr,
            high * dpr,
            home - size / 2,
            0,
            size,
            high
          );
          return;
        }
        context.moveTo(x[0], y[0]);
        for (let i = 1; i < x.length; i++) context.lineTo(x[i], y[i]);
      });
      context.strokeStyle = "#18181b";
      context.lineWidth = 1.5;
      context.stroke();
      strands.forEach(({ plumb, x, y }, column) => {
        if (plumb) return;
        for (let i = 1; i < x.length; i++)
          context.drawImage(
            stamps[colorOf(column, i)],
            x[i] - size / 2,
            y[i] - size / 2,
            size,
            size
          );
      });
      return busy ? undefined : false;
    },
  });
}
