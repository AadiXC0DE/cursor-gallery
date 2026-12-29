import { context2d, createStage, ease } from "./stage";

export interface FlockOptions {
  target?: HTMLElement;
  color?: string;
  /** Every ninth arrow. */
  accent?: string;
  /** How many arrows. */
  count?: number;
  /** Length of one, in pixels. */
  size?: number;
  /** Cruising speed, in pixels a second. */
  speed?: number;
}

/** Seconds without a move before they land. */
const PATIENCE = 2.5;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

/** Small arrows that swarm after the pointer like starlings. */
export function flock({
  target,
  color = "#2a4bff",
  accent = "#ff5436",
  count = 44,
  size = 24,
  speed = 430,
}: FlockOptions = {}) {
  type Bird = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    angle: number;
    scale: number;
    /** Some are eager and some are not, which keeps the flock loose. */
    nerve: number;
  };
  let birds: Bird[] = [];
  let still = 0;

  return createStage({
    target,
    press({ pointer }) {
      // A clap scatters them.
      still = 0;
      for (const bird of birds) {
        const dx = bird.x - pointer.x;
        const dy = bird.y - pointer.y;
        const away = Math.hypot(dx, dy) || 1;
        const kick = (speed * 2.4) / (1 + away / 160);
        bird.vx += (dx / away) * kick;
        bird.vy += (dy / away) * kick;
      }
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      if (!birds.length) {
        if (!pointer.inside) return false;
        // They come in from the nearest side.
        const side = pointer.x < width / 2 ? -1 : 1;
        birds = Array.from({ length: count }, (_, i) => ({
          x: (side < 0 ? 0 : width) + side * (size + Math.random() * 180),
          y: pointer.y + (Math.random() - 0.5) * 320,
          vx: -side * speed,
          vy: (Math.random() - 0.5) * speed,
          angle: side < 0 ? 0 : Math.PI,
          scale: 0.72 + ((i * 7) % 10) * 0.055,
          nerve: Math.random(),
        }));
      }
      still = pointer.dx || pointer.dy ? 0 : still + dt;
      const landing = pointer.inside && still > PATIENCE;
      const personal = size * 1.35;
      const sight = size * 3.6;
      let restless = 0;
      let outside = true;

      for (let i = 0; i < birds.length; i++) {
        const bird = birds[i];
        const dx = pointer.x - bird.x;
        const dy = pointer.y - bird.y;
        const away = Math.hypot(dx, dy) || 1;
        if (landing) {
          // Each takes a place in a rosette, facing the middle.
          const reach = size * 0.92 * Math.sqrt(i + 2.5);
          const goalX = pointer.x + Math.cos(i * GOLDEN) * reach;
          const goalY = pointer.y + Math.sin(i * GOLDEN) * reach;
          const slow = ease(9, dt);
          bird.vx += ((goalX - bird.x) * 5 - bird.vx) * slow;
          bird.vy += ((goalY - bird.y) * 5 - bird.vy) * slow;
        } else {
          let crowdX = 0;
          let crowdY = 0;
          let alongX = 0;
          let alongY = 0;
          let middleX = 0;
          let middleY = 0;
          let seen = 0;
          for (const other of birds) {
            const ox = other.x - bird.x;
            const oy = other.y - bird.y;
            const near = ox * ox + oy * oy;
            if (other === bird || near > sight * sight) continue;
            seen++;
            alongX += other.vx;
            alongY += other.vy;
            middleX += ox;
            middleY += oy;
            if (near < personal * personal) {
              const gap = Math.sqrt(near) || 0.1;
              const push = (personal - gap) / personal / gap;
              crowdX -= ox * push;
              crowdY -= oy * push;
            }
          }
          let ax = crowdX * speed * 9;
          let ay = crowdY * speed * 9;
          if (seen) {
            ax += (alongX / seen - bird.vx) * 2.6 + (middleX / seen) * 5;
            ay += (alongY / seen - bird.vy) * 2.6 + (middleY / seen) * 5;
          }
          // Chase from far off. Up close, bank round instead of piling up.
          const chase = pointer.inside ? speed * (3 + bird.nerve * 1.6) : 0;
          const close = Math.max(1 - away / (size * 5), 0);
          const spin = i % 2 ? 1 : -1;
          ax += (dx / away) * chase * (1 - close * 1.7);
          ay += (dy / away) * chase * (1 - close * 1.7);
          ax -= (dy / away) * chase * close * spin * 0.8;
          ay += (dx / away) * chase * close * spin * 0.8;
          // Nothing to follow, so they leave by the nearest side.
          if (!pointer.inside) ax += (bird.x < width / 2 ? -1 : 1) * speed * 4;
          // The walls turn them, so the show stays on the page.
          if (pointer.inside && away < Math.max(width, height)) {
            const edge = size * 3;
            const wall = speed * 9;
            ax += Math.max(1 - bird.x / edge, 0) * wall;
            ax -= Math.max(1 - (width - bird.x) / edge, 0) * wall;
            ay += Math.max(1 - bird.y / edge, 0) * wall;
            ay -= Math.max(1 - (height - bird.y) / edge, 0) * wall;
          }
          bird.vx += ax * dt;
          bird.vy += ay * dt;
          // Hurry to catch up, but never hover.
          const pace = Math.hypot(bird.vx, bird.vy) || 1;
          const least = speed * 0.7;
          const most = speed * (1 + Math.min(away / 420, 1.4));
          const goal = Math.min(Math.max(pace, least), most);
          const trim = 1 + (goal / pace - 1) * ease(8, dt);
          bird.vx *= trim;
          bird.vy *= trim;
        }
        bird.x += bird.vx * dt;
        bird.y += bird.vy * dt;

        const pace = Math.hypot(bird.vx, bird.vy);
        const aim =
          landing && pace < 60
            ? Math.atan2(dy, dx)
            : Math.atan2(bird.vy, bird.vx);
        let turn = aim - bird.angle;
        turn -= Math.round(turn / (Math.PI * 2)) * Math.PI * 2;
        bird.angle += turn * ease(16, dt);
        restless = Math.max(restless, pace / 4, Math.abs(turn) * 20);
        outside &&= bird.x < -size || bird.x > width + size;
      }

      for (const odd of [false, true]) {
        context.fillStyle = odd ? accent : color;
        context.beginPath();
        birds.forEach((bird, i) => {
          if ((i % 9 === 4) !== odd) return;
          const long = size * bird.scale;
          const ux = Math.cos(bird.angle) * long;
          const uy = Math.sin(bird.angle) * long;
          // Tip, wing, notch, wing: the head of a pointer.
          context.moveTo(bird.x + ux * 0.6, bird.y + uy * 0.6);
          context.lineTo(
            bird.x - ux * 0.42 - uy * 0.4,
            bird.y - uy * 0.42 + ux * 0.4
          );
          context.lineTo(bird.x - ux * 0.18, bird.y - uy * 0.18);
          context.lineTo(
            bird.x - ux * 0.42 + uy * 0.4,
            bird.y - uy * 0.42 - ux * 0.4
          );
          context.closePath();
        });
        context.fill();
      }
      if (!pointer.inside && outside) {
        birds = [];
        return false;
      }
      return landing && restless < 0.4 ? false : undefined;
    },
  });
}
