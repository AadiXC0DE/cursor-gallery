import { context2d, createStage, spring } from "./stage";

export interface MagnetOptions {
  target?: HTMLElement;
  /** The painted part. */
  color?: string;
  ink?: string;
  /** Width of the magnet, in pixels. */
  size?: number;
  /** How far it is felt, in pixels. */
  reach?: number;
  /** Share of the way to the pointer that buttons lean, 0 to 1. */
  strength?: number;
  /** How much buttons swing on the way back, 0 to 1. */
  bounce?: number;
  /** Paper clips, nails and keys lying about. */
  bits?: number;
}

const PULLS = "a, button, [role=button]";
/** Anything larger is a card, and cards stay put. */
const WIDEST = 380;
const TALLEST = 180;
const STEP = 1 / 240;
const G = 1700;
const PAINT = ["#ffffff", "#f6e45a", "#8be3b4", "#ffffff"];

/** A horseshoe magnet. Buttons lean in, and small metal things hang off it. */
export function magnet({
  target,
  color = "#2a4bff",
  ink = "#18181b",
  size: wanted = 84,
  reach: near = 170,
  strength = 0.5,
  bounce = 0.6,
  bits = 40,
}: MagnetOptions = {}) {
  /** A stick with two ends. Whatever is holding it has hold of `a`. */
  type Bit = {
    ax: number;
    ay: number;
    bx: number;
    by: number;
    oldAx: number;
    oldAy: number;
    oldBx: number;
    oldBy: number;
    long: number;
    kind: number;
    paint: string;
    /** 0 or 1 for a pole, 2 and up for another bit, -1 for loose. */
    held: number;
    /** How many are above it in its chain. */
    deep: number;
    /** How many hang from it. */
    carries: number;
    /** Seconds before it can be picked up again. */
    numb: number;
    side: number;
  };
  type Item = {
    x: ReturnType<typeof spring>;
    y: ReturnType<typeof spring>;
    /** The inline style it had, to put back. */
    before: string;
  };
  const items = new Map<HTMLElement, Item>();
  let heap: Bit[] = [];
  let size = wanted;
  let reach = near;
  /** Small bits feel it from further off, or the floor would be out of range. */
  let feel = near;
  let look = 0;
  let owed = 0;
  let poles = [0, 0, 0, 0];
  let carried = [0, 0];
  let flip = 1;
  let lastX = 0;
  let lastY = 0;
  let hotX = 0;
  let hotY = 0;
  const show = spring();
  const lean = spring();
  const turn = spring(0);

  const letGo = (element: HTMLElement) => {
    const item = items.get(element);
    if (item) element.style.translate = item.before;
    items.delete(element);
  };
  const find = () => {
    const found = new Set<HTMLElement>();
    for (const element of (target ?? document).querySelectorAll<HTMLElement>(
      PULLS
    ))
      // Text links in a sentence cannot move.
      if (getComputedStyle(element).display !== "inline") found.add(element);
    for (const element of [...items.keys()])
      if (!found.has(element)) letGo(element);
    for (const element of found)
      if (!items.has(element))
        items.set(element, {
          x: spring(),
          y: spring(),
          before: element.style.translate,
        });
  };

  /** Lets go of one bit, and of everything hanging from it. */
  const drop = (n: number, kick = 0) => {
    const bit = heap[n];
    if (bit.held < 0) return;
    if (bit.held < 2) carried[bit.held]--;
    else heap[bit.held - 2].carries--;
    bit.held = -1;
    bit.deep = 0;
    bit.numb = 0.35 + Math.random() * 0.4;
    if (kick) {
      const way = Math.random() * Math.PI * 2;
      bit.oldAx = bit.ax - Math.cos(way) * kick * STEP;
      bit.oldAy = bit.ay - Math.sin(way) * kick * STEP;
      bit.oldBx = bit.bx - Math.cos(way) * kick * STEP * 0.6;
      bit.oldBy = bit.by - Math.sin(way) * kick * STEP * 0.6;
    }
    heap.forEach((other, i) => {
      if (other.held === n + 2) drop(i, kick);
    });
  };

  const step = (width: number, floor: number, here: boolean) => {
    const drag = Math.exp(-0.9 * STEP);
    const fall = G * STEP * STEP;
    let motion = 0;
    for (let n = 0; n < heap.length; n++) {
      const bit = heap[n];
      const hung = bit.held >= 0;
      const calm = hung ? Math.exp(-3.6 * STEP) : drag;
      let vax = (bit.ax - bit.oldAx) * calm;
      let vay = (bit.ay - bit.oldAy) * calm;
      let vbx = (bit.bx - bit.oldBx) * calm;
      let vby = (bit.by - bit.oldBy) * calm;
      bit.numb -= STEP;
      if (!hung && here) {
        // Iron feels the nearer pole, and more the closer it is.
        const mx = (bit.ax + bit.bx) / 2;
        const my = (bit.ay + bit.by) / 2;
        const p =
          Math.hypot(poles[0] - mx, poles[1] - my) <
          Math.hypot(poles[2] - mx, poles[3] - my)
            ? 0
            : 1;
        const dx = poles[p * 2] - mx;
        const dy = poles[p * 2 + 1] - my;
        const away = Math.hypot(dx, dy) || 1;
        if (away < feel && (bit.numb < 0 || flip < 0)) {
          const force = fall * (1.5 + 5 * (1 - away / feel)) * flip;
          const fx = (dx / away) * force;
          const fy = (dy / away) * force;
          // One end is keener than the other, so it swings round to point.
          const first =
            Math.hypot(poles[p * 2] - bit.ax, poles[p * 2 + 1] - bit.ay) <
            Math.hypot(poles[p * 2] - bit.bx, poles[p * 2 + 1] - bit.by);
          vax += fx * (first ? 1.35 : 0.65);
          vay += fy * (first ? 1.35 : 0.65);
          vbx += fx * (first ? 0.65 : 1.35);
          vby += fy * (first ? 0.65 : 1.35);
        }
        if (bit.numb < 0 && flip > 0) {
          // Touch a pole, or the loose end of something already stuck.
          const grab = size * 0.17;
          let to = -1;
          let deep = 0;
          let gx = 0;
          let gy = 0;
          const test = (x: number, y: number, held: number, level: number) => {
            if (to >= 0) return;
            const a = Math.hypot(bit.ax - x, bit.ay - y);
            const b = Math.hypot(bit.bx - x, bit.by - y);
            if (Math.min(a, b) > grab) return;
            if (b < a) {
              [bit.ax, bit.bx] = [bit.bx, bit.ax];
              [bit.ay, bit.by] = [bit.by, bit.ay];
              [vax, vbx] = [vbx, vax];
              [vay, vby] = [vby, vay];
            }
            to = held;
            deep = level;
            gx = x;
            gy = y;
          };
          for (const k of [p, 1 - p])
            if (carried[k] < 4) test(poles[k * 2], poles[k * 2 + 1], k, 0);
          if (away < reach)
            for (let i = 0; i < heap.length && to < 0; i++) {
              const other = heap[i];
              if (other.held >= 0 && other.deep < 5 && other.carries < 2)
                test(other.bx, other.by, i + 2, other.deep + 1);
            }
          if (to >= 0) {
            bit.held = to;
            bit.deep = deep;
            bit.ax = gx;
            bit.ay = gy;
            if (to < 2) bit.side = (carried[to]++ - 1.5) * size * 0.075;
            else heap[to - 2].carries++;
          }
        }
      }
      bit.oldAx = bit.ax;
      bit.oldAy = bit.ay;
      bit.oldBx = bit.bx;
      bit.oldBy = bit.by;
      bit.ax += vax;
      bit.ay += vay + fall;
      bit.bx += vbx;
      bit.by += vby + fall;
      motion = Math.max(
        motion,
        Math.abs(vax) + Math.abs(vay),
        Math.abs(vbx) + Math.abs(vby)
      );
    }
    for (let pass = 0; pass < 2; pass++)
      for (const bit of heap) {
        if (bit.held >= 0) {
          if (bit.held < 2) {
            bit.ax = poles[bit.held * 2] + bit.side;
            bit.ay = poles[bit.held * 2 + 1];
          } else {
            const above = heap[bit.held - 2];
            bit.ax = above.bx;
            bit.ay = above.by;
          }
        }
        const dx = bit.bx - bit.ax;
        const dy = bit.by - bit.ay;
        const away = Math.hypot(dx, dy) || 1;
        const off = (away - bit.long) / away;
        const share = bit.held >= 0 ? 0 : 0.5;
        bit.ax += dx * off * share;
        bit.ay += dy * off * share;
        bit.bx -= dx * off * (1 - share);
        bit.by -= dy * off * (1 - share);
        if (bit.held >= 0) continue;
        if (bit.ay > floor) {
          bit.ay = floor;
          bit.oldAx += (bit.ax - bit.oldAx) * 0.12;
          bit.oldAy = floor + (floor - bit.oldAy) * -0.25;
        }
        if (bit.by > floor) {
          bit.by = floor;
          bit.oldBx += (bit.bx - bit.oldBx) * 0.12;
          bit.oldBy = floor + (floor - bit.oldBy) * -0.25;
        }
        bit.ax = Math.min(Math.max(bit.ax, 4), width - 4);
        bit.bx = Math.min(Math.max(bit.bx, 4), width - 4);
      }
    return motion;
  };

  const drawBit = (context: CanvasRenderingContext2D, bit: Bit) => {
    context.save();
    context.translate(bit.ax, bit.ay);
    context.rotate(Math.atan2(bit.by - bit.ay, bit.bx - bit.ax));
    const s = bit.long;
    const line = Math.max(s * 0.07, 1.8);
    const wire = (path: Path2D, shade: string, width: number) => {
      context.strokeStyle = ink;
      context.lineWidth = width + line * 1.7;
      context.stroke(path);
      context.strokeStyle = shade;
      context.lineWidth = width;
      context.stroke(path);
    };
    const path = new Path2D();
    if (bit.kind < 2) {
      // A paper clip: one wire, three bends.
      path.moveTo(s * 0.3, -s * 0.07);
      path.lineTo(s * 0.74, -s * 0.07);
      path.arc(s * 0.74, s * 0.03, s * 0.1, -Math.PI / 2, Math.PI / 2);
      path.lineTo(s * 0.14, s * 0.13);
      path.arc(s * 0.14, -s * 0.02, s * 0.15, Math.PI / 2, -Math.PI / 2);
      path.lineTo(s * 0.92, -s * 0.17);
      wire(path, bit.paint, s * 0.055);
    } else if (bit.kind === 2) {
      path.moveTo(0, -s * 0.13);
      path.lineTo(0, s * 0.13);
      path.moveTo(0, 0);
      path.lineTo(s * 0.86, 0);
      wire(path, "#cfd6e6", s * 0.085);
      context.fillStyle = ink;
      context.beginPath();
      context.moveTo(s * 0.86, -s * 0.09);
      context.lineTo(s * 1.03, 0);
      context.lineTo(s * 0.86, s * 0.09);
      context.fill();
    } else {
      // A key. Nobody knows what for.
      path.arc(s * 0.16, 0, s * 0.15, 0, 7);
      path.moveTo(s * 0.31, 0);
      path.lineTo(s * 0.98, 0);
      path.moveTo(s * 0.92, 0);
      path.lineTo(s * 0.92, s * 0.18);
      path.moveTo(s * 0.75, 0);
      path.lineTo(s * 0.75, s * 0.14);
      wire(path, "#ffb81f", s * 0.09);
    }
    context.restore();
  };

  return createStage({
    target,
    front: true,
    resize({ width, height }) {
      const room = Math.sqrt(width * height) / 520;
      const scale = Math.min(Math.max(room, 0.85), 1.5);
      size = wanted * scale;
      reach = near * scale;
      feel = Math.max(reach, Math.min(height * 0.62, reach * 2.6));
      carried = [0, 0];
      // Fewer on a small card, so there is still floor to see.
      const many = Math.round(bits * Math.min(width / 700, 1.6) + bits * 0.25);
      heap = Array.from({ length: bits ? Math.min(many, 160) : 0 }, (_, i) => {
        const long = size * (0.36 + ((i * 0.618) % 1) * 0.12);
        const x = ((i * 0.7548 + 0.2) % 1) * (width - long * 2) + long;
        const way = i * 2.4;
        const y = height - 5 - (i % 3) * size * 0.05;
        const ax = x - (Math.cos(way) * long) / 2;
        const bx = x + (Math.cos(way) * long) / 2;
        const by = y - Math.abs(Math.sin(way)) * long;
        return {
          ax,
          ay: y,
          bx,
          by,
          oldAx: ax,
          oldAy: y,
          oldBx: bx,
          oldBy: by,
          long,
          kind: i % 7 === 3 ? 3 : i % 3 === 2 ? 2 : i % 2,
          paint: PAINT[i % PAINT.length],
          held: -1,
          deep: 0,
          carries: 0,
          numb: 0,
          side: 0,
        };
      });
      look = 0;
    },
    press() {
      // The other way up, everything it was holding wants to leave.
      flip = -1;
      for (let n = 0; n < heap.length; n++) drop(n, size * 9);
    },
    release() {
      flip = 1;
    },
    destroy() {
      for (const element of [...items.keys()]) letGo(element);
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { layer, pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      look -= dt;
      if (look <= 0) {
        look = 0.5;
        find();
      }
      const from = layer.getBoundingClientRect();
      // Read every box before moving anything, so layout runs once.
      const boxes = [...items].map(([element, item]) => ({
        element,
        item,
        box: element.getBoundingClientRect(),
      }));
      let restless = false;
      for (const { element, item, box } of boxes) {
        const { x, y } = item;
        const dx = pointer.x + from.left - (box.left - x.at + box.width / 2);
        const dy = pointer.y + from.top - (box.top - y.at + box.height / 2);
        const gap = Math.hypot(
          Math.max(Math.abs(dx) - box.width / 2, 0),
          Math.max(Math.abs(dy) - box.height / 2, 0)
        );
        const close =
          pointer.inside &&
          gap < reach &&
          box.width > 0 &&
          box.width < WIDEST &&
          box.height < TALLEST;
        if (!close && !x.at && !y.at) continue;
        // Hardly anything from far off, then a real tug.
        const share = close
          ? strength * (1 - (gap / reach) ** 1.7) * (flip < 0 ? -0.5 : 1)
          : 0;
        // Never further than half its own height, or menus would pile up.
        const most = Math.min(box.width, box.height) / 2;
        const far = Math.hypot(dx, dy) * Math.abs(share);
        const held = far > most ? (share * most) / far : share;
        const goalX = dx * held;
        const goalY = dy * held;
        const swing = close ? bounce * 0.5 : bounce;
        x.to(goalX, close ? 17 : 14, swing, dt);
        y.to(goalY, close ? 17 : 14, swing, dt);
        const rest =
          Math.abs(x.at - goalX) + Math.abs(y.at - goalY) < 0.05 &&
          Math.abs(x.speed) + Math.abs(y.speed) < 1;
        if (rest && !close) {
          x.at = y.at = x.speed = y.speed = 0;
          element.style.translate = item.before;
          continue;
        }
        restless ||= !rest;
        element.style.translate = `${x.at.toFixed(2)}px ${y.at.toFixed(2)}px`;
      }

      const here = pointer.inside;
      if (here) {
        hotX = pointer.x;
        hotY = pointer.y;
        if (show.at < 0.03) {
          lastX = hotX;
          lastY = hotY;
        }
      } else for (let n = 0; n < heap.length; n++) drop(n);
      show.to(here ? 1 : 0, 17, 0.4, dt);
      const vx = pointer.dx / dt;
      const vy = pointer.dy / dt;
      lean.to(Math.max(Math.min(vx / 2400, 0.6), -0.6), 13, 0.55, dt);
      turn.to(flip < 0 ? 1 : 0, 21, 0.35, dt);
      // Shake it hard and the ends of the chains let go.
      if (Math.hypot(vx, vy) > size * 40)
        heap.forEach((bit, n) => {
          if (bit.held >= 0 && Math.random() < bit.deep * 1.6 * dt) drop(n);
        });

      const bow = size * 0.34;
      const angle = lean.at;
      const goal = [0, 0, 0, 0];
      for (const [k, sign] of [
        [0, -1],
        [1, 1],
      ]) {
        goal[k * 2] = Math.cos(angle) * bow * sign;
        goal[k * 2 + 1] = Math.sin(angle) * bow * sign;
      }
      owed = Math.min(owed + dt, 0.05);
      const steps = Math.floor(owed / STEP);
      owed -= steps * STEP;
      let motion = 0;
      for (let n = 1; n <= steps; n++) {
        const atX = lastX + ((hotX - lastX) * n) / steps;
        const atY = lastY + ((hotY - lastY) * n) / steps;
        poles = [atX + goal[0], atY + goal[1], atX + goal[2], atY + goal[3]];
        motion = Math.max(motion, step(width, height - 5, here));
      }
      if (steps) {
        lastX = hotX;
        lastY = hotY;
      }

      context.lineCap = context.lineJoin = "round";
      for (const bit of heap) if (bit.held < 0) drawBit(context, bit);
      if (show.at > 0.01) {
        context.save();
        context.translate(hotX, hotY);
        context.rotate(angle);
        // Turning it over is a flip about its own middle.
        context.translate(0, -size * 0.42);
        context.scale(show.at, show.at * Math.cos(turn.at * Math.PI));
        context.translate(0, size * 0.42);
        context.lineCap = "butt";
        const thick = size * 0.3;
        const line = Math.max(size * 0.045, 2.5);
        const shape = new Path2D();
        shape.moveTo(-bow, 0);
        shape.lineTo(-bow, -size * 0.5);
        shape.arc(0, -size * 0.5, bow, Math.PI, 0);
        shape.lineTo(bow, 0);
        const edge = new Path2D();
        edge.moveTo(-bow, line);
        edge.lineTo(-bow, -size * 0.5);
        edge.arc(0, -size * 0.5, bow, Math.PI, 0);
        edge.lineTo(bow, line);
        context.strokeStyle = ink;
        context.lineWidth = thick + line * 2;
        context.stroke(edge);
        context.strokeStyle = color;
        context.lineWidth = thick;
        context.stroke(shape);
        for (const [sign, letter] of [
          [-1, "N"],
          [1, "S"],
        ] as const) {
          context.fillStyle = ink;
          context.fillRect(
            sign * bow - thick / 2,
            -size * 0.27 - line,
            thick,
            line
          );
          context.fillStyle = "#ffffff";
          context.fillRect(
            sign * bow - thick / 2,
            -size * 0.27,
            thick,
            size * 0.27
          );
          context.fillStyle = ink;
          context.font = `900 ${size * 0.2}px Arial, sans-serif`;
          context.textAlign = "center";
          context.textBaseline = "middle";
          context.fillText(letter, sign * bow, -size * 0.125);
        }
        // Where the light catches the bend.
        context.strokeStyle = "#ffffff";
        context.lineWidth = size * 0.05;
        context.lineCap = "round";
        context.beginPath();
        context.arc(
          0,
          -size * 0.5,
          bow + thick * 0.22,
          Math.PI * 1.12,
          Math.PI * 1.42
        );
        context.stroke();
        context.restore();
      }
      context.lineCap = "round";
      for (const bit of heap) if (bit.held >= 0) drawBit(context, bit);

      const moving =
        restless ||
        motion > 0.06 ||
        (!steps && motion === 0 && dt < STEP) ||
        Math.abs(show.speed) + Math.abs(lean.speed) + Math.abs(turn.speed) >
          0.02 ||
        (!here && show.at > 0.01);
      return moving ? undefined : false;
    },
  });
}
