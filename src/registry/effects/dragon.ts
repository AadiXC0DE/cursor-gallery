import { context2d, createStage, ease, spring } from "./stage";

export interface DragonOptions {
  target?: HTMLElement;
  /** The brush. */
  ink?: string;
  /** Belly, teeth and the edges of the scales. */
  belly?: string;
  /** Mane, fins and the outside of the fire. */
  fins?: string;
  /** What it is chasing. */
  pearl?: string;
  /** Thickness of the body on a small card, in pixels. Big pages get more. */
  size?: number;
  /** Joints in the body. */
  length?: number;
}

const TURN = Math.PI * 2;
/** The shortest way round from one angle to another. */
const wrap = (angle: number) => angle - TURN * Math.round(angle / TURN);

/** A brush-drawn dragon that chases a pearl, and circles it once you stop. */
export function dragon({
  target,
  ink = "#18181b",
  belly = "#ffffff",
  fins = "#ff5436",
  pearl = "#ffb81f",
  size: wanted = 25,
  length = 36,
}: DragonOptions = {}) {
  /** `up` is 1 with the fins on its left, -1 on its right. */
  type Link = { x: number; y: number; angle: number; up: number };
  type Flame = {
    x: number;
    y: number;
    vx: number;
    vy: number;
    age: number;
    big: number;
  };
  let links: Link[] = [];
  let flames: Flame[] = [];
  let whiskers: { x: number; y: number }[][] = [];
  const jaw = spring();
  const ball = spring();
  let heading = 0;
  let speed = 0;
  let phase = 0;
  let still = 0;
  let side = 1;
  let breath = 0;
  let owed = 0;
  let ballX = 0;
  let ballY = 0;
  let size = wanted;
  /** Between one joint and the next. */
  let step = 0;
  /** How far it keeps from the pearl. */
  let round = 0;

  /** Half the body's thickness, `t` of the way to the tail. */
  const girth = (t: number) =>
    size *
    0.5 *
    (0.72 + 0.42 * Math.sin(Math.min(t / 0.35, 1) * 1.57)) *
    (1 - t ** 2.2 * 0.92);

  const enter = (x: number, y: number, width: number) => {
    const left = x < width / 2;
    heading = left ? 0 : Math.PI;
    speed = 900;
    const from = left ? -size : width + size;
    links = Array.from({ length }, (_, i) => ({
      x: from + (left ? -1 : 1) * i * step,
      y: y + Math.sin(i * 0.5) * size,
      angle: heading,
      up: left ? 1 : -1,
    }));
    whiskers = [0, 1].map(() =>
      Array.from({ length: 8 }, () => ({ x: from, y }))
    );
  };

  const fly = (dt: number, x: number, y: number, inside: boolean) => {
    const head = links[0];
    let wish = heading;
    let pace = 1000;
    if (inside) {
      const away = Math.hypot(x - head.x, y - head.y);
      const toward = Math.atan2(y - head.y, x - head.x);
      if (away > round * 2) side = Math.sin(toward - heading) > 0 ? -1 : 1;
      // Straight at it from afar, then round and round it.
      const near = Math.min(Math.max(1 - (away - round) / round, 0), 1.5);
      wish = toward + side * near * 1.57;
      const calm = Math.max(1 - Math.max(still - 1.6, 0) / 1.3, 0);
      pace = size * 11 * calm + Math.max(away - round * 1.3, 0) * 5.5;
    }
    speed += (Math.min(pace, 2600) - speed) * ease(7, dt);
    phase += (speed * dt) / (size * 2.1);
    wish += Math.sin(phase) * 0.5 * (inside ? 1 : 0.4);
    const most = (speed / (round * 0.7)) * dt;
    const turn = wrap(wish - heading) * ease(11, dt);
    heading += Math.min(Math.max(turn, -most), most);
    head.x += Math.cos(heading) * speed * dt;
    head.y += Math.sin(heading) * speed * dt;
    head.angle = heading;
    for (let i = 0; i < links.length; i++) {
      const link = links[i];
      if (i) {
        const lead = links[i - 1];
        const dx = lead.x - link.x;
        const dy = lead.y - link.y;
        const gap = Math.hypot(dx, dy) || 1;
        link.angle = Math.atan2(dy, dx);
        link.x = lead.x - (dx / gap) * step;
        link.y = lead.y - (dy / gap) * step;
      }
      // Keep the fins on top, rolling over rather than snapping.
      const level = Math.cos(link.angle);
      const goal =
        Math.abs(level) > 0.2 ? Math.sign(level) : Math.sign(link.up);
      link.up += (goal - link.up) * ease(8, dt);
    }
  };

  return createStage({
    target,
    resize({ width, height }) {
      const room = Math.sqrt(width * height) / 520;
      size = wanted * Math.min(Math.max(room, 0.9), 1.6);
      step = size * 0.6;
      round = size * 2.7;
    },
    press() {
      breath = 0.55;
      still = 0;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      if (pointer.inside) {
        ballX = pointer.x;
        ballY = pointer.y;
        if (!links.length) enter(ballX, ballY, width);
      }
      if (!links.length) return false;
      still = pointer.dx || pointer.dy ? 0 : still + dt;
      if (pointer.down) breath = Math.max(breath, 0.1);

      // Short steps, so a fast turn is as round as a slow one.
      const steps = Math.ceil(dt / 0.009);
      for (let n = 0; n < steps; n++)
        fly(dt / steps, ballX, ballY, pointer.inside);
      const head = links[0];
      const flip = Math.sign(head.up) * Math.max(Math.abs(head.up), 0.35);
      const cos = Math.cos(head.angle);
      const sin = Math.sin(head.angle);
      /** From the head's own measurements to the page. */
      const onHead = (x: number, y: number) => ({
        x: head.x + (cos * x - sin * y * flip) * size,
        y: head.y + (sin * x + cos * y * flip) * size,
      });

      ball.to(pointer.inside ? 1 : 0, 20, 0.5, dt);
      if (ball.at > 0.02) {
        const r = size * 0.42 * ball.at;
        context.beginPath();
        context.arc(ballX, ballY, r, 0, TURN);
        context.fillStyle = pearl;
        context.fill();
        context.lineWidth = size * 0.1;
        context.strokeStyle = ink;
        context.stroke();
      }

      // Everything hangs off two edges: the back and the belly.
      const n = links.length;
      const back: number[] = [];
      const front: number[] = [];
      links.forEach(({ x, y, angle }, i) => {
        const half = girth(i / (n - 1));
        // A brush never leaves a perfectly even line.
        const rough = 1 + Math.sin(i * 7.3) * 0.05;
        const nx = Math.sin(angle) * half * rough;
        const ny = -Math.cos(angle) * half * rough;
        back.push(x + nx, y + ny);
        front.push(x - nx, y - ny);
      });

      const spikes = new Path2D();
      const scutes = new Path2D();
      const scales = new Path2D();
      const legs = new Path2D();
      const claws = new Path2D();
      for (let i = 1; i < n - 1; i++) {
        const { x, y, angle, up } = links[i];
        const half = girth(i / (n - 1));
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        // Unit vector out of its back.
        const nx = dy * up;
        const ny = -dx * up;
        const tall = half * (i % 2 ? 1.95 : 1.65) + size * 0.06;
        spikes.moveTo(x + dx * step * 0.6, y + dy * step * 0.6);
        spikes.lineTo(
          x + nx * tall - dx * step * 0.9,
          y + ny * tall - dy * step * 0.9
        );
        spikes.lineTo(x - dx * step * 0.6, y - dy * step * 0.6);
        if (half < size * 0.12) continue;
        // Belly plates, with the ink showing between them.
        const a = step * 0.36;
        scutes.moveTo(
          x + dx * a - nx * half * 0.3,
          y + dy * a - ny * half * 0.3
        );
        scutes.lineTo(
          x + dx * a - nx * half * 0.84,
          y + dy * a - ny * half * 0.84
        );
        scutes.lineTo(
          x - dx * a - nx * half * 0.84,
          y - dy * a - ny * half * 0.84
        );
        scutes.lineTo(
          x - dx * a * 0.6 - nx * half * 0.3,
          y - dy * a * 0.6 - ny * half * 0.3
        );
        scutes.closePath();
        const sx = x + nx * half * 0.36;
        const sy = y + ny * half * 0.36;
        const r = half * 0.36;
        const from = angle + Math.PI - 1.2;
        scales.moveTo(sx + Math.cos(from) * r, sy + Math.sin(from) * r);
        scales.arc(sx, sy, r, from, from + 2.4);
      }
      for (const [at, beat] of [
        [0.2, 0],
        [0.24, 2.4],
        [0.56, 1.2],
        [0.6, 3.6],
      ]) {
        const { x, y, angle, up } = links[Math.round(at * (n - 1))];
        const dx = Math.cos(angle);
        const dy = Math.sin(angle);
        const nx = -dy * up;
        const ny = dx * up;
        const swing = Math.sin(phase * 1.3 + beat) * 0.5;
        const kneeX = x + (nx * 0.95 - dx * (0.35 - swing * 0.5)) * size;
        const kneeY = y + (ny * 0.95 - dy * (0.35 - swing * 0.5)) * size;
        const footX = kneeX + (nx * 0.35 + dx * (0.55 + swing)) * size;
        const footY = kneeY + (ny * 0.35 + dy * (0.55 + swing)) * size;
        legs.moveTo(x, y);
        legs.lineTo(kneeX, kneeY);
        legs.lineTo(footX, footY);
        const way = Math.atan2(footY - kneeY, footX - kneeX);
        for (const fan of [-0.7, 0, 0.7]) {
          claws.moveTo(footX, footY);
          claws.quadraticCurveTo(
            footX + Math.cos(way + fan) * size * 0.4,
            footY + Math.sin(way + fan) * size * 0.4,
            footX + Math.cos(way + fan + up * 0.5) * size * 0.56,
            footY + Math.sin(way + fan + up * 0.5) * size * 0.56
          );
        }
      }

      context.lineCap = context.lineJoin = "round";
      context.fillStyle = context.strokeStyle = fins;
      context.fill(spikes);
      // The tail ends in a lick of the same red.
      const tail = links[n - 1];
      context.save();
      context.translate(tail.x, tail.y);
      context.rotate(tail.angle + Math.PI);
      context.scale(size, size);
      context.beginPath();
      context.moveTo(-0.5, 0);
      context.quadraticCurveTo(0.2, -0.9, 1.5, -0.65);
      context.quadraticCurveTo(0.9, -0.3, 0.9, -0.12);
      context.quadraticCurveTo(1.6, -0.05, 2.2, 0.2);
      context.quadraticCurveTo(1.3, 0.25, 1, 0.3);
      context.quadraticCurveTo(1.1, 0.5, 1.4, 0.8);
      context.quadraticCurveTo(0.2, 0.8, -0.5, 0);
      context.fill();
      context.restore();
      context.strokeStyle = ink;
      context.lineWidth = size * 0.3;
      context.stroke(legs);
      context.lineWidth = size * 0.13;
      context.stroke(claws);

      context.fillStyle = ink;
      context.beginPath();
      context.moveTo(back[0], back[1]);
      for (let i = 2; i < back.length; i += 2)
        context.lineTo(back[i], back[i + 1]);
      for (let i = front.length - 2; i >= 0; i -= 2)
        context.lineTo(front[i], front[i + 1]);
      context.fill();
      context.fillStyle = context.strokeStyle = belly;
      context.fill(scutes);
      context.lineWidth = Math.max(size * 0.055, 1.2);
      context.stroke(scales);

      // Whiskers are pulled along by the nose and drift out behind it.
      const lag = ease(30, dt);
      whiskers.forEach((points, i) => {
        const root = onHead(1.7, i ? 0.05 : -0.35);
        points[0].x = root.x;
        points[0].y = root.y;
        for (let k = 1; k < points.length; k++) {
          const lead = points[k - 1];
          const rest = onHead(
            1.7 - k * 0.42 + (k < 3 ? 0.5 : 0),
            (i ? 0.5 : -0.95) * Math.min(k, 3) + Math.sin(phase + k) * 0.12
          );
          points[k].x += (rest.x - points[k].x) * lag * (1 - k * 0.09);
          points[k].y += (rest.y - points[k].y) * lag * (1 - k * 0.09);
          const dx = points[k].x - lead.x;
          const dy = points[k].y - lead.y;
          const gap = Math.hypot(dx, dy);
          const long = size * 0.6;
          if (gap > long) {
            points[k].x = lead.x + (dx / gap) * long;
            points[k].y = lead.y + (dy / gap) * long;
          }
        }
      });

      // Fire goes under the head, so it comes out of the mouth.
      if (breath > 0) {
        breath -= dt;
        for (owed += dt * 70; owed > 1; owed--) {
          const mouth = onHead(1.5, 0.2);
          const way = head.angle + (Math.random() - 0.5) * 0.5;
          const fast = size * (15 + Math.random() * 11) + speed * 0.7;
          flames.push({
            ...mouth,
            vx: Math.cos(way) * fast,
            vy: Math.sin(way) * fast,
            age: 0,
            big: size * (0.5 + Math.random() * 0.45),
          });
        }
      }
      flames = flames.filter((flame) => (flame.age += dt / 0.5) < 1);
      for (const [fill, share] of [
        [fins, 1],
        [pearl, 0.55],
      ] as const) {
        context.fillStyle = fill;
        context.beginPath();
        for (const flame of flames) {
          if (share === 1) {
            flame.x += flame.vx * dt;
            flame.y += flame.vy * dt;
            flame.vx *= Math.exp(-3 * dt);
            flame.vy = flame.vy * Math.exp(-3 * dt) - size * 9 * dt;
          }
          const r =
            flame.big * share * Math.sin(Math.sqrt(flame.age) * Math.PI);
          const way = Math.atan2(flame.vy, flame.vx);
          // A round front and a pointed back.
          context.moveTo(
            flame.x - Math.cos(way) * r * 2.4,
            flame.y - Math.sin(way) * r * 2.4
          );
          context.arc(flame.x, flame.y, r, way - 1.9, way + 1.9);
          context.closePath();
        }
        context.fill();
      }

      jaw.to(breath > 0 ? 0.75 : 0.16, 26, 0.4, dt);
      context.save();
      context.translate(head.x, head.y);
      context.rotate(head.angle);
      context.scale(size, size * flip);
      context.fillStyle = fins;
      // The mane: five licks, longer when it is in a hurry.
      const blown = 1 + Math.min(speed / 1400, 0.7);
      context.beginPath();
      for (let i = 0; i < 6; i++) {
        const at = -0.85 + i * 0.32;
        const sway = Math.sin(phase * 1.2 + i) * 0.14;
        const long = (1.5 + (i % 2) * 0.45) * blown;
        context.moveTo(0.35, at * 0.8 - 0.22);
        context.quadraticCurveTo(
          -0.6,
          at * 1.5 - 0.35,
          -long,
          at * 1.35 + sway
        );
        context.quadraticCurveTo(-0.5, at + 0.2, 0.35, at * 0.8 + 0.24);
      }
      context.fill();
      context.fillStyle = context.strokeStyle = ink;
      // Antlers.
      context.lineWidth = 0.2;
      context.beginPath();
      context.moveTo(0.25, -0.6);
      context.quadraticCurveTo(-0.1, -1.4, -1.15, -1.55);
      context.moveTo(-0.3, -1.33);
      context.quadraticCurveTo(-0.5, -1.7, -0.85, -1.95);
      context.stroke();
      context.save();
      context.translate(0.3, 0.12);
      context.rotate(jaw.at);
      context.beginPath();
      context.moveTo(-0.5, -0.2);
      context.lineTo(1.15, 0);
      context.quadraticCurveTo(1.5, 0.12, 1.1, 0.34);
      context.quadraticCurveTo(0.6, 0.42, 0.45, 0.5);
      context.quadraticCurveTo(0.35, 0.8, 0.1, 1.1);
      context.quadraticCurveTo(0.05, 0.7, -0.6, 0.5);
      context.fill();
      context.fillStyle = belly;
      context.beginPath();
      context.moveTo(0.95, 0.03);
      context.lineTo(1.12, -0.22);
      context.lineTo(1.2, 0.05);
      context.fill();
      context.restore();
      context.fillStyle = ink;
      context.beginPath();
      context.moveTo(-0.6, -0.42);
      context.quadraticCurveTo(0, -0.98, 0.72, -0.72);
      context.quadraticCurveTo(0.95, -0.5, 1.3, -0.46);
      context.quadraticCurveTo(1.55, -0.78, 1.88, -0.52);
      context.quadraticCurveTo(2.12, -0.2, 1.85, 0.06);
      context.lineTo(0.7, 0.18);
      context.lineTo(-0.6, 0.5);
      context.fill();
      context.fillStyle = belly;
      context.beginPath();
      for (const at of [1.68, 1.36, 1.08]) {
        context.moveTo(at - 0.1, 0.08);
        context.lineTo(at - 0.02, 0.36);
        context.lineTo(at + 0.12, 0.05);
      }
      // An eye with a heavy brow over it.
      context.moveTo(0.42, -0.42);
      context.lineTo(0.98, -0.32);
      context.quadraticCurveTo(0.68, -0.05, 0.42, -0.42);
      context.fill();
      context.fillStyle = ink;
      context.beginPath();
      context.arc(0.74, -0.29, 0.09, 0, TURN);
      context.fill();
      context.restore();
      context.strokeStyle = ink;
      context.lineWidth = Math.max(size * 0.08, 1.6);
      context.beginPath();
      for (const points of whiskers) {
        context.moveTo(points[0].x, points[0].y);
        for (let k = 1; k < points.length - 1; k++)
          context.quadraticCurveTo(
            points[k].x,
            points[k].y,
            (points[k].x + points[k + 1].x) / 2,
            (points[k].y + points[k + 1].y) / 2
          );
      }
      context.stroke();

      if (!pointer.inside) {
        const gone = links.every(
          ({ x, y }) =>
            x < -size * 3 ||
            y < -size * 3 ||
            x > width + size * 3 ||
            y > height + size * 3
        );
        if (gone && ball.at < 0.02 && !flames.length) {
          links = [];
          return false;
        }
        return;
      }
      return speed < 2 && still > 3.2 && !flames.length && breath <= 0
        ? false
        : undefined;
    },
  });
}
