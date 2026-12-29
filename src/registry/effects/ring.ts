import { boxOf, context2d, createStage, ease, spring } from "./stage";

export interface RingOptions {
  target?: HTMLElement;
  /** The rope. */
  color?: string;
  ink?: string;
  /** Width of the loop, in pixels. */
  size?: number;
  /** Thickness of the rope, in pixels. */
  weight?: number;
  /** How far it can be thrown, in pixels. */
  reach?: number;
  /**
   * Cacti to practise on. Left out, they only appear when `target` has
   * nothing to click.
   */
  cacti?: number;
}

const LINKS = "a, button, [role=button]";
const POINTS = 56;
/** Anything larger is a panel, and stays free. */
const WIDEST = 460;
const TALLEST = 200;

/** A lasso twirling over the pointer. It catches links, and cacti. */
export function ring({
  target,
  color = "#ffb81f",
  ink = "#18181b",
  size: wanted = 104,
  weight = 6,
  reach: far = 170,
  cacti,
}: RingOptions = {}) {
  type Cactus = {
    x: number;
    y: number;
    tall: number;
    flip: number;
    lean: ReturnType<typeof spring>;
  };
  let herd: Cactus[] = [];
  let size = wanted;
  let reach = far;
  const x = spring();
  const y = spring();
  const wide = spring();
  const high = spring();
  /** 0 round, 1 square: links are boxes. */
  const square = spring();
  const taut = spring();
  let spin = 0;
  let still = 0;
  let caught: Cactus | null = null;
  let rest = 0;
  let here = false;
  let tug = 0;
  let speed = 0;

  const plant = (context: CanvasRenderingContext2D, one: Cactus) => {
    const s = one.tall;
    context.save();
    context.translate(one.x, one.y);
    context.fillStyle = "rgba(24,16,48,.2)";
    context.beginPath();
    context.ellipse(s * 0.1, 0, s * 0.36, s * 0.07, 0, 0, 7);
    context.fill();
    context.scale(one.flip * s, s);
    const bend = one.lean.at * one.flip;
    // Everything above the ground goes over a bit further than what is below.
    const at = (px: number, py: number): [number, number] => [
      px - bend * py * (0.4 - py * 0.6),
      py + Math.abs(bend * py) * 0.12,
    ];
    const body = new Path2D();
    body.moveTo(...at(0, -0.02));
    body.quadraticCurveTo(...at(0, -0.45), ...at(0, -0.88));
    const arms = new Path2D();
    arms.moveTo(...at(0, -0.34));
    arms.quadraticCurveTo(...at(-0.3, -0.34), ...at(-0.3, -0.62));
    arms.moveTo(...at(0, -0.46));
    arms.quadraticCurveTo(...at(0.27, -0.46), ...at(0.27, -0.76));
    for (const [shade, more] of [
      [ink, 0.055],
      ["#1f7a4a", 0],
    ] as const) {
      context.strokeStyle = shade;
      context.lineWidth = 0.15 + more;
      context.stroke(arms);
      context.lineWidth = 0.24 + more;
      context.stroke(body);
    }
    context.strokeStyle = "#8be3b4";
    context.lineWidth = 0.028;
    const spines = new Path2D();
    for (const [px, py] of [
      [-0.05, -0.8],
      [0.05, -0.66],
      [-0.05, -0.26],
      [0.05, -0.14],
      [-0.3, -0.58],
      [0.27, -0.7],
    ]) {
      spines.moveTo(...at(px - 0.018, py - 0.03));
      spines.lineTo(...at(px + 0.018, py + 0.03));
    }
    context.stroke(spines);
    const [topX, topY] = at(0, -1);
    context.fillStyle = "#ff5436";
    context.strokeStyle = ink;
    context.lineWidth = 0.03;
    context.beginPath();
    context.arc(topX, topY, 0.075, 0, 7);
    context.fill();
    context.stroke();
    context.restore();
  };

  return createStage({
    target,
    front: true,
    resize({ width, height }) {
      const room = Math.sqrt(width * height) / 520;
      const scale = Math.min(Math.max(room, 0.85), 1.5);
      size = wanted * scale;
      reach = far * scale;
      const bare = target && !target.querySelector(LINKS);
      const many = cacti ?? (bare ? Math.min(Math.round(width / 150), 7) : 0);
      caught = null;
      herd = Array.from({ length: many }, (_, i) => ({
        x: ((i + 0.5 + Math.sin(i * 5.1) * 0.16) / many) * width,
        y: height * (0.66 + ((i * 0.618) % 1) * 0.3),
        tall: size * (0.95 + ((i * 0.382) % 1) * 0.5),
        flip: i % 2 ? -1 : 1,
        lean: spring(),
      })).sort((a, b) => a.y - b.y);
    },
    press() {
      still = 0;
      // Holding something: heave. Otherwise snap the loop shut and open again.
      if (caught) tug = 0.22;
      else wide.speed -= size * 14;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      const handX = pointer.x;
      const handY = pointer.y;
      if (pointer.inside && !here && wide.at < 2) {
        x.at = handX;
        y.at = handY;
        x.speed = y.speed = 0;
      }
      here = pointer.inside;
      const moved = Math.hypot(pointer.dx, pointer.dy);
      still = moved ? 0 : still + dt;
      speed += (moved / dt - speed) * ease(8, dt);
      rest -= dt;
      tug -= dt;

      let box =
        here && pointer.over?.isConnected ? boxOf(stage, pointer.over) : null;
      if (box && (box.width > WIDEST || box.height > TALLEST)) box = null;
      if (caught) {
        const away = Math.hypot(caught.x - handX, caught.y - handY);
        if (!here || box || away > reach * 1.45) {
          // It slips over the top, and the cactus twangs.
          caught.lean.speed *= 1.5;
          caught = null;
          rest = 0.45;
        }
      } else if (here && !box && rest < 0) {
        let best = reach;
        for (const one of herd) {
          const away = Math.hypot(one.x - handX, one.y - one.tall / 2 - handY);
          if (away < best) {
            best = away;
            caught = one;
          }
        }
      }

      const lively = Math.max(1 - Math.max(still - 1, 0) / 1.4, 0);
      spin += dt * (7.5 + Math.min(speed / 260, 5)) * lively;
      let goX = handX + Math.sin(spin) * size * 0.07;
      let goY = handY - size * 0.62;
      let goWide = here ? size : 0;
      let goHigh = here ? size * (0.34 + 0.08 * Math.sin(spin * 0.5)) : 0;
      if (box) {
        goX = box.x + box.width / 2;
        goY = box.y + box.height / 2;
        const pad = (pointer.down ? 2 : 10) + weight;
        goWide = box.width + pad * 2;
        goHigh = box.height + pad * 2;
      } else if (caught) {
        const close = Math.hypot(x.at - caught.x, y.at - caught.y) < size;
        goX = caught.x - caught.lean.at * -caught.tall * 0.3;
        goY = caught.y - caught.tall * 0.24;
        // Wide on the way over, tight once it is round.
        goWide = close ? caught.tall * 0.42 : size * 1.1;
        goHigh = goWide * (close ? 0.32 : 0.45);
      }
      const pull = box ? 22 : caught ? 17 : 21;
      x.to(goX, pull, 0.25, dt);
      y.to(goY, pull, 0.25, dt);
      wide.to(goWide, caught ? 19 : 16, 0.3, dt);
      high.to(goHigh, caught ? 19 : 16, 0.3, dt);
      square.to(box ? 1 : 0, 20, 0, dt);
      const hold = caught && Math.abs(wide.at - goWide) < size * 0.3;
      taut.to(hold || box ? 1 : 0, 15, 0.2, dt);

      let restless = lively > 0 && here ? 1 : 0;
      for (const one of herd) {
        const away = (handX - one.x) / reach;
        const goal =
          one === caught && hold
            ? Math.min(Math.max(away * (tug > 0 ? 1.1 : 0.55), -0.8), 0.8)
            : 0;
        one.lean.to(goal, 13, 0.75, dt);
        restless = Math.max(
          restless,
          (Math.abs(one.lean.at - goal) + Math.abs(one.lean.speed) / 9) * 40
        );
      }

      context.lineCap = context.lineJoin = "round";
      const w = Math.max(wide.at, 0) / 2;
      const h = Math.max(high.at, 0) / 2;
      const flat = 1 - square.at;
      const tilt = Math.sin(spin) * 0.24 * flat * (caught ? 0.2 : 1);
      const cos = Math.cos(tilt);
      const sin = Math.sin(tilt);
      // One rope, all the way round. Superellipse, so it can turn into a box.
      const power = 1 - 0.72 * Math.min(Math.max(square.at, 0), 1);
      const loop: number[] = [];
      for (let i = 0; i <= POINTS; i++) {
        const angle = (i / POINTS) * Math.PI * 2;
        const c = Math.cos(angle);
        const s = Math.sin(angle);
        const wave =
          Math.sin(angle * 3 - spin * 1.7) * h * 0.13 * flat * lively;
        const px = Math.sign(c) * Math.abs(c) ** power * w;
        const py = Math.sign(s) * Math.abs(s) ** power * h + wave;
        loop.push(x.at + px * cos - py * sin, y.at + px * sin + py * cos);
      }
      // The knot rides round with the spin, and turns to face you when tight.
      const face = Math.atan2(handY - y.at, handX - x.at);
      const free = spin % (Math.PI * 2);
      const knotAt =
        (Math.round(((taut.at > 0.5 ? face : free) / (Math.PI * 2)) * POINTS) +
          POINTS) %
        POINTS;
      const knotX = loop[knotAt * 2];
      const knotY = loop[knotAt * 2 + 1];
      const line: number[] = [];
      if (w > 2 && !box) {
        const gap = Math.hypot(knotX - handX, knotY - handY);
        const sag = Math.max(reach * 0.5 - gap * 0.45, 0) * (1 - taut.at) * 0.5;
        const midX = (handX + knotX) / 2 - pointer.dx * 1.5;
        const midY = (handY + knotY) / 2 + sag;
        for (let i = 0; i <= 18; i++) {
          const t = i / 18;
          const u = 1 - t;
          line.push(
            u * u * handX + 2 * u * t * midX + t * t * knotX,
            u * u * handY + 2 * u * t * midY + t * t * knotY
          );
        }
      }
      const thick = weight * Math.min(size / 90, 1.5) * Math.min(w / 12, 1);
      const rope = (points: number[]) => {
        if (points.length < 4 || thick < 0.3) return;
        const path = new Path2D();
        const twist = new Path2D();
        path.moveTo(points[0], points[1]);
        let owed = 0;
        for (let i = 2; i < points.length; i += 2) {
          const dx = points[i] - points[i - 2];
          const dy = points[i + 1] - points[i - 1];
          const long = Math.hypot(dx, dy) || 1;
          path.lineTo(points[i], points[i + 1]);
          // Slanting strokes, evenly spaced, are what make it rope.
          for (; owed < long; owed += thick * 1.25) {
            const t = owed / long;
            const cx = points[i - 2] + dx * t;
            const cy = points[i - 1] + dy * t;
            const ax = ((dx - dy) / long) * thick * 0.36;
            const ay = ((dy + dx) / long) * thick * 0.36;
            twist.moveTo(cx - ax, cy - ay);
            twist.lineTo(cx + ax, cy + ay);
          }
          owed -= long;
        }
        context.strokeStyle = ink;
        context.lineWidth = thick + Math.max(thick * 0.65, 3);
        context.stroke(path);
        context.strokeStyle = color;
        context.lineWidth = thick;
        context.stroke(path);
        context.strokeStyle = ink;
        context.lineWidth = Math.max(thick * 0.2, 1);
        context.stroke(twist);
      };
      // The far side of the loop goes behind whatever is in it.
      const back = loop.slice(POINTS);
      const front = loop.slice(0, POINTS + 2);
      for (const one of herd) if (one !== caught) plant(context, one);
      if (caught) {
        rope(back);
        plant(context, caught);
      }
      if (!caught) rope(back);
      rope(line);
      rope(front);
      if (thick > 1) {
        context.beginPath();
        context.arc(knotX, knotY, thick * 0.95, 0, 7);
        context.fillStyle = color;
        context.strokeStyle = ink;
        context.lineWidth = Math.max(thick * 0.33, 1.5);
        context.fill();
        context.stroke();
      }

      restless = Math.max(
        restless,
        Math.abs(x.at - goX) + Math.abs(y.at - goY),
        Math.abs(wide.at - goWide) + Math.abs(high.at - goHigh),
        (Math.abs(x.speed) + Math.abs(y.speed) + Math.abs(wide.speed)) / 10,
        tug > 0 || (here && rest > 0) ? 1 : 0
      );
      return restless > 0.2 ? undefined : false;
    },
  });
}
