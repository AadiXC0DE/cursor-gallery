import { boxOf, context2d, createStage, spring } from "./stage";

export interface CrosshairLinesOptions {
  target?: HTMLElement;
  /** Subtracted from what is underneath. White inverts it. */
  color?: string;
  /** Line width, in pixels. */
  weight?: number;
  /** Pixels between the small ticks. 0 leaves the lines bare. */
  ticks?: number;
  /** Width of the corner marks around the pointer, in pixels. */
  frame?: number;
}

const FONT = '600 14px ui-monospace, "Cascadia Mono", Menlo, monospace';
/** Seconds a measurement stays up after letting go. */
const STAY = 1.1;

/** Lines across the whole area with coordinates. Hold and drag to measure. */
export function crosshairLines({
  target,
  color = "#ffffff",
  weight = 2,
  ticks = 20,
  frame = 76,
}: CrosshairLinesOptions = {}) {
  // The four sides the corner marks sit on.
  const left = spring();
  const top = spring();
  const right = spring();
  const bottom = spring();
  /** How far the lines have run out from the pointer, 0 to 1. */
  const open = spring();
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  let from: { x: number; y: number } | null = null;
  let to = { x: 0, y: 0 };
  let stay = 0;
  let held = false;
  let host: HTMLElement | null = null;
  let select = "";

  const letGo = () => {
    if (host) host.style.userSelect = select;
    host = null;
  };

  return createStage({
    target,
    hideCursor: true,
    front: true,
    ignoreReducedMotion: true,
    resize({ layer }) {
      layer.style.mixBlendMode = "difference";
    },
    press({ layer }) {
      // The next frame knows exactly where the pointer is.
      from = null;
      stay = STAY;
      letGo();
      // Dragging measures, so it should not select text as well.
      host = layer.parentElement!;
      select = host.style.userSelect;
      host.style.userSelect = "none";
    },
    release: letGo,
    destroy: letGo,
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      if (!pointer.inside && !pointer.down) {
        held = false;
        from = null;
        // They wind back in instead of vanishing.
        open.to(0, 17, 0, dt);
        if (calm || open.at < 0.004) {
          open.at = open.speed = 0;
          return false;
        }
      } else if (calm) open.at = 1;
      else open.to(1, 11, 0, dt);
      const out = pointer.inside || pointer.down;
      const { x, y } = pointer;
      if (pointer.down) {
        from ??= { x, y };
        to = { x, y };
        stay = STAY;
      } else if (from && (stay -= dt) < 0) from = null;

      const measured =
        from && Math.abs(to.x - from.x) + Math.abs(to.y - from.y) > 6
          ? from
          : null;
      const box =
        !measured && pointer.over?.isConnected
          ? boxOf(stage, pointer.over)
          : null;
      const half = (frame / 2) * (pointer.down ? 0.7 : 1);
      let goal = [x - half, y - half, x + half, y + half];
      if (box)
        goal = [
          box.x - 6,
          box.y - 6,
          box.x + box.width + 6,
          box.y + box.height + 6,
        ];
      if (measured)
        goal = [
          Math.min(measured.x, to.x),
          Math.min(measured.y, to.y),
          Math.max(measured.x, to.x),
          Math.max(measured.y, to.y),
        ];
      let restless = 0;
      [left, top, right, bottom].forEach((side, i) => {
        if (!held) side.at = goal[i];
        // The marks keep up with the pointer, but fly to a link.
        side.to(goal[i], measured ? 90 : box ? 26 : 60, box ? 0.25 : 0, dt);
        restless = Math.max(
          restless,
          Math.abs(side.at - goal[i]),
          Math.abs(side.speed) / 20
        );
      });
      held = out;

      context.fillStyle = context.strokeStyle = color;
      const line = (atX: number, atY: number, w: number, h: number) =>
        context.fillRect(atX, atY, w, h);
      const thin = weight / 2;
      // Open in the middle, so the spot itself is never covered.
      const hole = 9;
      const far = open.at * Math.max(width, height);
      const west = Math.min(x - hole, far);
      const east = Math.min(width - x - hole, far);
      const north = Math.min(y - hole, far);
      const south = Math.min(height - y - hole, far);
      line(x - hole - west, y - thin, west, weight);
      line(x + hole, y - thin, east, weight);
      line(x - thin, y - hole - north, weight, north);
      line(x - thin, y + hole, weight, south);
      context.beginPath();
      context.arc(
        x,
        y,
        Math.max(weight, 1.8) * Math.min(open.at * 4, 1),
        0,
        Math.PI * 2
      );
      context.fill();

      if (ticks > 0) {
        context.font = FONT.replace("14px", "12px");
        context.textBaseline = "middle";
        for (let n = 1; n * ticks < Math.max(width, height); n++) {
          const at = n * ticks;
          const major = n % 5 === 0;
          // Ticks stand up as the pointer passes, like grass.
          const tall = (away: number) =>
            (major ? 9 : 4) + 9 * Math.exp(-((away / 54) ** 2));
          const besideX = Math.abs(at - x);
          const besideY = Math.abs(at - y);
          if (at < width && besideX > hole + 4 && besideX < far) {
            const size = tall(besideX);
            line(at - thin, y - size, weight, size * 2);
            if (major && Math.abs(at - x) > 70) {
              context.textAlign = "center";
              context.fillText(String(at), at, y - 19);
            }
          }
          if (at < height && besideY > hole + 4 && besideY < far) {
            const size = tall(besideY);
            line(x - size, at - thin, size * 2, weight);
            if (major && Math.abs(at - y) > 60) {
              context.textAlign = "left";
              context.fillText(String(at), x + 15, at);
            }
          }
        }
      }

      if (!out) return;
      const l = left.at;
      const t = top.at;
      const r = right.at;
      const b = bottom.at;
      if (measured) {
        // Hatched, the way a drawing marks solid ground.
        context.save();
        context.beginPath();
        context.rect(l, t, r - l, b - t);
        context.clip();
        context.beginPath();
        for (let at = l - (b - t); at < r; at += 12) {
          context.moveTo(at, b);
          context.lineTo(at + b - t, t);
        }
        context.lineWidth = weight * 0.6;
        context.stroke();
        context.restore();
        context.lineWidth = weight;
        context.strokeRect(l, t, r - l, b - t);
      }
      const arm = Math.min(14, (r - l) / 3, (b - t) / 3);
      context.lineWidth = weight * 2;
      context.lineJoin = "miter";
      context.beginPath();
      for (const [cx, cy, sx, sy] of [
        [l, t, 1, 1],
        [r, t, -1, 1],
        [r, b, -1, -1],
        [l, b, 1, -1],
      ]) {
        context.moveTo(cx + arm * sx, cy);
        context.lineTo(cx, cy);
        context.lineTo(cx, cy + arm * sy);
      }
      context.stroke();

      /** A solid plate with the words cut out of it. */
      const plate = (words: string, atX: number, atY: number) => {
        const wide = context.measureText(words).width + 20;
        const px = Math.min(Math.max(atX, 4), width - wide - 4);
        const py = Math.min(Math.max(atY, 4), height - 32);
        context.fillRect(px, py, wide, 28);
        context.globalCompositeOperation = "destination-out";
        context.fillText(words, px + 10, py + 14.5);
        context.globalCompositeOperation = "source-over";
        return wide;
      };
      context.font = FONT;
      context.textAlign = "left";
      context.textBaseline = "middle";
      const sizeOf = (w: number, h: number) =>
        `${Math.round(w)} × ${Math.round(h)}`;
      const place = `${Math.round(x)}, ${Math.round(y)}`;
      const wide = context.measureText(place).width + 20;
      // Away from the edges, and away from a box being measured.
      const flipX = measured ? x < measured.x : x + half + wide + 16 > width;
      const flipY = measured ? y < measured.y : y + half + 40 > height;
      const off = measured ? 12 : half + 6;
      if (!box)
        plate(
          place,
          flipX ? x - off - wide : x + off,
          flipY ? y - off - 28 : y + off
        );
      const clear = t > 40 ? t - 36 : b + 8;
      // On a link everything goes on one plate, clear of its words.
      if (box) plate(`${place}  ${sizeOf(box.width, box.height)}`, l, clear);
      if (measured) plate(sizeOf(r - l, b - t), l, clear);
      return restless > 0.05 || open.at < 0.995 || (from && !pointer.down)
        ? undefined
        : false;
    },
  });
}
