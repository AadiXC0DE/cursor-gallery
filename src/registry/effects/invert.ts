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

/** A disc that turns everything under it negative, and opens into rings on the move. */
export function invert({
  target,
  size = 64,
  open = 190,
  color = "#ffffff",
}: InvertOptions = {}) {
  const x = spring();
  const y = spring();
  const width = spring(0);
  // Two more discs ride inside, each later than the one around it. Where they
  // overlap the negative turns back, which draws the rings.
  const inner = [
    { x: spring(), y: spring(), share: 0.74, pull: 25 },
    { x: spring(), y: spring(), share: 0.44, pull: 17 },
  ];
  const part = spring(0);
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
        for (const disc of inner) {
          disc.x.at = pointer.x;
          disc.y.at = pointer.y;
          disc.x.speed = disc.y.speed = 0;
        }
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
      const rush = Math.hypot(x.speed, y.speed);
      const parted = held ? (pointer.down ? 1 : rush / (rush + 90)) : 0;
      part.to(parted, 13, 0.35, dt);
      let astray = Math.abs(part.at - parted) * 20 + Math.abs(part.speed);
      let aroundX = x.at;
      let aroundY = y.at;
      let around = radius;
      for (const disc of inner) {
        disc.x.to(aroundX, disc.pull, 0.3, dt);
        disc.y.to(aroundY, disc.pull, 0.3, dt);
        const r = Math.max(radius * disc.share * part.at, 0);
        // It can lean on the rim of the one around it, never through it.
        const dx = disc.x.at - aroundX;
        const dy = disc.y.at - aroundY;
        const off = Math.hypot(dx, dy);
        const most = Math.max(around - r - Math.min(2, around / 8), 0);
        if (off > most) {
          disc.x.at = aroundX + (dx / off) * most;
          disc.y.at = aroundY + (dy / off) * most;
        }
        astray = Math.max(astray, off, Math.abs(disc.x.speed) / 20);
        aroundX = disc.x.at;
        aroundY = disc.y.at;
        around = r;
        if (r < 0.3) continue;
        context.moveTo(aroundX + r, aroundY);
        context.arc(aroundX, aroundY, r, 0, Math.PI * 2);
      }
      context.fill("evenodd");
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
        Math.abs(width.at - goal) + Math.abs(width.speed) / 10 > 0.1 ||
        astray > 0.1
        ? undefined
        : false;
    },
  });
}
