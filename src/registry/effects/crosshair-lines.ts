import { context2d, createStage, spring } from "./stage";

export interface CrosshairLinesOptions {
  target?: HTMLElement;
  /** The machine. */
  color?: string;
  /** What it draws with. */
  pen?: string;
  ink?: string;
  /** Width of the drawn line, in pixels. */
  weight?: number;
  /** Top speed of each motor, in pixels a second. */
  speed?: number;
  /** How much line there is before the oldest goes, in pixels. */
  length?: number;
}

/** Flourishes, as a pen position for `t` from 0 to 1. One unit is the radius. */
const FIGURES: ((t: number) => [number, number])[] = [
  // Petals, the kind a toy drawing wheel makes.
  (t) => {
    const a = t * Math.PI * 2 * 3;
    const r = 0.62 + 0.38 * Math.cos((a * 7) / 3);
    return [Math.cos(a) * r, Math.sin(a) * r];
  },
  // A star that never lifts the pen.
  (t) => {
    const n = Math.min(t * 7, 6.999);
    const at = (i: number) => ((i * 3) / 7) * Math.PI * 2 - Math.PI / 2;
    const i = Math.floor(n);
    const u = n - i;
    return [
      Math.cos(at(i)) * (1 - u) + Math.cos(at(i + 1)) * u,
      Math.sin(at(i)) * (1 - u) + Math.sin(at(i + 1)) * u,
    ];
  },
  // A square, turning as it shrinks.
  (t) => {
    const n = Math.min(t * 28, 27.999);
    const i = Math.floor(n);
    const u = n - i;
    const at = (k: number) => {
      const r = 1.1 * 0.93 ** k;
      const a = (k * Math.PI) / 2 + k * 0.05 + Math.PI / 4;
      return [Math.cos(a) * r, Math.sin(a) * r];
    };
    const [ax, ay] = at(i);
    const [bx, by] = at(i + 1);
    return [ax + (bx - ax) * u, ay + (by - ay) * u];
  },
  // Loops round a loop.
  (t) => {
    const a = t * Math.PI * 2;
    return [
      Math.cos(a) * 0.68 + Math.cos(a * 11) * 0.32,
      Math.sin(a) * 0.68 + Math.sin(a * 11) * 0.32,
    ];
  },
];
/** Seconds of stillness before it starts doodling. */
const BORED = 0.45;

