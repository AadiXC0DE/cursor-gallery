import { context2d, createStage, spring } from "./stage";

export interface KnittingOptions {
  target?: HTMLElement;
  /** Main wool. */
  wool?: string;
  /** Two more wools, for the pattern. */
  pattern?: string[];
  ink?: string;
  needles?: string;
  /** Stitches across. */
  stitches?: number;
  /** Width of a stitch, in pixels. */
  size?: number;
  /** Rows before the far end starts to come undone. */
  rows?: number;
}

/** The pattern, seven stitches wide. It repeats along the scarf. */
const CHART = [
  ".......",
  "1.1.1.1",
  ".......",
  "...2...",
  "..222..",
  ".22222.",
  "2222222",
  ".22222.",
  "..222..",
  "...2...",
  ".......",
  "1.1.1.1",
  ".......",
  ".......",
  "1111111",
  "2222222",
  "1111111",
  ".......",
];
const TURN = Math.PI * 2;
const wrap = (angle: number) => angle - TURN * Math.round(angle / TURN);

/** A scarf knitted along your path, coming undone at the other end. */
export function knitting({
  target,
  wool = "#ff5436",
  pattern = ["#ffffff", "#ffb81f"],
  ink = "#18181b",
  needles = "#9bd6ff",
  stitches = 7,
  size: wanted = 9,
  rows = 52,
}: KnittingOptions = {}) {
  type Row = { x: number; y: number; angle: number; n: number; age: number };
  type Bead = { x: number; y: number; oldX: number; oldY: number };
  /** Oldest first. */
  const done: Row[] = [];
  /** Wool that has come loose, hanging off the last row. */
  const loose: Bead[] = [];
  let size = wanted;
  let tall = 0;
  let count = 0;
  let headX = 0;
  let headY = 0;
  let undo = 0;
  let wind = 0;
  let pulled = false;
  const angle = spring();
  const click = spring();
  const show = spring();

  return createStage({
    target,
    resize({ width, height }) {
      const room = Math.sqrt(width * height) / 460;
      size = wanted * Math.min(Math.max(room, 0.85), 1.7);
      tall = size * 0.88;
    },
    press() {
      // Somebody has pulled the end.
      pulled = true;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      if (pointer.inside && !done.length) {
        const away = Math.hypot(pointer.x - headX, pointer.y - headY);
        if (show.at < 0.05 || away > size * 30) {
          headX = pointer.x;
          headY = pointer.y;
        }
      }
      if (pointer.inside)
        for (let i = 0; i < 400; i++) {
          const dx = pointer.x - headX;
          const dy = pointer.y - headY;
          const away = Math.hypot(dx, dy);
          const last = done[done.length - 1];
          const way = Math.atan2(dy, dx);
          const from = last ? last.angle : way;
          // Doubling back needs room, or the rows would fan out like a hand.
          const sharp = Math.abs(wrap(way - from)) > 0.9;
          if (away < size * (sharp ? 10 : 2.4)) break;
          const curve = Math.min(Math.max(away * 0.42, size), size * 4.4);
          const most = tall / curve;
          const bend = from + Math.min(Math.max(wrap(way - from), -most), most);
          headX += Math.cos(bend) * tall;
          headY += Math.sin(bend) * tall;
          done.push({ x: headX, y: headY, angle: bend, n: count++, age: 0 });
          click.speed = count % 2 ? 11 : -11;
        }
      if (!pointer.inside) pulled = true;
      if (!done.length) pulled = false;

      const over = done.length - rows;
      undo += (pulled ? 130 : Math.max(over, 0) * 5) * dt;
      if (over <= 0 && !pulled) undo = 0;
      for (; undo >= 1 && done.length; undo--) {
        const { x, y } = done.shift()!;
        // Each row undone is a longer loose end.
        loose.push({ x, y, oldX: x, oldY: y });
        if (loose.length > 46) loose.shift();
      }
      const anchor = done[0];

      let swing = 0;
      const long = size * 1.3;
      const steps = Math.max(Math.round(dt * 240), 1);
      const h = dt / steps;
      const drag = Math.exp(-2.6 * h);
      for (let n = 0; n < steps && loose.length; n++) {
        for (const bead of loose) {
          const vx = (bead.x - bead.oldX) * drag;
          const vy = (bead.y - bead.oldY) * drag;
          bead.oldX = bead.x;
          bead.oldY = bead.y;
          bead.x += vx;
          bead.y += vy + 1500 * h * h;
          swing = Math.max(swing, Math.abs(vx) + Math.abs(vy));
        }
        const end = loose[loose.length - 1];
        for (let pass = 0; pass < 3; pass++) {
          if (anchor) {
            end.x = anchor.x;
            end.y = anchor.y;
          }
          for (let i = loose.length - 2; i >= 0; i--) {
            const a = loose[i + 1];
            const b = loose[i];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const gap = Math.hypot(dx, dy) || 1;
            if (gap <= long) continue;
            const pull = (gap - long) / gap;
            const held = i === loose.length - 2 && anchor ? 0 : 0.35;
            a.x += dx * pull * held;
            a.y += dy * pull * held;
            b.x -= dx * pull * (1 - held);
            b.y -= dy * pull * (1 - held);
          }
        }
      }
      // It gets wound in from the far end, down to a tail worth keeping.
      const keep = done.length ? 9 : 0;
      wind = loose.length > keep ? wind + dt * 30 : 0;
      for (; wind > 1; wind--) loose.shift();

      context.lineCap = context.lineJoin = "round";
      if (loose.length > 2) {
        // Crinkled, because it remembers being knitted.
        const yarn = new Path2D();
        yarn.moveTo(loose[0].x, loose[0].y);
        for (let i = 1; i < loose.length; i++) {
          const a = loose[i - 1];
          const b = loose[i];
          const kink = i % 2 ? 0.75 : -0.75;
          yarn.quadraticCurveTo(
            (a.x + b.x) / 2 - (b.y - a.y) * kink,
            (a.y + b.y) / 2 + (b.x - a.x) * kink,
            b.x,
            b.y
          );
        }
        context.strokeStyle = ink;
        context.lineWidth = size * 0.72;
        context.stroke(yarn);
        context.strokeStyle = wool;
        context.lineWidth = size * 0.4;
        context.stroke(yarn);
      }

      let fresh = false;
      if (done.length) {
        const half = (stitches * size) / 2;
        const strip = new Path2D();
        const paths = [new Path2D(), new Path2D(), new Path2D()];
        const offset = Math.floor((stitches - 7) / 2);
        done.forEach((row, i) => {
          const { x, y } = row;
          row.age += dt;
          if (row.age < 0.3) fresh = true;
          const cos = Math.cos(row.angle);
          const sin = Math.sin(row.angle);
          // New rows go on tight and relax.
          const snug = 1 - 0.3 * Math.exp(-row.age * 14);
          const line = CHART[row.n % CHART.length];
          strip.moveTo(x - sin * half * snug, y + cos * half * snug);
          strip.lineTo(x + sin * half * snug, y - cos * half * snug);
          const a = size * 0.3 * snug;
          const b = tall * 0.42;
          for (let k = 0; k < stitches; k++) {
            // The oldest row goes stitch by stitch.
            if (!i && k / stitches < undo) continue;
            const across = (k - (stitches - 1) / 2) * size * snug;
            const mark = line[(((k - offset) % 7) + 7) % 7];
            const path = paths[mark === "." ? 0 : Number(mark)];
            const cx = x - sin * across;
            const cy = y + cos * across;
            // A V, pointing the way it was knitted.
            for (const side of [-1, 1]) {
              const out = side * a;
              path.moveTo(cx - sin * out + cos * b, cy + cos * out + sin * b);
              path.lineTo(
                cx - sin * out * 0.2 - cos * b,
                cy + cos * out * 0.2 - sin * b
              );
            }
          }
        });
        context.strokeStyle = ink;
        context.lineWidth = tall * 1.8;
        context.stroke(strip);
        [wool, pattern[0], pattern[1] ?? pattern[0]].forEach((shade, i) => {
          context.strokeStyle = shade;
          context.lineWidth = size * 0.42;
          context.stroke(paths[i]);
        });
      }

      // Two needles, crossed at the newest row, clicking as they go.
      show.to(pointer.inside ? 1 : 0, 18, 0.35, dt);
      click.to(0, 26, 0.7, dt);
      const last = done[done.length - 1];
      if (last) {
        // Come round to it the short way.
        angle.at = last.angle + wrap(angle.at - last.angle);
        angle.to(last.angle, 20, 0.3, dt);
      }
      if (show.at > 0.02) {
        const reach = Math.max(stitches * size * 1.05, size * 8) * show.at;
        context.save();
        context.translate(headX, headY);
        context.rotate(angle.at);
        for (const side of [-1, 1]) {
          context.save();
          context.rotate(side * (0.95 + click.at * 0.5));
          context.beginPath();
          context.moveTo(-size * 2.4, 0);
          context.lineTo(reach, 0);
          context.strokeStyle = ink;
          context.lineWidth = size * 1.05;
          context.stroke();
          context.strokeStyle = needles;
          context.lineWidth = size * 0.55;
          context.stroke();
          context.beginPath();
          context.arc(reach, 0, size * 0.85, 0, TURN);
          context.fillStyle = needles;
          context.strokeStyle = ink;
          context.lineWidth = size * 0.5;
          context.stroke();
          context.fill();
          context.restore();
        }
        context.restore();
      }
      const quiet =
        !fresh &&
        !pulled &&
        over <= 0 &&
        loose.length <= keep &&
        swing < 0.004 &&
        Math.abs(click.speed) + Math.abs(show.speed) + Math.abs(angle.speed) <
          0.03;
      return quiet ? false : undefined;
    },
  });
}
