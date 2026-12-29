import { context2d, createStage, ease, spring } from "./stage";

export interface PawOptions {
  target?: HTMLElement;
  color?: string;
  /** Stripes up the arm. */
  stripe?: string;
  ink?: string;
  /** Edge the cat is sitting behind. `auto` takes the one with room to reach. */
  side?: "auto" | "bottom" | "top" | "left" | "right";
  /** Width of the paw, in pixels. */
  size?: number;
}

/** A cat just off the page that cannot leave your pointer alone. */
export function paw({
  target,
  color = "#ff9a3d",
  stripe = "#d9601a",
  ink = "#18181b",
  side: wanted = "auto",
  size = 118,
}: PawOptions = {}) {
  const x = spring();
  const y = spring();
  const base = { x: 0, y: 0 };
  let goalX = 0;
  let goalY = 0;
  let wait = 0;
  let swat = 0;
  let still = 0;
  let out = false;
  let placed = false;

  return createStage({
    target,
    press() {
      wait = 0;
      still = 0;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { width, height, pointer } = stage;
      context.clearRect(0, 0, width, height);
      // Reaching across a wide page shows off the whole arm. A narrow one only
      // has room at the top, since words tend to sit at the bottom.
      const side = wanted === "auto" ? (width < 600 ? "top" : "right") : wanted;
      const upright = side === "bottom" || side === "top";
      const edgeX = side === "left" ? -size : width + size;
      const edgeY = side === "top" ? -size : height + size;
      const homeX = upright ? pointer.x : edgeX;
      const homeY = upright ? edgeY : pointer.y;
      if (!placed) {
        if (!pointer.inside) return false;
        placed = true;
        x.at = base.x = homeX;
        y.at = base.y = homeY;
        wait = 0;
      }
      still = pointer.dx || pointer.dy ? 0 : still + dt;

      // The shoulder shuffles along behind the edge, in no hurry.
      base.x += (homeX - base.x) * ease(3, dt);
      base.y += (homeY - base.y) * ease(3, dt);

      wait -= dt;
      swat -= dt;
      const awayX = pointer.x - x.at;
      const awayY = pointer.y - y.at;
      const missed = Math.hypot(awayX, awayY);
      if (!pointer.inside) {
        goalX = homeX;
        goalY = homeY;
        out = false;
      } else if (wait < 0 && (missed > size * 0.35 || !out || still < 0.1)) {
        // A swipe: right at it, and slightly past.
        swat = 0.2;
        wait = 0.42 + Math.random() * 0.3;
        out = true;
      }
      if (out && swat > 0) {
        goalX = pointer.x + pointer.dx * 2;
        goalY = pointer.y + pointer.dy * 2;
      } else if (out && still < 0.5) {
        // Draws back a little and lines up the next one.
        goalX = pointer.x + (base.x - pointer.x) * 0.2;
        goalY = pointer.y + (base.y - pointer.y) * 0.2;
      } else if (out) {
        // Got it. Keeps a paw on it.
        goalX = pointer.x;
        goalY = pointer.y;
      }
      const pull = swat > 0 ? 34 : 13;
      x.to(goalX, pull, 0.3, dt);
      y.to(goalY, pull, 0.3, dt);

      const armX = x.at - base.x;
      const armY = y.at - base.y;
      const long = Math.hypot(armX, armY) || 1;
      // The arm bows out to one side, more when it is folded up.
      const bow = Math.max(size * 1.1 - long * 0.12, size * 0.2);
      const bendX = (base.x + x.at) / 2 - (armY / long) * bow;
      const bendY = (base.y + y.at) / 2 + (armX / long) * bow;
      const angle = Math.atan2(x.at - bendX, bendY - y.at);
      const line = Math.max(size * 0.045, 2.5);
      const thick = size * 0.62;

      context.lineCap = "butt";
      const arm = new Path2D();
      arm.moveTo(base.x, base.y);
      arm.quadraticCurveTo(bendX, bendY, x.at, y.at);
      context.strokeStyle = ink;
      context.lineWidth = thick + line * 2;
      context.stroke(arm);
      context.strokeStyle = color;
      context.lineWidth = thick;
      context.stroke(arm);

      // Tabby stripes, measured back from the paw so they travel with it.
      context.fillStyle = stripe;
      const around = long * 1.08;
      for (let n = 0; n < 48; n++) {
        const t = 1 - (size * (0.8 + n * 0.42)) / around;
        if (t < 0) break;
        const u = 1 - t;
        const atX = u * u * base.x + 2 * u * t * bendX + t * t * x.at;
        const atY = u * u * base.y + 2 * u * t * bendY + t * t * y.at;
        const wayX = u * (bendX - base.x) + t * (x.at - bendX);
        const wayY = u * (bendY - base.y) + t * (y.at - bendY);
        context.save();
        context.translate(atX, atY);
        context.rotate(Math.atan2(wayX, -wayY));
        const edge = (n % 2 ? 1 : -1) * thick * 0.5;
        context.beginPath();
        context.moveTo(edge, -size * 0.085);
        context.quadraticCurveTo(
          edge * 0.3,
          -size * 0.06,
          -edge * 0.25,
          size * 0.03
        );
        context.quadraticCurveTo(edge * 0.3, size * 0.07, edge, size * 0.085);
        context.fill();
        context.restore();
      }

      context.save();
      context.translate(x.at, y.at);
      context.rotate(angle);
      context.scale(size, size);
      context.lineJoin = context.lineCap = "round";
      const spread = swat > 0 || pointer.down ? 1 : 0;
      if (spread) {
        context.fillStyle = "#ffffff";
        context.strokeStyle = ink;
        context.lineWidth = 0.035;
        for (const at of [-0.33, -0.11, 0.11, 0.33]) {
          const top = -0.34 + at * at * 0.9;
          context.beginPath();
          context.moveTo(at - 0.045, top);
          context.quadraticCurveTo(
            at - 0.01,
            top - 0.12,
            at + 0.03,
            top - 0.19
          );
          context.quadraticCurveTo(at + 0.06, top - 0.09, at + 0.045, top);
          context.fill();
          context.stroke();
        }
      }
      // Toes and the back of the paw as one shape, outlined together.
      const mitt = new Path2D();
      mitt.ellipse(0, 0.05, 0.47, 0.36, 0, 0, Math.PI * 2);
      for (const at of [-0.33, -0.11, 0.11, 0.33]) {
        const top = -0.2 + at * at * 0.9;
        mitt.moveTo(at + 0.15, top);
        mitt.ellipse(at, top, 0.15, 0.17, 0, 0, Math.PI * 2);
      }
      context.strokeStyle = ink;
      context.lineWidth = (line / size) * 2;
      context.stroke(mitt);
      context.fillStyle = "#ffffff";
      context.fill(mitt);
      context.lineWidth = line / size;
      context.beginPath();
      for (const at of [-0.22, 0, 0.22]) {
        context.moveTo(at, -0.26 + at * at);
        context.lineTo(at * 0.92, -0.05 + at * at);
      }
      context.stroke();
      context.restore();

      const resting =
        Math.hypot(x.speed, y.speed) < 2 &&
        Math.hypot(goalX - x.at, goalY - y.at) < 0.5 &&
        Math.hypot(homeX - base.x, homeY - base.y) < 0.5;
      if (!resting) return;
      if (!pointer.inside) placed = false;
      return pointer.inside && still < 0.6 ? undefined : false;
    },
  });
}
