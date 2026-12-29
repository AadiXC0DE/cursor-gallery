import { context2d, createStage, spring } from "./stage";

export interface BoatOptions {
  target?: HTMLElement;
  /** The boat. */
  paper?: string;
  /** Rows of water, back to front. */
  water?: string[];
  /** Crests and spray. */
  foam?: string;
  ink?: string;
  /** Width of the boat, in pixels. */
  size?: number;
  /** How rough it gets, 0 to 1. */
  swell?: number;
}

/** Pixels between two points of the surface. */
const STEP = 9;
const G = 1900;

/** A paper boat on drawn waves. The tide comes up to meet the pointer. */
export function boat({
  target,
  paper = "#ffffff",
  water = ["#9bd6ff", "#5b8dff", "#16248f"],
  foam = "#ffffff",
  ink = "#18181b",
  size: wanted = 104,
  swell = 0.5,
}: BoatOptions = {}) {
  type Drop = { x: number; y: number; vx: number; vy: number; big: number };
  type Fish = { x: number; y: number; vx: number; vy: number };
  /** Height of the water above its level, and how fast it is moving. */
  let rise = new Float32Array(0);
  let push = new Float32Array(0);
  let drops: Drop[] = [];
  let fish: Fish[] = [];
  let size = wanted;
  const level = spring();
  const x = spring();
  const tilt = spring();
  let y = 0;
  let vy = 0;
  let afloat = false;
  let time = 0;
  /** Fades to nothing, so a still page is a still sea. */
  let stir = 0;
  let filled = false;

  const at = (where: number) => {
    const n = Math.min(Math.max(where / STEP + 1, 0), rise.length - 2);
    const i = Math.floor(n);
    return rise[i] + (rise[i + 1] - rise[i]) * (n - i);
  };
  const shove = (where: number, wide: number, force: number) => {
    const from = Math.max(Math.floor((where - wide) / STEP), 1);
    const to = Math.min(Math.ceil((where + wide) / STEP), rise.length - 2);
    for (let i = from; i <= to; i++) {
      const u = (i * STEP - where) / wide;
      push[i] += force * Math.max(1 - u * u, 0);
    }
  };
  const spray = (where: number, high: number, many: number, force: number) => {
    for (let i = 0; i < many && drops.length < 90; i++) {
      const side = Math.random() * 2 - 1;
      drops.push({
        x: where + side * size * 0.45,
        y: high,
        vx: side * force * 0.6,
        vy: -force * (0.4 + Math.random() * 0.8),
        big: size * (0.03 + Math.random() * 0.055),
      });
    }
  };

  return createStage({
    target,
    resize({ width, height }) {
      const room = Math.sqrt(width * height) / 620;
      size = wanted * Math.min(Math.max(room, 0.85), 1.6);
      rise = new Float32Array(Math.ceil(width / STEP) + 4);
      push = new Float32Array(rise.length);
      if (!filled) level.at = height + size;
    },
    press({ pointer }) {
      // A slap on the water. Whoever lives there comes up to see.
      shove(pointer.x, size * 0.9, size * 9);
      stir = 1;
      vy = Math.min(vy, -size * 7);
      const way = pointer.x > x.at ? -1 : 1;
      fish.push({
        x: x.at - way * size * 1.25,
        y: level.at + size * 0.3,
        vx: way * size * 2.6,
        vy: -Math.sqrt(2 * G * size * 1.75),
      });
      spray(pointer.x, level.at, 14, size * 6);
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      const moved = Math.hypot(pointer.dx, pointer.dy);
      stir = Math.min(Math.max(stir - dt * 0.4, 0) + moved * 0.004, 1);
      time += dt * stir * 1.25;
      if (pointer.inside && !filled) {
        filled = true;
        x.at = pointer.x;
        x.speed = 0;
        level.at = height + size * 0.4;
        level.speed = -height * 3;
        y = level.at;
        vy = 0;
        stir = 1;
      }
      if (!filled) return false;

      // The boat's middle is on the pointer, so the sea sits just below it.
      const tide = pointer.inside
        ? Math.min(pointer.y + size * 0.16, height - size * 0.3)
        : height + size * 1.7;
      level.to(tide, pointer.inside ? 9 : 5, 0.12, dt);
      x.to(pointer.inside ? pointer.x : x.at, 11, 0.1, dt);

      // The bow drags a wave up in front of it and leaves a dip behind.
      const fast = Math.min(Math.max(x.speed, -2200), 2200);
      if (afloat) {
        const way = Math.sign(fast);
        const force = Math.abs(fast) * dt;
        shove(x.at + way * size * 0.45, size * 0.34, force * 5.5);
        shove(x.at - way * size * 0.3, size * 0.4, force * -4.2);
        if (Math.abs(fast) > 500 && Math.random() < dt * 40)
          spray(x.at + way * size * 0.5, y, 2, Math.abs(fast) * 0.35);
      }
      const steps = 3;
      const h = dt / steps;
      const pull = (430 / STEP) ** 2;
      for (let n = 0; n < steps; n++) {
        const calm = Math.exp(-1.5 * h);
        for (let i = 1; i < rise.length - 1; i++)
          push[i] =
            (push[i] +
              ((rise[i - 1] + rise[i + 1] - 2 * rise[i]) * pull - rise[i] * 9) *
                h) *
            calm;
        for (let i = 1; i < rise.length - 1; i++) rise[i] += push[i] * h;
        // The sides let waves out instead of sending them back.
        rise[0] = rise[1] * 0.9;
        rise[rise.length - 1] = rise[rise.length - 2] * 0.9;
      }
      let rough = 0;
      for (let i = 0; i < rise.length; i++) {
        rise[i] = Math.min(Math.max(rise[i], -size * 0.7), size * 0.9);
        rough = Math.max(rough, Math.abs(rise[i]) + Math.abs(push[i]) * 0.05);
      }

      const tall = size * 0.15 * swell * Math.min(stir * 1.6, 1);
      /** The surface under the boat, as a page position. */
      const surface = (where: number) =>
        level.at -
        at(where) -
        Math.sin(where / (size * 0.62) + time * 2.6) * tall;

      // Afloat it follows the water. Drop the tide and it is in the air.
      const under = surface(x.at);
      vy += G * dt;
      y += vy * dt;
      if (y >= under) {
        if (!afloat && vy > size * 5) {
          shove(x.at, size * 0.6, -vy * 0.6);
          spray(x.at, under, 12, vy * 0.5);
        }
        y = under;
        vy = Math.max(Math.min(level.speed * 0.9, 0), -size * 14);
        afloat = true;
      } else if (under - y > size * 0.12) afloat = false;
      else if (level.speed < 40 && vy > 0) y = under;
      const lean = afloat
        ? Math.atan2(
            surface(x.at + size * 0.3) - surface(x.at - size * 0.3),
            size * 0.6
          )
        : Math.min(Math.max(vy / 2600, -0.4), 0.5) * Math.sign(fast || 1);
      tilt.to(lean - Math.min(Math.max(fast / 5200, -0.3), 0.3), 13, 0.55, dt);

      context.lineJoin = context.lineCap = "round";
      const line = Math.max(size * 0.034, 2);
      const row = (n: number, share: number, drop: number) => {
        const crest = new Path2D();
        const long = size * (0.46 + Math.min(n, 5) * 0.16);
        const drift = n * 1.9 + time * (n % 2 ? 0.9 : -0.7);
        for (let px = -STEP; px <= width + STEP; px += STEP / 1.5) {
          // Pointed tops and round troughs, the way a child draws the sea.
          const wave = Math.abs(Math.sin(px / long + drift)) * size * 0.13;
          const py = level.at + drop - at(px) * share + wave;
          if (px < 0) crest.moveTo(px, py);
          else crest.lineTo(px, py);
        }
        const body = new Path2D(crest);
        body.lineTo(width + STEP, height + 9);
        body.lineTo(-STEP, height + 9);
        context.fillStyle = water[Math.min(n, water.length - 1)];
        context.fill(body);
        context.strokeStyle = n ? foam : ink;
        context.lineWidth = n && n < 3 ? line * 1.25 : line;
        context.stroke(crest);
      };
      row(0, 0.55, -size * 0.3);

      fish = fish.filter((one) => {
        one.vy += G * dt;
        one.x += one.vx * dt;
        one.y += one.vy * dt;
        const down = one.vy > 0 && one.y > level.at + size * 0.35;
        if (down) {
          shove(one.x, size * 0.35, -size * 4);
          spray(one.x, level.at, 8, size * 4);
        }
        return !down;
      });
      for (const one of fish) {
        context.save();
        context.translate(one.x, one.y);
        context.rotate(Math.atan2(one.vy, one.vx));
        const s = size * 0.36;
        context.scale(s, one.vx < 0 ? -s : s);
        context.beginPath();
        context.moveTo(1, 0);
        context.quadraticCurveTo(0.3, -0.72, -0.55, -0.08);
        context.lineTo(-1.15, -0.5);
        context.lineTo(-1, 0);
        context.lineTo(-1.15, 0.5);
        context.lineTo(-0.55, 0.08);
        context.quadraticCurveTo(0.3, 0.62, 1, 0);
        context.closePath();
        context.lineWidth = (line * 1.8) / s;
        context.strokeStyle = ink;
        context.stroke();
        context.fillStyle = "#ff5436";
        context.fill();
        context.fillStyle = ink;
        context.beginPath();
        context.arc(0.52, -0.12, 0.09, 0, 7);
        context.fill();
        context.restore();
      }

      // One sheet of paper: two sides of the hull and the peak between them.
      context.save();
      context.translate(x.at, y + size * 0.05);
      context.rotate(tilt.at);
      context.scale(size, size);
      context.lineWidth = line / size;
      context.strokeStyle = ink;
      const side = (path: string, shade: boolean) => {
        const shape = new Path2D(path);
        context.fillStyle = paper;
        context.fill(shape);
        if (shade) {
          context.fillStyle = "rgba(24,16,72,.2)";
          context.fill(shape);
        }
        context.stroke(shape);
      };
      side("M-.26-.12 0-.72 0 0Z", false);
      side("M.26-.12 0-.72 0 0Z", true);
      side("M-.6-.26-.26-.12 0-.2 .26-.12 .6-.26 .34 .16H-.34Z", false);
      side("M.6-.26 .34 .16H0L.26-.12Z", true);
      context.restore();
      row(1, 1, size * 0.06);
      // Deeper water only shows its crests, further and further apart.
      for (let n = 2, deep = 0.42; level.at + deep * size < height; n++) {
        row(n, 0.8 ** (n - 1), size * deep);
        deep += 0.42 + n * 0.1;
      }

      const wet = new Path2D();
      drops = drops.filter((drop) => {
        drop.vy += G * dt;
        drop.x += drop.vx * dt;
        drop.y += drop.vy * dt;
        wet.moveTo(drop.x + drop.big, drop.y);
        wet.arc(drop.x, drop.y, drop.big, 0, 7);
        return drop.y < level.at + size * 0.2 || drop.vy < 0;
      });
      context.strokeStyle = ink;
      context.lineWidth = line * 1.4;
      context.stroke(wet);
      context.fillStyle = foam;
      context.fill(wet);

      if (!pointer.inside && level.at > height + size * 1.2) {
        filled = false;
        rise.fill(0);
        push.fill(0);
        drops = [];
        fish = [];
        context.clearRect(0, 0, width, height);
        return false;
      }
      const settled =
        pointer.inside &&
        stir <= 0 &&
        rough < 1.2 &&
        !drops.length &&
        !fish.length &&
        Math.abs(level.speed) + Math.abs(x.speed) < 2;
      return settled ? false : undefined;
    },
  });
}
