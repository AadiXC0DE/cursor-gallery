import { context2d, createStage } from "./stage";

export interface SparksOptions {
  target?: HTMLElement;
  /** Hottest first. Each spark cools through them. */
  colors?: string[];
  /** Sparks per 100 pixels of movement. */
  amount?: number;
  /** Fall, in pixels per second squared. */
  gravity?: number;
  /** Thickness of a spark, in pixels. */
  size?: number;
}

interface Spark {
  x: number;
  y: number;
  vx: number;
  vy: number;
  age: number;
  life: number;
  size: number;
  /** A fork thrown off by another spark, so it never forks itself. */
  fork: boolean;
}

const MOST = 700;

/** Grinder sparks that fly back from the pointer, fork, and bounce. */
export function sparks({
  target,
  colors = ["#fff6d8", "#ffb81f", "#ff5436", "#8f2a17"],
  amount = 42,
  gravity = 1500,
  size = 4.5,
}: SparksOptions = {}) {
  const live: Spark[] = [];
  let owed = 0;

  const add = (
    x: number,
    y: number,
    angle: number,
    speed: number,
    life: number,
    fork = false,
    spent = 0
  ) => {
    if (live.length >= MOST) return;
    live.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      age: life * spent,
      life,
      size: size * (fork ? 0.6 : 0.55 + Math.random() * 0.6),
      fork,
    });
  };

  return createStage({
    target,
    press({ pointer }) {
      for (let i = 0; i < 90; i++)
        add(
          pointer.x,
          pointer.y,
          Math.random() * Math.PI * 2,
          160 + Math.random() ** 1.6 * 1100,
          0.5 + Math.random() * 0.9
        );
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);

      const moved = Math.hypot(pointer.dx, pointer.dy);
      if (pointer.inside && (moved > 0.5 || pointer.down)) {
        // Lean on the wheel and it roars. A slow scrape only gives embers.
        const bite = Math.min(moved / dt / 750, 1.5);
        owed +=
          (moved / 100) * amount * (0.6 + bite) +
          (pointer.down ? dt * amount * 5 : 0);
        const dull = pointer.down ? 0 : Math.max(0.3 - bite * 0.5, 0);
        // The wheel throws them back the way it came, and a little up.
        const back =
          moved > 0.5
            ? Math.atan2(-pointer.dy - moved * 0.35, -pointer.dx)
            : -2;
        const rush = 300 + Math.min(moved / dt, 1600) * 0.45;
        for (; owed >= 1; owed--) {
          const along = Math.random();
          const wide = (Math.random() + Math.random() - 1) * 0.75;
          add(
            pointer.x - pointer.dx * along,
            pointer.y - pointer.dy * along,
            back + wide,
            rush * (0.35 + Math.random() ** 2 * 1.5),
            0.35 + Math.random() * 0.95,
            false,
            dull * Math.random()
          );
        }
      }

      const paths = colors.map(() => new Path2D());
      const drag = Math.exp(-0.9 * dt);
      for (let i = live.length - 1; i >= 0; i--) {
        const spark = live[i];
        spark.age += dt;
        if (spark.age > spark.life) {
          live[i] = live[live.length - 1];
          live.pop();
          if (!spark.fork && Math.random() < 0.3 && spark.y < height - 8)
            for (let n = 0; n < 4; n++)
              add(
                spark.x,
                spark.y,
                Math.random() * Math.PI * 2,
                120 + Math.random() * 180,
                0.12 + Math.random() * 0.16,
                true
              );
          continue;
        }
        spark.vx *= drag;
        spark.vy = spark.vy * drag + gravity * dt;
        spark.x += spark.vx * dt;
        spark.y += spark.vy * dt;
        if (spark.y > height && spark.vy > 0) {
          spark.y = height;
          spark.vy *= -0.32 - Math.random() * 0.25;
          spark.vx *= 0.7;
        }

        const heat = spark.age / spark.life;
        const path =
          paths[Math.min(Math.floor(heat * colors.length), colors.length - 1)];
        const speed = Math.hypot(spark.vx, spark.vy) || 1;
        const ux = spark.vx / speed;
        const uy = spark.vy / speed;
        const long = Math.min(6 + speed * 0.05, 64);
        const half = (spark.size / 2) * (1 - heat * 0.5);
        // A blunt head with a tail that comes to a point.
        path.moveTo(spark.x - uy * half, spark.y + ux * half);
        path.lineTo(spark.x + ux * half * 1.6, spark.y + uy * half * 1.6);
        path.lineTo(spark.x + uy * half, spark.y - ux * half);
        path.lineTo(spark.x - ux * long, spark.y - uy * long);
        path.closePath();
      }
      for (let i = paths.length - 1; i >= 0; i--) {
        context.fillStyle = colors[i];
        context.fill(paths[i]);
      }
      return live.length || pointer.down ? undefined : false;
    },
  });
}
