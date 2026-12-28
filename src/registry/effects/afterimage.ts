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
  /** Seconds before a copy is gone. */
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

/** Pointer trails the old way: crisp arrows left along the path. */
export function afterimage({
  target,
  color = "#ffffff",
  outline = "#18181b",
  size = 38,
  spacing = 18,
  life = 1.3,
}: AfterimageOptions = {}) {
  type Copy = { x: number; y: number; age: number };
  let copies: Copy[] = [];
  let since = 0;
  const scale = size / 19.4;
  let sprite: HTMLCanvasElement | undefined;

  return createStage({
    target,
    resize({ dpr }) {
      // Drawn once, so fading never shows the outline through the fill.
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
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, dpr } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      for (const copy of copies) copy.age += dt;
      copies = copies.filter(({ age }) => age < life);

      const moved = Math.hypot(pointer.dx, pointer.dy);
      if (pointer.inside && moved) {
        for (let at = spacing - since; at <= moved; at += spacing) {
          const behind = 1 - at / moved;
          copies.push({
            x: pointer.x - pointer.dx * behind,
            y: pointer.y - pointer.dy * behind,
            age: behind * dt,
          });
        }
        since = (since + moved) % spacing;
      }

      for (const { x, y, age } of copies) {
        context.globalAlpha = 1 - (age / life) ** 3;
        // Whole device pixels keep every copy as sharp as the real thing.
        context.drawImage(
          sprite!,
          Math.round((x - EDGE) * dpr) / dpr,
          Math.round((y - EDGE) * dpr) / dpr,
          sprite!.width / dpr,
          sprite!.height / dpr
        );
      }
      context.globalAlpha = 1;
      return copies.length ? undefined : false;
    },
  });
}
