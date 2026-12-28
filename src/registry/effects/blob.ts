import { boxOf, context2d, createStage, spring } from "./stage";

export interface BlobOptions {
  target?: HTMLElement;
  /** Subtracted from what is underneath. White inverts it. */
  color?: string;
  /** Width at rest, in pixels. */
  size?: number;
  /** How far the tail trails behind, 0 to 1. */
  stretch?: number;
  /** How much it jiggles, 0 to 1. */
  wobble?: number;
}

/** Anything larger is a panel, not a button, and gets no pill. */
const WIDEST = 420;
const TALLEST = 140;
const DROPS = 26;

/** A drop of liquid that pulls into a teardrop and flattens behind links. */
export function blob({
  target,
  color = "#ffffff",
  size = 110,
  stretch = 0.6,
  wobble = 0.5,
}: BlobOptions = {}) {
  // Three springs, each looser than the last, bend the body like a spine.
  const spine = [0, 1, 2].map((i) => ({
    x: spring(),
    y: spring(),
    pull: 38 - i * (6 + stretch * 8),
  }));
  const width = spring(0);
  const height = spring(0);
  const pip = spring(0);
  let held = false;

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
      if (pointer.inside && !held && width.at < 1)
        for (const { x, y } of spine) {
          x.at = pointer.x;
          y.at = pointer.y;
          x.speed = y.speed = 0;
        }
      held = pointer.inside;

      let box = pointer.over?.isConnected ? boxOf(stage, pointer.over) : null;
      if (box && (box.width > WIDEST || box.height > TALLEST)) box = null;
      const goalX = box ? box.x + box.width / 2 : pointer.x;
      const goalY = box ? box.y + box.height / 2 : pointer.y;
      const round = held ? size * (pointer.down ? 0.74 : 1) : 0;
      const pad = pointer.down ? 3 : 10;
      const wide = box ? box.width + pad * 2.6 : round;
      const high = box ? box.height + pad * 2 : round;

      let restless = 0;
      let aimX = goalX;
      let aimY = goalY;
      for (const { x, y, pull } of spine) {
        const bounce = 0.16 + wobble * 0.4;
        x.to(aimX, pull, bounce, dt);
        y.to(aimY, pull, bounce, dt);
        restless = Math.max(
          restless,
          Math.abs(x.at - goalX) + Math.abs(y.at - goalY),
          (Math.abs(x.speed) + Math.abs(y.speed)) / 10
        );
        aimX = x.at;
        aimY = y.at;
      }
      width.to(wide, 20, 0.2 + wobble * 0.35, dt);
      height.to(high, 24, 0.2 + wobble * 0.35, dt);
      pip.to(held ? 4.5 : 0, 26, 0.2, dt);
      restless = Math.max(
        restless,
        Math.abs(width.at - wide) + Math.abs(height.at - high),
        Math.abs(width.speed) / 10,
        Math.abs(pip.speed)
      );

      const [head, belly, tail] = spine;
      let reach = Math.hypot(tail.x.at - head.x.at, tail.y.at - head.y.at);
      // It holds together: past this the tail is dragged along.
      const most = size * (0.6 + stretch * 2.4);
      if (reach > most) {
        tail.x.at = head.x.at + ((tail.x.at - head.x.at) * most) / reach;
        tail.y.at = head.y.at + ((tail.y.at - head.y.at) * most) / reach;
        reach = most;
      }
      // The same amount of liquid has to cover more ground.
      const thin = 1 / Math.sqrt(1 + reach / (size * 2.4));
      const w = Math.max(width.at, 0) * thin;
      const h = Math.max(height.at, 0) * thin;
      context.fillStyle = color;
      context.beginPath();
      context.roundRect(
        head.x.at - w / 2,
        head.y.at - h / 2,
        w,
        h,
        Math.min(w, h) / 2
      );
      const full = Math.min(w, h) / 2;
      let fromX = head.x.at;
      let fromY = head.y.at;
      let from = full;
      for (let i = 1; i <= DROPS; i++) {
        const t = i / DROPS;
        const toX =
          (1 - t) ** 2 * head.x.at +
          2 * t * (1 - t) * belly.x.at +
          t * t * tail.x.at;
        const toY =
          (1 - t) ** 2 * head.y.at +
          2 * t * (1 - t) * belly.y.at +
          t * t * tail.y.at;
        const to = full * (1 - t) ** 1.25 + 1.5 * t;
        // Join each drop to the last with a tapered band.
        const angle = Math.atan2(toY - fromY, toX - fromX);
        const gap = Math.hypot(toX - fromX, toY - fromY);
        if (gap > from - to) {
          const lean = Math.acos((from - to) / gap);
          context.moveTo(
            fromX + Math.cos(angle + lean) * from,
            fromY + Math.sin(angle + lean) * from
          );
          context.arc(fromX, fromY, from, angle + lean, angle - lean, false);
          context.arc(toX, toY, to, angle - lean, angle + lean, false);
        }
        fromX = toX;
        fromY = toY;
        from = to;
      }
      context.fill();

      // The exact spot: a hole in the drop, or a dot where there is no drop.
      context.globalCompositeOperation = "xor";
      context.beginPath();
      context.arc(pointer.x, pointer.y, Math.max(pip.at, 0), 0, Math.PI * 2);
      context.fill();
      context.globalCompositeOperation = "source-over";
      return restless > 0.1 ? undefined : false;
    },
  });
}
