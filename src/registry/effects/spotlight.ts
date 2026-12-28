import { boxOf, context2d, createStage, spring } from "./stage";

export interface SpotlightOptions {
  target?: HTMLElement;
  /** What the unlit part is covered with. */
  color?: string;
  /** How dark it gets, 0 to 1. */
  darkness?: number;
  /** Width of the light, in pixels. */
  size?: number;
  /** Width of the soft edge, in pixels. 0 is a clean cut. */
  soft?: number;
}

/** The lights go out, apart from one circle that follows the pointer. */
export function spotlight({
  target,
  color = "#18181b",
  darkness = 0.9,
  size = 300,
  soft = 0,
}: SpotlightOptions = {}) {
  const x = spring();
  const y = spring();
  // A second, looser light. Where only it falls, it is half dark.
  const lateX = spring();
  const lateY = spring();
  const radius = spring();
  let lit = true;

  return createStage({
    target,
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      // Wide enough to light everything, wherever it stands.
      const all = Math.hypot(width, height) * 1.1;
      if (lit) {
        if (!pointer.inside) return false;
        x.at = lateX.at = pointer.x;
        y.at = lateY.at = pointer.y;
        radius.at = all;
        radius.speed = 0;
        lit = false;
      }
      let goalX = pointer.x;
      let goalY = pointer.y;
      let goal = (size / 2) * (pointer.down ? 0.55 : 1);
      if (pointer.over?.isConnected) {
        // Open up, and lean toward the middle of what it is on.
        const box = boxOf(stage, pointer.over);
        const reach = Math.hypot(box.width, box.height) / 2 + 40;
        goal = Math.max(goal * 1.35, Math.min(reach, size * 1.6));
        goalX += (box.x + box.width / 2 - goalX) * 0.5;
        goalY += (box.y + box.height / 2 - goalY) * 0.5;
      }
      if (!pointer.inside) goal = all;
      x.to(goalX, 24, 0.12, dt);
      y.to(goalY, 24, 0.12, dt);
      lateX.to(x.at, 15, 0.3, dt);
      lateY.to(y.at, 15, 0.3, dt);
      radius.to(goal, pointer.inside ? 11 : 5, pointer.inside ? 0.3 : 0, dt);
      const r = Math.max(radius.at, 0);
      if (!pointer.inside && r > all * 0.97) {
        lit = true;
        return false;
      }

      context.globalAlpha = darkness;
      context.fillStyle = color;
      context.fillRect(0, 0, width, height);
      context.globalAlpha = 1;
      context.globalCompositeOperation = "destination-out";
      const light = (
        atX: number,
        atY: number,
        size: number,
        strength: number
      ) => {
        const edge = Math.min(soft, size * 2) / 2;
        const paint = edge
          ? context.createRadialGradient(
              atX,
              atY,
              Math.max(size - edge, 0),
              atX,
              atY,
              size + edge
            )
          : null;
        paint?.addColorStop(0, `rgb(0 0 0 / ${strength})`);
        paint?.addColorStop(1, "rgb(0 0 0 / 0)");
        context.fillStyle = paint ?? `rgb(0 0 0 / ${strength})`;
        context.beginPath();
        context.arc(atX, atY, size + edge, 0, Math.PI * 2);
        context.fill();
      };
      light(lateX.at, lateY.at, r * 1.22, 0.45);
      light(x.at, y.at, r, 1);
      context.globalCompositeOperation = "source-over";

      const moving =
        Math.abs(lateX.at - goalX) + Math.abs(lateY.at - goalY) > 0.1 ||
        Math.abs(r - goal) > 0.1 ||
        Math.abs(radius.speed) + Math.abs(lateX.speed) > 1;
      return moving ? undefined : false;
    },
  });
}
