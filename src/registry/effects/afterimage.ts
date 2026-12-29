import { context2d, createStage } from "./stage";

export interface AfterimageOptions {
  target?: HTMLElement;
  /** Inside of the arrow. */
  color?: string;
  outline?: string;
  /** Height of the arrow, in pixels. */
  size?: number;
  /** Pixels between one copy and the next. */
  spacing?: number;
  /** Seconds before a copy lets go. */
  life?: number;
}

/** A plain arrow pointer, tip at 0,0. */
const ARROW = [
  [0, 0],
  [0, 17],
  [3.9, 13.4],
  [6.5, 19.4],
  [9.3, 18.2],
  [6.8, 12.4],
  [12, 12],
];
const EDGE = 4;
const MOST = 260;

/** Pointer trails the old way: crisp arrows that hang there, then drop off. */
export function afterimage({
  target,
  color = "#ffffff",
  outline = "#18181b",
  size = 38,
  spacing = 18,
  life = 1.3,
}: AfterimageOptions = {}) {
  type Copy = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    /** Seconds until it lets go. Below zero it is falling. */
    hold: number;
    turn: number;
    turning: number;
  };
  let copies: Copy[] = [];
  let since = 0;
  const scale = size / 19.4;
  /** Middle of the arrow, which is what it tumbles around. */
  const midX = 5 * scale;
  const midY = 10 * scale;
  let sprite: HTMLCanvasElement | undefined;

  return createStage({
    target,
    resize({ dpr }) {
      // Drawn once, then stamped.
      sprite = document.createElement("canvas");
      sprite.width = Math.ceil((12 * scale + EDGE * 2) * dpr);
      sprite.height = Math.ceil((19.4 * scale + EDGE * 2) * dpr);
      const context = sprite.getContext("2d")!;
      context.scale(dpr, dpr);
      context.translate(EDGE, EDGE);
      context.beginPath();
      for (const [x, y] of ARROW) context.lineTo(x * scale, y * scale);
      context.closePath();
      context.lineWidth = 3;
      context.strokeStyle = outline;
      context.stroke();
      context.fillStyle = color;
      context.fill();
    },
    press({ pointer }) {
      // A click knocks them all loose, nearest first.
      for (const copy of copies) {
        const dx = copy.x - pointer.x;
        const dy = copy.y - pointer.y;
        const away = Math.hypot(dx, dy) || 1;
        copy.hold = Math.min(copy.hold, away / 1800);
        const kick = 26000 / (away + 70);
        copy.vx += (dx / away) * kick;
        copy.vy += (dy / away) * kick - 160;
        copy.turning += (dx < 0 ? -1 : 1) * (3 + kick / 50);
      }
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, dpr } = stage;
      context.clearRect(0, 0, stage.width, stage.height);

      copies = copies.filter((copy) => {
        copy.hold -= dt;
        if (copy.hold > 0) return true;
        copy.vy += 1900 * dt;
        copy.x += copy.vx * dt;
        copy.y += copy.vy * dt;
        copy.turn += copy.turning * dt;
        return copy.y < stage.height + size;
      });

      const moved = Math.hypot(pointer.dx, pointer.dy);
      if (pointer.inside && moved) {
        for (let at = spacing - since; at <= moved; at += spacing) {
          const behind = 1 - at / moved;
          if (copies.length >= MOST) copies.shift();
          copies.push({
            x: pointer.x - pointer.dx * behind,
            y: pointer.y - pointer.dy * behind,
            // Thrown on a little by the move that made it.
            vx: (pointer.dx / dt) * 0.05 + (Math.random() - 0.5) * 40,
            vy: -30 - Math.random() * 50,
            // Mostly in order, with the odd one hanging on.
            hold: life * (0.85 + Math.random() ** 5 * 0.7) - behind * dt,
            turn: 0,
            turning: (Math.random() - 0.5) * 9,
          });
        }
        since = (since + moved) % spacing;
      }

      const wide = sprite!.width / dpr;
      const high = sprite!.height / dpr;
      const snap = (value: number) => Math.round(value * dpr) / dpr;
      for (const { x, y, hold, turn } of copies) {
        if (hold > 0) {
          // About to go: it slips round its tip first.
          const slip = Math.max(1 - hold / 0.16, 0);
          if (!slip) {
            // Whole device pixels keep every copy as sharp as the real thing.
            context.drawImage(
              sprite!,
              snap(x - EDGE),
              snap(y - EDGE),
              wide,
              high
            );
            continue;
          }
          context.save();
          context.translate(x, y);
          context.rotate(Math.sin(slip * 9) * slip * 0.14);
          context.drawImage(sprite!, -EDGE, -EDGE, wide, high);
          context.restore();
          continue;
        }
        context.save();
        context.translate(x + midX, y + midY);
        context.rotate(turn);
        context.drawImage(sprite!, -midX - EDGE, -midY - EDGE, wide, high);
        context.restore();
      }
      return copies.length ? undefined : false;
    },
  });
}
