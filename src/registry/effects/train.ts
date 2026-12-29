import { context2d, createStage, ease, spring } from "./stage";

export interface TrainOptions {
  target?: HTMLElement;
  /** The engine. */
  color?: string;
  /** The wagons, in order. */
  wagons?: string[];
  /** Rails, wheels and outlines. */
  ink?: string;
  /** Sleepers under the rails. */
  wood?: string;
  steam?: string;
  /** How many wagons it pulls. */
  count?: number;
  /** Length of a wagon, in pixels. */
  size?: number;
}

/** One slice of a toy: from, to, back, front, half its width, colour. */
type Slice = [number, number, number, number, number, string];
/** Shapes are cut from slices, stacked upward like a cake. */
const RISE = 0.034;

/** A toy train that lays its own track after the pointer, then takes it up. */
export function train({
  target,
  color = "#ff5436",
  wagons = ["#2a4bff", "#ffb81f", "#ffffff"],
  ink = "#18181b",
  wood = "#8a5a3c",
  steam = "#ffffff",
  count = 4,
  size: wanted = 40,
}: TrainOptions = {}) {
  type Point = { x: number; y: number; at: number };
  type Puff = { x: number; y: number; age: number; big: number; vx: number };
  /** The line, oldest first. `at` is how far along it each point is. */
  let line: Point[] = [];
  let puffs: Puff[] = [];
  let size = wanted;
  let gap = 0;
  let car = 0;
  /** Where the engine's nose is along the line. */
  let nose = 0;
  let speed = 0;
  /** How far the track has been laid. */
  let laid = 0;
  let penX = 0;
  let penY = 0;
  /** Which way the pen is heading. */
  let bearing = 0;
  let owed = 0;
  let leaving = false;
  let hopAt = -9;
  let clock = 0;
  const squash = spring(0);

  const engine: Slice[] = [
    [0, 5, -0.5, 0.5, 0.25, ink],
    [5, 7, -0.52, 0.56, 0.28, "#5b6472"],
    [7, 17, -0.12, 0.48, 0.19, color],
    [7, 21, -0.5, -0.12, 0.27, color],
    [17, 26, 0.26, 0.4, 0.075, ink],
    [26, 29, 0.23, 0.43, 0.11, ink],
    [17, 20, 0.02, 0.13, 0.07, "#ffb81f"],
    [21, 24, -0.56, -0.06, 0.32, "#ffffff"],
  ];
  const wagon = (paint: string, i: number): Slice[] => [
    [0, 5, -0.44, 0.44, 0.23, ink],
    [5, 14, -0.47, 0.47, 0.27, paint],
    ...((i % 3 === 0
      ? // Coal, a covered van, then logs.
        [
          [14, 17, -0.38, 0.38, 0.19, ink],
          [17, 20, -0.24, 0.1, 0.12, ink],
        ]
      : i % 3 === 1
        ? [
            [14, 19, -0.47, 0.47, 0.27, paint],
            [19, 22, -0.51, 0.51, 0.3, "#ffffff"],
          ]
        : [
            [14, 19, -0.42, 0.42, 0.2, wood],
            [19, 23, -0.36, 0.38, 0.1, wood],
          ]) as Slice[]),
  ];
  const stock = [
    engine,
    ...Array.from({ length: count }, (_, i) =>
      wagon(wagons[i % wagons.length], i)
    ),
  ];

  /** The place `at` along the line. The search only ever walks backwards. */
  const along = (at: number) => {
    let i = line.length - 1;
    while (i > 1 && line[i - 1].at > at) i--;
    const from = line[i - 1];
    const to = line[i];
    const t = (at - from.at) / (to.at - from.at || 1);
    return { x: from.x + (to.x - from.x) * t, y: from.y + (to.y - from.y) * t };
  };
  const extend = (x: number, y: number) => {
    const last = line[line.length - 1];
    const long = Math.hypot(x - last.x, y - last.y);
    if (long > 4) line.push({ x, y, at: last.at + long });
  };

  return createStage({
    target,
    resize({ width, height }) {
      const room = Math.sqrt(width * height) / 480;
      size = wanted * Math.min(Math.max(room, 1), 1.9);
      gap = size * 0.3;
      car = size * 1.1;
    },
    press() {
      hopAt = clock;
      owed += 7;
      squash.speed += 6;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      clock += dt;
      const full = stock.length * car;
      if (pointer.inside && (!line.length || leaving)) {
        if (!line.length) {
          // It comes in from the nearer side, on track that is already there.
          const left = pointer.x < width / 2;
          const from = left ? -full - size : width + full + size;
          penX = left ? 0 : width;
          penY = pointer.y;
          bearing = left ? 0 : Math.PI;
          line = [
            { x: from, y: pointer.y, at: 0 },
            { x: left ? -10 : width + 10, y: pointer.y, at: full + size - 10 },
          ];
          extend(penX, penY);
          nose = laid = full + size * 0.8;
          speed = size * 13;
        } else {
          const last = line[line.length - 1];
          penX = last.x;
          penY = last.y;
          const before = line[line.length - 2];
          bearing = Math.atan2(last.y - before.y, last.x - before.x);
        }
        leaving = false;
      }
      if (!line.length) return false;

      if (pointer.inside) {
        // The pen has a turning circle, so a sharp turn comes out as a loop.
        const steps = Math.ceil(dt / 0.006);
        for (let n = 0; n < steps; n++) {
          const dx = pointer.x - penX;
          const dy = pointer.y - penY;
          const away = Math.hypot(dx, dy);
          if (away < size * 0.5) break;
          const go = away * ease(9, dt / steps);
          // Tight enough to reach anything, wide enough to look like a railway.
          const curve = Math.min(Math.max(away * 0.42, size * 0.2), size * 1.1);
          const off = Math.atan2(dy, dx) - bearing;
          const turn = off - Math.PI * 2 * Math.round(off / (Math.PI * 2));
          bearing += Math.min(Math.max(turn, -go / curve), go / curve);
          penX += Math.cos(bearing) * go;
          penY += Math.sin(bearing) * go;
          extend(penX, penY);
        }
      } else if (!leaving) {
        // Carry straight on, off the page.
        leaving = true;
        const from = line[line.length - 1];
        const far = Math.max(width, height) + full * 2;
        extend(
          from.x + Math.cos(bearing) * far,
          from.y + Math.sin(bearing) * far
        );
      }

      const end = line[line.length - 1].at;
      const buffer = leaving ? 0 : size * 0.2;
      laid = Math.min(laid + (end - laid) * ease(14, dt) + 200 * dt, end);
      const room = Math.max(end - buffer - nose, 0);
      const goal = leaving ? size * 16 : Math.min(room * 3.2, size * 55);
      speed += (goal - speed) * ease(goal > speed ? 5 : 12, dt);
      nose = Math.min(nose + speed * dt, Math.max(end - buffer, nose));
      if (room < 0.4 && !leaving) speed = 0;
      const last = nose - full;
      while (line.length > 3 && line[1].at < last - size * 2) line.shift();

      // The track: sleepers drop in at the front and are lifted at the back.
      const first = Math.ceil(Math.max(last - size * 1.2, line[0].at) / gap);
      const sleepers = new Path2D();
      const rails = [new Path2D(), new Path2D()];
      const half = size * 0.17;
      let started = false;
      for (let i = first; i * gap < laid; i++) {
        const at = i * gap;
        const here = along(at);
        if (
          here.x < -size ||
          here.y < -size ||
          here.x > width + size ||
          here.y > height + size
        ) {
          started = false;
          continue;
        }
        const next = along(at + 3);
        const long = Math.hypot(next.x - here.x, next.y - here.y) || 1;
        const nx = -(next.y - here.y) / long;
        const ny = (next.x - here.x) / long;
        const fresh = Math.min((laid - at) / (size * 0.9), 1);
        const old = Math.min((at - last + size * 1.2) / size, 1);
        // Each one lands slightly too wide, then settles.
        const wide =
          size *
          0.31 *
          Math.max(old, 0) *
          (fresh + Math.sin(fresh * Math.PI) * 0.5);
        sleepers.moveTo(here.x - nx * wide, here.y - ny * wide);
        sleepers.lineTo(here.x + nx * wide, here.y + ny * wide);
        rails.forEach((rail, k) => {
          const off = k ? half : -half;
          if (started) rail.lineTo(here.x + nx * off, here.y + ny * off);
          else rail.moveTo(here.x + nx * off, here.y + ny * off);
        });
        started = true;
      }
      context.lineCap = "butt";
      context.lineJoin = "round";
      context.strokeStyle = wood;
      context.lineWidth = size * 0.12;
      context.stroke(sleepers);
      context.strokeStyle = ink;
      context.lineWidth = Math.max(size * 0.055, 1.5);
      for (const rail of rails) context.stroke(rail);

      // Far ones first, so near ones overlap them.
      squash.to(0, 24, 0.5, dt);
      let hopping = false;
      const cars = stock.map((slices, i) => {
        const front = along(Math.max(nose - i * car - size * 0.12, 0));
        const rear = along(Math.max(nose - i * car - size * 0.88, 0));
        const t = (clock - hopAt - i * 0.07) / 0.34;
        const hop = t > 0 && t < 1 ? Math.sin(t * Math.PI) * size * 0.5 : 0;
        hopping ||= clock - hopAt < 0.5 + stock.length * 0.07;
        const rattle =
          Math.sin(clock * 38 + i * 2) *
          Math.min(speed / 500, 1) *
          size *
          0.012;
        return {
          slices,
          x: (front.x + rear.x) / 2,
          y: (front.y + rear.y) / 2,
          angle: Math.atan2(front.y - rear.y, front.x - rear.x),
          lift: hop + rattle,
        };
      });
      const lead = cars[0];
      const rise = size * RISE;
      for (const { slices, x, y, angle, lift } of [...cars].sort(
        (a, b) => a.y - b.y
      )) {
        if (x < -size || x > width + size || y < -size || y > height + size * 2)
          continue;
        const cos = Math.cos(angle) * size;
        const sin = Math.sin(angle) * size;
        const slab = (
          [, , back, front, side]: Slice,
          level: number,
          path: Path2D
        ) => {
          const up = y - lift - level * rise;
          path.moveTo(
            x + back * cos + side * sin,
            up + back * sin - side * cos
          );
          path.lineTo(
            x + front * cos + side * sin,
            up + front * sin - side * cos
          );
          path.lineTo(
            x + front * cos - side * sin,
            up + front * sin + side * cos
          );
          path.lineTo(
            x + back * cos - side * sin,
            up + back * sin + side * cos
          );
          path.closePath();
        };
        const outline = new Path2D();
        for (const slice of slices) {
          for (let level = slice[0]; level < slice[1]; level += 2)
            slab(slice, level, outline);
          slab(slice, slice[1], outline);
        }
        context.strokeStyle = ink;
        context.lineWidth = Math.max(size * 0.085, 2.4);
        context.stroke(outline);
        for (const slice of slices) {
          const body = new Path2D();
          for (let level = slice[0]; level < slice[1]; level++)
            slab(slice, level, body);
          context.fillStyle = slice[5];
          context.fill(body);
          // The sides are the same paint in shadow, the top is not.
          context.fillStyle = "rgba(24,16,48,.26)";
          context.fill(body);
          const top = new Path2D();
          slab(slice, slice[1], top);
          context.fillStyle = slice[5];
          context.fill(top);
        }
      }

      owed += dt * Math.min(speed / size, 14) * 0.9;
      for (; owed > 1; owed--)
        puffs.push({
          x: lead.x + Math.cos(lead.angle) * size * 0.33,
          y: lead.y + Math.sin(lead.angle) * size * 0.33 - size,
          age: 0,
          big:
            size *
            (0.17 + Math.random() * 0.15) *
            (clock - hopAt < 0.2 ? 1.7 : 1),
          vx: (Math.random() - 0.5) * size * (clock - hopAt < 0.2 ? 3 : 0.8),
        });
      puffs = puffs.filter((puff) => (puff.age += dt / 1.1) < 1);
      const smoke = new Path2D();
      for (const puff of puffs) {
        puff.x += puff.vx * dt;
        puff.y -= size * 1.5 * (1 - puff.age * 0.6) * dt;
        // Swells fast, holds, then closes up.
        const r =
          puff.big *
          Math.min(puff.age * 7, 1) *
          (1 + puff.age) *
          Math.min((1 - puff.age) * 3, 1);
        smoke.moveTo(puff.x + r, puff.y);
        smoke.arc(puff.x, puff.y, r, 0, Math.PI * 2);
      }
      context.lineWidth = Math.max(size * 0.085, 2.4);
      context.stroke(smoke);
      context.fillStyle = steam;
      context.fill(smoke);

      if (leaving) {
        const out = (x: number, y: number) =>
          x < -size || y < -size || x > width + size || y > height + size;
        if (cars.every(({ x, y }) => out(x, y))) {
          line = [];
          puffs = [];
          return false;
        }
      }
      const parked =
        !leaving &&
        !speed &&
        laid > end - 0.5 &&
        Math.hypot(pointer.x - penX, pointer.y - penY) < size * 0.5;
      return parked && !puffs.length && !hopping ? false : undefined;
    },
  });
}
