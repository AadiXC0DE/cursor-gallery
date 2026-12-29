import { context2d, createStage, ease } from "./stage";

export interface PaperPlaneOptions {
  target?: HTMLElement;
  /** Sheets, taken in turn. */
  colors?: string[];
  ink?: string;
  /** The dashes it leaves behind. */
  trail?: string;
  /** Width of a sheet, in pixels. */
  size?: number;
  /** How far you go between sheets, in pixels. */
  every?: number;
}

const FOLD = 0.62;
const TURN = Math.PI * 2;
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
/** Slow, quick, slow, for the part of `t` between two moments. */
const part = (t: number, from: number, to: number) => {
  const u = Math.min(Math.max((t - from) / (to - from), 0), 1);
  return u * u * (3 - 2 * u);
};

/** Sheets of paper that fold themselves into aeroplanes and glide off. */
export function paperPlane({
  target,
  colors = ["#ffffff", "#f6e45a", "#ff9a7a"],
  ink = "#18181b",
  trail = "#ffffff",
  size: wanted = 62,
  every = 150,
}: PaperPlaneOptions = {}) {
  type Plane = {
    x: number;
    y: number;
    angle: number;
    /** Seconds since the sheet landed. */
    age: number;
    paper: string;
    speed: number;
    turn: number;
    /** Radians left of a loop, and which way round. */
    loop: number;
    loopAt: number;
    roll: number;
    spin: number;
    wake: number[];
    seed: number;
    /** In your hand until you move. */
    kept: boolean;
  };
  let planes: Plane[] = [];
  let travelled = every * 0.92;
  let size = wanted;
  let made = 0;
  let still = 0;
  let wayX = 1;
  let wayY = -0.3;
  let handed = true;

  const make = (x: number, y: number, angle: number, age = 0, kept = false) => {
    if (planes.length > 28) return;
    const seed = (made * 0.618) % 1;
    planes.push({
      x,
      y,
      angle,
      age,
      paper: colors[made % colors.length],
      speed: 0,
      turn: 0,
      loop: made % 3 === 1 ? TURN : 0,
      loopAt: FOLD + 0.35 + seed * 0.4,
      roll: 0,
      spin: (seed - 0.5) * 1.4,
      wake: [],
      seed,
      kept,
    });
    made++;
  };

  /** Sheet, folded nose, then dart. Drawn nose to the right, 2 units long. */
  const draw = (context: CanvasRenderingContext2D, plane: Plane) => {
    const { age, paper, roll } = plane;
    const land = part(age, 0, 0.12);
    const corners = part(age, 0.1, 0.34);
    const halve = part(age, 0.32, 0.48);
    const open = part(age, 0.46, FOLD);
    const half = size / 2;
    context.save();
    context.translate(plane.x, plane.y);
    context.rotate(plane.angle + plane.spin * (1 - corners));
    const pop = land * (1 + Math.sin(land * Math.PI) * 0.18);
    context.scale(half * pop, half * pop);
    context.lineWidth = Math.max(size * 0.045, 2) / half;
    context.lineJoin = "round";
    context.strokeStyle = ink;

    // Folding in half squeezes it to a line, then the wings drop open.
    const squash = 1 - halve * 0.86 + open * 0.86;
    const tilt = Math.cos(roll);
    const nose = mix(1, 1.35, halve);
    const back = mix(-1, -1.05, halve);
    const shoulder = mix(1, mix(0.1, -0.1, halve), corners);
    const wing = (sign: number) => {
      const lean = halve * roll * 0.42;
      const y = (v: number) =>
        sign * v * squash * mix(1, tilt, halve) + lean * v;
      const edge = mix(0.92, 0.7, halve);
      const out = mix(0.92, mix(0.92, 0.34, halve), corners);
      context.beginPath();
      context.moveTo(nose, 0);
      context.lineTo(shoulder, y(out));
      context.lineTo(back, y(edge));
      context.lineTo(mix(-1, -0.72, halve), 0);
      context.closePath();
      context.stroke();
      context.fillStyle = paper;
      context.fill();
      if (sign * (roll + 0.35) > 0 && halve > 0.5) {
        context.fillStyle = "rgba(24,16,72,.2)";
        context.fill();
      }
      if (halve < 0.9 && corners > 0) {
        // The corner on its way to the middle, showing its other side.
        const swing = (1 - Math.cos(corners * Math.PI)) / 2;
        context.beginPath();
        context.moveTo(nose, 0);
        context.lineTo(shoulder, y(out));
        context.lineTo(mix(1, 0.1, swing), y(mix(0.92, 0.04, swing)));
        context.closePath();
        context.fillStyle = "#ffffff";
        context.fill();
        context.fillStyle = "rgba(24,16,72,.2)";
        context.fill();
        context.stroke();
      }
    };
    if (halve > 0.3) {
      // The keel hangs under the wings and swings out as it banks.
      const drop = (0.16 + Math.abs(Math.sin(roll)) * 0.3) * open;
      context.beginPath();
      context.moveTo(nose, 0);
      context.lineTo(-0.72, 0);
      context.lineTo(-0.95, drop * 1.7 * (Math.cos(plane.angle) < 0 ? -1 : 1));
      context.closePath();
      context.stroke();
      context.fillStyle = ink;
      context.fill();
    }
    const first = roll > 0 ? -1 : 1;
    wing(first);
    wing(-first);
    context.restore();
  };

  return createStage({
    target,
    resize({ width, height }) {
      const room = Math.sqrt(width * height) / 620;
      size = wanted * Math.min(Math.max(room, 0.85), 1.5);
    },
    press({ pointer }) {
      // The whole pad at once, and then a fresh one to hold.
      handed = false;
      still = -0.5;
      for (let i = 0; i < 9; i++) {
        const angle = (i / 9) * TURN - 1.4;
        make(
          pointer.x + Math.cos(angle) * size * 1.5,
          pointer.y + Math.sin(angle) * size * 1.5,
          angle,
          -i * 0.035
        );
      }
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      const moved = Math.hypot(pointer.dx, pointer.dy);
      still = moved ? 0 : still + dt;
      if (moved) {
        const hold = ease(14, dt);
        wayX += (pointer.dx / moved - wayX) * hold;
        wayY += (pointer.dy / moved - wayY) * hold;
        handed = false;
        const from = travelled;
        travelled += moved;
        const gap = every * (size / wanted);
        // A flick deals several, spaced along the way it went.
        for (let at = gap - from; at < moved; at += gap) {
          const t = at / moved;
          make(
            pointer.x - pointer.dx * (1 - t),
            pointer.y - pointer.dy * (1 - t),
            Math.atan2(wayY, wayX)
          );
        }
        travelled %= gap;
      } else if (pointer.inside && !handed && still > 0.25) {
        // Stop, and you are handed one to hold.
        handed = true;
        make(
          pointer.x,
          pointer.y,
          Math.atan2(-0.5, Math.sign(wayX) || 1),
          0,
          true
        );
      }

      const dashes = new Path2D();
      for (const plane of planes) {
        const before = plane.age;
        plane.age += dt;
        if (plane.kept) {
          // Folded and ready, and it goes the way you do.
          plane.age = Math.min(plane.age, FOLD - 0.001);
          plane.kept = !moved && pointer.inside && !pointer.down;
          if (moved) plane.angle = Math.atan2(wayY, wayX);
          continue;
        }
        if (plane.age < FOLD) {
          // Leans back before the throw.
          const wind = part(plane.age, FOLD - 0.16, FOLD) * size * 1.4 * dt;
          plane.x -= Math.cos(plane.angle) * wind;
          plane.y -= Math.sin(plane.angle) * wind;
          continue;
        }
        if (before < FOLD) plane.speed = size * 13;
        plane.speed += (size * 6.6 - plane.speed) * ease(1.8, dt);
        let turn = Math.sin(plane.age * 2.1 + plane.seed * 9) * 1.1;
        if (plane.loop > 0 && plane.age > plane.loopAt) {
          // Up and over, always toward the sky first.
          const way = Math.cos(plane.angle + TURN - plane.loop) > 0 ? 1 : -1;
          plane.turn ||= -way;
          turn = plane.turn * 6.2;
          plane.loop -= 6.2 * dt;
        }
        plane.roll += (turn * 0.22 - plane.roll) * ease(9, dt);
        plane.angle += turn * dt;
        plane.x += Math.cos(plane.angle) * plane.speed * dt;
        plane.y += Math.sin(plane.angle) * plane.speed * dt;
        const { wake } = plane;
        const n = wake.length;
        const gone =
          n && Math.hypot(plane.x - wake[n - 2], plane.y - wake[n - 1]);
        if (!n || gone > size * 0.17) wake.push(plane.x, plane.y);
        if (wake.length > 44) wake.splice(0, 2);
      }
      planes = planes.filter(({ x, y, wake }) => {
        const out = (x: number, y: number) =>
          x < -size || y < -size || x > width + size || y > height + size;
        return !out(x, y) || (wake.length > 0 && !out(wake[0], wake[1]));
      });
      // Every other piece of the way it came.
      for (const { wake } of planes) {
        for (let i = 0; i < wake.length - 10; i += 6) {
          dashes.moveTo(wake[i], wake[i + 1]);
          dashes.lineTo(wake[i + 2], wake[i + 3]);
        }
      }
      context.lineCap = "round";
      context.strokeStyle = trail;
      context.lineWidth = Math.max(size * 0.07, 3);
      context.stroke(dashes);
      for (const plane of planes) if (plane.age > 0) draw(context, plane);
      const flying = planes.some(({ kept, age }) => !kept || age < FOLD - 0.01);
      return flying || (pointer.inside && !handed) ? undefined : false;
    },
  });
}