/** A pen plotter: rails across the page, and a carriage that draws your path. */
export function crosshairLines({
  target,
  color = "#ffffff",
  pen = "#f6e45a",
  ink = "#18181b",
  weight = 4.5,
  speed = 1500,
  length = 3200,
}: CrosshairLinesOptions = {}) {
  /** x, y and whether the pen was down on the way there. */
  let drawn: number[] = [];
  let inked = 0;
  let x = 0;
  let y = 0;
  /** What each motor is doing. */
  let vx = 0;
  let vy = 0;
  let here = false;
  let still = 0;
  let figure = 0;
  /** How far through a flourish it is. -1 when it is not drawing one. */
  let part = -1;
  let midX = 0;
  let midY = 0;
  let doodled = true;
  let scale = 1;
  let room = 0;
  const show = spring();
  const shake = spring();

  const mark = (atX: number, atY: number) => {
    const n = drawn.length;
    if (n) {
      const gap = Math.hypot(atX - drawn[n - 2], atY - drawn[n - 1]);
      if (gap < 1.5) return;
      inked += gap;
    }
    drawn.push(atX, atY);
  };
  const begin = (atX: number, atY: number) => {
    part = 0;
    midX = atX;
    midY = atY;
    figure = (figure + 1) % FIGURES.length;
    doodled = true;
  };

  return createStage({
    target,
    resize({ width, height }) {
      scale = Math.min(Math.max(Math.sqrt(width * height) / 560, 0.85), 1.5);
      room = Math.min(width, height);
    },
    press({ pointer }) {
      begin(pointer.x, pointer.y);
      shake.speed += 9;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      const moved = Math.hypot(pointer.dx, pointer.dy);
      still = moved ? 0 : still + dt;
      if (pointer.inside && !here && !drawn.length) {
        // Rolls in from the nearer side.
        x = pointer.x < width / 2 ? 0 : width;
        y = pointer.y;
        vx = vy = 0;
      }
      here = pointer.inside;
      if (moved > 3 && part >= 0 && !pointer.down) part = -1;
      if (moved) doodled = false;
      if (here && !doodled && still > BORED) begin(pointer.x, pointer.y);

      show.to(here ? 1 : 0, 13, 0.2, dt);
      // Two motors, one for each rail, each with its own top speed. That is
      // why a long move comes out as a diagonal and then a straight.
      const top = speed * scale;
      const steps = Math.ceil(dt / 0.004);
      const h = dt / steps;
      const radius = Math.min(room * 0.36, 165 * scale);
      const before = part;
      for (let n = 0; n < steps && here; n++) {
        let goX = pointer.x;
        let goY = pointer.y;
        if (part >= 0) {
          part += h / 1.5;
          if (part >= 1) part = -1;
          else {
            const [fx, fy] = FIGURES[figure](part);
            goX = midX + fx * radius;
            goY = midY + fy * radius;
          }
        }
        const eager = part >= 0 ? 60 : 17;
        const most = part >= 0 ? top * 2.4 : top;
        vx = Math.min(Math.max((goX - x) * eager, -most), most);
        vy = Math.min(Math.max((goY - y) * eager, -most), most);
        x += vx * h;
        y += vy * h;
        mark(x, y);
      }
      if (before >= 0 && part < 0) shake.speed += 4;
      // The far end of the line goes when the ink runs out, or when you do.
      let spare = here ? inked - length * scale : inked;
      if (!here) spare = Math.min(spare, 5200 * scale * dt);
      let cut = 0;
      while (spare > 0 && cut < drawn.length - 2) {
        const gap = Math.hypot(
          drawn[cut + 2] - drawn[cut],
          drawn[cut + 3] - drawn[cut + 1]
        );
        spare -= gap;
        inked -= gap;
        cut += 2;
      }
      if (cut) drawn.splice(0, cut);
      if (!here && drawn.length <= 2) drawn = [];
      if (!drawn.length) inked = 0;

      context.lineJoin = context.lineCap = "round";
      if (drawn.length > 2) {
        const path = new Path2D();
        path.moveTo(drawn[0], drawn[1]);
        for (let i = 2; i < drawn.length; i += 2)
          path.lineTo(drawn[i], drawn[i + 1]);
        context.strokeStyle = pen;
        context.lineWidth = weight * scale;
        context.stroke(path);
      }

      shake.to(0, 34, 0.75, dt);
      if (show.at > 0.005) {
        const s = scale;
        const out = 1 - show.at;
        const line = 2.5 * Math.sqrt(s);
        context.strokeStyle = ink;
        context.fillStyle = color;
        context.lineWidth = line;
        const box = (bx: number, by: number, w: number, tall: number) => {
          context.beginPath();
          context.rect(bx, by, w, tall);
          context.fill();
          context.stroke();
        };
        // Fixed rails top and bottom slide in from outside the page.
        const rail = 13 * s;
        const slide = out * rail * 3;
        const teeth = new Path2D();
        for (const by of [-slide - 2, height - rail + slide + 2]) {
          box(-9, by, width + 18, rail);
          const edge = by < height / 2 ? by + rail - 4 * s : by + 4 * s;
          for (let at = 6 * s; at < width; at += 11 * s) {
            teeth.moveTo(at, edge);
            teeth.lineTo(at, edge + (by < height / 2 ? -4 : 4) * s);
          }
        }
        // The belt runs over the carriage, so its teeth move with the motor.
        const belt = y + out * height;
        context.beginPath();
        context.moveTo(-9, belt);
        context.lineTo(width + 9, belt);
        context.lineWidth = 5.5 * s + line;
        context.stroke();
        context.strokeStyle = color;
        context.lineWidth = 5.5 * s;
        context.stroke();
        const gap = 12 * s;
        for (let at = ((x % gap) + gap) % gap; at < width; at += gap) {
          teeth.moveTo(at, belt - 2 * s);
          teeth.lineTo(at, belt + 2 * s);
        }
        // The gantry: two bars, and a foot at each end.
        const beam = x + shake.at * 3 * s;
        context.strokeStyle = ink;
        context.lineWidth = line;
        for (const off of [-13 * s, 7 * s])
          box(beam + off, -slide, 6 * s, height + slide * 2);
        for (const by of [-slide - 2, height - rail * 1.5 + slide + 2]) {
          box(beam - 25 * s, by, 50 * s, rail * 1.5);
          for (const off of [-16 * s, 16 * s]) {
            context.beginPath();
            context.arc(beam + off, by + rail * 0.75, 3.4 * s, 0, 7);
            context.stroke();
          }
        }
        context.lineWidth = Math.max(1.6 * s, 1.4);
        context.stroke(teeth);

        // The carriage is a frame, so you can see the nib touch the paper.
        const cy = belt + shake.at * 5 * s;
        const wide = 31 * s;
        const hole = 15 * s;
        context.lineWidth = line;
        context.beginPath();
        context.rect(beam - wide, cy - wide * 0.95, wide * 2, wide * 1.9);
        context.arc(beam, cy, hole, 0, Math.PI * 2, true);
        context.fill("evenodd");
        context.stroke();
        for (const [ox, oy, way] of [
          [-0.72, -0.66, 1],
          [0.72, -0.66, -1],
          [0.72, 0.66, 1],
          [-0.72, 0.66, -1],
        ]) {
          // Pulleys turn with the motors.
          const wx = beam + ox * wide;
          const wy = cy + oy * wide;
          const turn = ((ox * way > 0 ? x : y) / (6 * s)) * way;
          context.beginPath();
          context.arc(wx, wy, 5.4 * s, 0, 7);
          context.moveTo(wx, wy);
          context.lineTo(
            wx + Math.cos(turn) * 5.4 * s,
            wy + Math.sin(turn) * 5.4 * s
          );
          context.stroke();
        }
        // The pen leans in from the corner with its tip on the spot.
        context.save();
        context.translate(x, cy);
        context.rotate(0.66 + Math.min(Math.max(vx / 9000, -0.2), 0.2));
        context.scale(s, s);
        context.lineWidth = line / s;
        context.fillStyle = ink;
        context.beginPath();
        context.moveTo(0, 0);
        context.lineTo(-5, -13);
        context.lineTo(5, -13);
        context.closePath();
        context.fill();
        context.stroke();
        context.fillStyle = pen;
        context.beginPath();
        context.rect(-7.5, -54, 15, 41);
        context.fill();
        context.stroke();
        context.fillStyle = color;
        context.beginPath();
        context.rect(-7.5, -64, 15, 10);
        context.fill();
        context.stroke();
        context.restore();

        // A readout, on whichever side has space.
        const words = `X${String(Math.max(Math.round(x), 0)).padStart(4, "0")} Y${String(Math.max(Math.round(y), 0)).padStart(4, "0")}`;
        context.font = `700 ${Math.round(12 * s)}px ui-monospace, "Cascadia Mono", Menlo, monospace`;
        context.textBaseline = "middle";
        const plate = context.measureText(words).width + 16 * s;
        const right = beam + wide + plate < width - 4;
        const px = right ? beam + wide : beam - wide - plate;
        context.fillStyle = ink;
        context.fillRect(px, cy + wide * 0.95 - 21 * s, plate, 21 * s);
        context.fillStyle = color;
        context.fillText(words, px + 8 * s, cy + wide * 0.95 - 10 * s);
      }

      if (!here) return show.at > 0.005 || drawn.length ? undefined : false;
      const parked =
        part < 0 &&
        doodled &&
        Math.abs(vx) + Math.abs(vy) < 2 &&
        Math.abs(show.speed) + Math.abs(shake.speed) < 0.02;
      return parked ? false : undefined;
    },
  });
}
