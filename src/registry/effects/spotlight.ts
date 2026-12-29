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
  /** Moths that cannot help themselves. */
  moths?: number;
}

/** Half width of the lamp, in pixels. */
const LAMP = 16;

/** The lights go out, apart from one lamp in the rafters that follows you. */
export function spotlight({
  target,
  color = "#18181b",
  darkness = 0.9,
  size = 300,
  soft = 0,
  moths = 3,
}: SpotlightOptions = {}) {
  const x = spring();
  const y = spring();
  // A second, looser light. Where only it falls, it is half dark.
  const lateX = spring();
  const lateY = spring();
  const radius = spring();
  let lit = true;
  let still = 0;
  const flies = Array.from({ length: moths }, (_, i) => ({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    /** Its own way round the light. */
    round: i * 2.4,
    wing: i * 1.7,
    /** 1 in the air, 0 sitting. */
    up: 1,
    big: 11 + ((i * 5) % 7),
    turn: 0,
  }));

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
        flies.forEach((fly, i) => {
          fly.x = pointer.x + (i % 2 ? 1 : -1) * size;
          fly.y = pointer.y - size * 0.7;
          fly.vx = fly.vy = 0;
        });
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

      // The lamp hangs over the middle, so the pool of light is a slanted oval
      // that draws out the further it is thrown.
      const lampX = width / 2;
      const lampY = -40;
      const throwX = x.at - lampX;
      const throwY = Math.max(y.at - lampY, 40);
      const slant = Math.atan2(throwY, throwX);
      const oval = 1.06 + Math.min(Math.abs(throwX) / (throwY + 200), 1) * 0.34;

      context.globalAlpha = darkness;
      context.fillStyle = color;
      context.fillRect(0, 0, width, height);
      context.globalAlpha = 1;
      context.globalCompositeOperation = "destination-out";
      // The beam, on its way down.
      const acrossX = -Math.sin(slant);
      const acrossY = Math.cos(slant);
      context.fillStyle = "rgb(0 0 0 / 0.2)";
      context.beginPath();
      context.moveTo(lampX + acrossX * LAMP, lampY + acrossY * LAMP);
      context.lineTo(x.at + acrossX * r, y.at + acrossY * r);
      context.lineTo(x.at - acrossX * r, y.at - acrossY * r);
      context.lineTo(lampX - acrossX * LAMP, lampY - acrossY * LAMP);
      context.fill();
      const light = (
        atX: number,
        atY: number,
        size: number,
        strength: number
      ) => {
        const edge = Math.min(soft, size * 2) / 2;
        context.save();
        context.translate(atX, atY);
        context.rotate(slant);
        context.scale(oval, 1);
        const paint = edge
          ? context.createRadialGradient(
              0,
              0,
              Math.max(size - edge, 0),
              0,
              0,
              size + edge
            )
          : null;
        paint?.addColorStop(0, `rgb(0 0 0 / ${strength})`);
        paint?.addColorStop(1, "rgb(0 0 0 / 0)");
        context.fillStyle = paint ?? `rgb(0 0 0 / ${strength})`;
        context.beginPath();
        context.arc(0, 0, size + edge, 0, Math.PI * 2);
        context.fill();
        context.restore();
      };
      light(lateX.at, lateY.at, r * 1.2, 0.4);
      light(x.at, y.at, r, 1);
      context.globalCompositeOperation = "source-over";

      still = pointer.dx || pointer.dy ? 0 : still + dt;
      const settled = still > 2.2 && pointer.inside;
      let fluttering = false;
      context.save();
      context.beginPath();
      context.ellipse(x.at, y.at, r * oval, r, slant, 0, Math.PI * 2);
      context.clip();
      context.fillStyle = color;
      flies.forEach((fly, i) => {
        // Round and round the light, then down to rest once it holds still.
        fly.round += (2.6 + i * 0.7) * dt * (i % 2 ? -1 : 1) * fly.up;
        const wide =
          goal === all ? all : r * (0.42 + 0.3 * Math.sin(fly.round * 1.7));
        const aimX = goalX + Math.cos(fly.round) * wide;
        const aimY = goalY + Math.sin(fly.round * 1.3) * wide * 0.8;
        fly.up += ((settled ? 0 : 1) - fly.up) * (1 - Math.exp(-3 * dt));
        if (fly.up < 0.02) fly.up = 0;
        const pull = 26 * fly.up;
        fly.vx += ((aimX - fly.x) * pull - fly.vx * 5) * dt;
        fly.vy += ((aimY - fly.y) * pull - fly.vy * 5) * dt;
        // They do not fly straight.
        fly.vx += (Math.random() - 0.5) * 5200 * dt * fly.up;
        fly.vy += (Math.random() - 0.5) * 5200 * dt * fly.up;
        fly.x += fly.vx * dt;
        fly.y += fly.vy * dt;
        fly.wing += (9 + 26 * fly.up) * dt * (fly.up ? 1 : 0);
        if (fly.up) {
          fluttering = true;
          const heading = Math.atan2(fly.vy, fly.vx) + Math.PI / 2;
          const swing = Math.atan2(
            Math.sin(heading - fly.turn),
            Math.cos(heading - fly.turn)
          );
          fly.turn += swing * (1 - Math.exp(-7 * dt)) * fly.up;
        }
        const open = 1 - fly.up * (0.5 + 0.5 * Math.sin(fly.wing)) * 0.75;
        context.save();
        context.translate(fly.x, fly.y);
        context.rotate(fly.turn);
        // Gone by the time the lights are up.
        const seen = Math.min((all - r) / (all * 0.5), 1) * fly.big;
        context.scale(seen, seen);
        context.beginPath();
        for (const side of [-open, open]) {
          context.moveTo(0, -0.4);
          context.quadraticCurveTo(side * 0.8, -1.2, side * 1.6, -0.85);
          context.quadraticCurveTo(side * 1.5, -0.1, side * 0.75, 0.05);
          context.quadraticCurveTo(side * 1.3, 0.6, side * 0.7, 1.05);
          context.quadraticCurveTo(side * 0.2, 0.9, 0, 0.2);
        }
        context.ellipse(0, 0, 0.17, 0.72, 0, 0, Math.PI * 2);
        context.fill();
        context.restore();
      });
      context.restore();

      const moving =
        fluttering ||
        Math.abs(lateX.at - goalX) + Math.abs(lateY.at - goalY) > 0.1 ||
        Math.abs(r - goal) > 0.1 ||
        Math.abs(radius.speed) + Math.abs(lateX.speed) > 1;
      return moving ? undefined : false;
    },
  });
}
