import { context2d, createStage, spring, type Stage } from "./stage";

export interface InvertOptions {
  target?: HTMLElement;
  /** Width over nothing in particular, in pixels. */
  size?: number;
  /** Width over text and links, in pixels. */
  open?: number;
  /** Subtracted from what is underneath. White is a true negative. */
  color?: string;
}

/** Is there a line of text or something to click right here? */
function reading({ layer, pointer }: Stage) {
  if (pointer.over) return true;
  const from = layer.getBoundingClientRect();
  const x = pointer.x + from.left;
  const y = pointer.y + from.top;
  const range = document.createRange();
  for (const node of document.elementFromPoint(x, y)?.childNodes ?? []) {
    if (node.nodeType !== Node.TEXT_NODE || !node.nodeValue?.trim()) continue;
    range.selectNodeContents(node);
    for (const line of range.getClientRects())
      if (
        x > line.left - 8 &&
        x < line.right + 8 &&
        y > line.top - 4 &&
        y < line.bottom + 4
      )
        return true;
  }
  return false;
}

/** A disc that turns everything under it into its negative. */
export function invert({
  target,
  size = 40,
  open = 190,
  color = "#ffffff",
}: InvertOptions = {}) {
  const x = spring();
  const y = spring();
  const width = spring(0);
  let held = false;
  let wide = false;

  return createStage({
    target,
    hideCursor: true,
    front: true,
    ignoreReducedMotion: true,
    resize({ layer }) {
      layer.style.mixBlendMode = "difference";
    },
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
      wide = held && reading(stage);
      const goal = held ? (wide ? open : size) * (pointer.down ? 0.72 : 1) : 0;
      x.to(pointer.x, 42, 0.1, dt);
      y.to(pointer.y, 42, 0.1, dt);
      width.to(goal, wide ? 15 : 20, 0.34, dt);

      context.fillStyle = color;
      context.beginPath();
      const radius = Math.max(width.at / 2, 0);
      context.arc(x.at, y.at, radius, 0, Math.PI * 2);
      context.fill();
      // Once it is too big to aim with, a pinhole marks the spot that clicks.
      const hole = Math.min(Math.max((width.at - size) / 12, 0), 3.5);
      if (hole > 0.2) {
        context.globalCompositeOperation = "xor";
        context.beginPath();
        context.arc(pointer.x, pointer.y, hole, 0, Math.PI * 2);
        context.fill();
        context.globalCompositeOperation = "source-over";
      }
      return Math.abs(x.at - pointer.x) + Math.abs(y.at - pointer.y) > 0.05 ||
        Math.abs(width.at - goal) + Math.abs(width.speed) / 10 > 0.1
        ? undefined
        : false;
    },
  });
}
