import { context2d, createStage, ease, spring } from "./stage";

export interface DucklingsOptions {
  target?: HTMLElement;
  color?: string;
  /** Beaks and feet. */
  beak?: string;
  /** Outlines and eyes. */
  ink?: string;
  /** How many follow. */
  count?: number;
  /** Height of one, in pixels. */
  size?: number;
}

/** Where each one waits around the pointer, in duckling heights. */
const SPOTS = Array.from({ length: 16 }, (_, i) => {
  const angle = 2.7 + i * 2.4;
  const reach = 0.7 + 0.36 * Math.sqrt(i);
  return { x: Math.cos(angle) * reach * 1.15, y: Math.sin(angle) * reach };
});
/** Outline width, in duckling heights. */
const LINE = 0.055;

/** Ducklings that walk after the pointer in single file. */
export function ducklings({
  target,
  color = "#ffd83a",
  beak = "#ff7a1f",
  ink = "#18181b",
  count = 6,
  size = 62,
}: DucklingsOptions = {}) {
  type Duck = {
    x: number;
    y: number;
    pace: number;
    /** How far through a step it is, and how much it is walking at all. */
    step: number;
    walk: number;
    way: number;
    body: ReturnType<typeof spring>;
    look: ReturnType<typeof spring>;
    glance: number;
    wait: number;
    hop: number;
    rise: number;
    /** Seconds left face down, and how far over it has gone. */
    down: number;
    tumble: ReturnType<typeof spring>;
  };
  let ducks: Duck[] = [];
  let still = 0;
  let shown = 0;
  /** Seconds of hurrying before somebody trips. */
  let luck = 0.8;

  /** Drawn one unit tall with its feet at 0, 0, then scaled up. */
  const draw = (context: CanvasRenderingContext2D, duck: Duck) => {
    const swing = Math.sin(duck.step) * duck.walk;
    const lift = Math.abs(Math.cos(duck.step)) * duck.walk * 0.05 + duck.hop;
    const face = duck.body.at;
    const look = duck.look.at;
    context.save();
    context.translate(duck.x, duck.y);
    context.scale(size * shown, size * shown);
    context.lineCap = context.lineJoin = "round";

    // Flat shade under the feet keeps it on the ground.
    context.fillStyle = "rgb(0 0 0 / 0.14)";
    context.beginPath();
    context.ellipse(0, 0.01, 0.34, 0.07, 0, 0, Math.PI * 2);
    context.fill();

    for (const side of [-1, 1]) {
      const stride = side * swing;
      const footX = (0.03 + side * 0.09 + stride * 0.13) * face;
      const raised = Math.max(side * Math.cos(duck.step), 0) * duck.walk;
      const footY = -raised * 0.09 - duck.hop;
      const leg = new Path2D();
      leg.moveTo(side * 0.09 * face, -0.24 - lift);
      leg.lineTo(footX, footY - 0.02);
      leg.lineTo(footX + 0.12 * face, footY - 0.01);
      context.strokeStyle = ink;
      context.lineWidth = 0.075 + LINE * 1.5;
      context.stroke(leg);
      context.strokeStyle = beak;
      context.lineWidth = 0.075;
      context.stroke(leg);
    }

    // Tripped: over the front of its own feet.
    context.rotate(duck.tumble.at * 1.45 * duck.body.at);
    context.translate(0, -0.14 - lift + duck.tumble.at * 0.1);
    context.rotate(swing * 0.15);
    // The body turns with `face`, so every x in it is multiplied by that.
    const f = face;
    const torso = new Path2D();
    torso.moveTo(-0.47 * f, -0.36);
    torso.bezierCurveTo(-0.5 * f, -0.02, -0.26 * f, 0.03, 0.04 * f, 0.02);
    torso.bezierCurveTo(0.36 * f, 0.02, 0.42 * f, -0.22, 0.32 * f, -0.38);
    torso.bezierCurveTo(0.1 * f, -0.42, -0.16 * f, -0.2, -0.47 * f, -0.36);
    torso.closePath();
    // The head turns on its own, with `look`.
    const x = 0.17 * face + 0.05 * look;
    const y = -0.55;
    const l = look;
    const head = new Path2D();
    head.arc(x, y, 0.245, 0, Math.PI * 2);
    const bill = new Path2D();
    bill.moveTo(x + 0.19 * l, y - 0.06);
    bill.quadraticCurveTo(x + 0.33 * l, y - 0.05, x + 0.42 * l, y + 0.045);
    bill.quadraticCurveTo(x + 0.3 * l, y + 0.13, x + 0.17 * l, y + 0.1);
    bill.closePath();
    const tuft = new Path2D();
    tuft.moveTo(x - 0.02 * l, y - 0.22);
    tuft.quadraticCurveTo(x - 0.03 * l, y - 0.33, x - 0.13 * l, y - 0.34);

    // All the outlines first, so the parts read as one body.
    context.strokeStyle = ink;
    context.lineWidth = LINE * 2;
    for (const part of [tuft, torso, head, bill]) context.stroke(part);
    context.fillStyle = color;
    context.fill(torso);
    context.fill(head);
    context.fillStyle = beak;
    context.fill(bill);

    context.lineWidth = LINE;
    context.beginPath();
    context.moveTo(-0.24 * f, -0.23);
    context.quadraticCurveTo(-0.14 * f, -0.04, 0.09 * f, -0.17);
    context.stroke();
    context.fillStyle = ink;
    context.beginPath();
    context.arc(x + 0.09 * l, y - 0.05, 0.043, 0, Math.PI * 2);
    context.fill();
    context.restore();
  };

  return createStage({
    target,
    press() {
      // Everybody jumps.
      ducks.forEach((duck, i) => {
        if (!duck.hop) duck.rise = 2.4 + (i % 3) * 0.3;
      });
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (!ducks.length) {
        if (!pointer.inside) return false;
        ducks = Array.from({ length: count }, (_, i) => ({
          x: pointer.x - (i + 1) * size * 0.7,
          y: pointer.y + size * 0.6,
          pace: 0,
          step: i * 1.3,
          walk: 0,
          way: 1,
          body: spring(1),
          look: spring(1),
          glance: 1,
          wait: 0,
          hop: 0,
          rise: 0,
          down: 0,
          tumble: spring(0),
        }));
      }
      shown += ((pointer.inside ? 1 : 0) - shown) * ease(9, dt);
      still = pointer.dx || pointer.dy ? 0 : still + dt;
      const settled = still > 0.35;

      let busy = Math.abs((pointer.inside ? 1 : 0) - shown) > 0.01;
      ducks.forEach((duck, i) => {
        const ahead = ducks[i - 1];
        // In line behind the one in front, or in a huddle once it stops.
        const spot = SPOTS[i % SPOTS.length];
        let goalX = ahead ? ahead.x : pointer.x;
        let goalY = ahead ? ahead.y : pointer.y + size * 0.45;
        if (settled) {
          goalX = pointer.x + spot.x * size;
          goalY = pointer.y + (spot.y + 0.4) * size;
        }
        const dx = goalX - duck.x;
        const dy = goalY - duck.y;
        const away = Math.hypot(dx, dy) || 1;
        const gap = settled ? 0 : size * (ahead ? 0.92 : 0.75);
        const left = Math.max(away - gap, 0);
        // Short legs: they hurry when they fall behind, but only so much.
        const pace =
          left > 1.5
            ? Math.min(left * (settled ? 4 : 7) + 14, size * 13, left / dt)
            : 0;
        if (i && pace > size * 3) {
          luck -= dt / count;
          if (luck < 0 && !duck.hop && duck.down <= 0) {
            luck = 1.5 + Math.random() * 3;
            duck.down = 0.55;
          }
        }
        if (duck.down > 0) {
          duck.down -= dt;
          // Up again with a hop, and a lot of catching up to do.
          if (duck.down <= 0) duck.rise = 2.2;
        }
        duck.tumble.to(duck.down > 0 ? 1 : 0, 22, 0.35, dt);
        duck.pace +=
          ((duck.down > 0 ? 0 : pace) - duck.pace) *
          ease(duck.down > 0 ? 9 : 14, dt);
        const travel = Math.min(duck.pace * dt, left);
        duck.x += (dx / away) * travel;
        duck.y += (dy / away) * travel;
        const walking = duck.pace > 6;
        duck.walk += ((walking ? 1 : 0) - duck.walk) * ease(12, dt);
        duck.step +=
          (Math.min((duck.pace / size) * 5, 26) + duck.walk * 3) * dt;
        if (walking && Math.abs(dx) > size * 0.12) duck.way = Math.sign(dx);

        // Standing around, each looks about in its own time.
        duck.wait -= dt;
        if (duck.wait < 0) {
          duck.wait = 0.5 + Math.random() * 1.8;
          duck.glance = Math.random() < 0.5 ? -1 : 1;
        }
        duck.body.to(duck.way, 20, 0.1, dt);
        duck.look.to(walking ? duck.way : duck.glance, 20, 0.2, dt);
        if (duck.rise || duck.hop) {
          duck.rise -= 13 * dt;
          duck.hop = Math.max(duck.hop + duck.rise * dt, 0);
          if (!duck.hop) duck.rise = 0;
        }
        busy ||=
          duck.down > 0 ||
          Math.abs(duck.tumble.at) > 0.01 ||
          walking ||
          duck.walk > 0.02 ||
          duck.hop > 0;
      });
      // Shoulder room.
      for (let i = 0; i < ducks.length; i++)
        for (let j = i + 1; j < ducks.length; j++) {
          const dx = ducks[j].x - ducks[i].x;
          const dy = (ducks[j].y - ducks[i].y) * 1.5;
          const near = Math.hypot(dx, dy) || 1;
          const push = Math.max(size * 0.72 - near, 0) * ease(9, dt) * 0.5;
          ducks[i].x -= (dx / near) * push;
          ducks[i].y -= (dy / near) * push;
          ducks[j].x += (dx / near) * push;
          ducks[j].y += (dy / near) * push;
        }

      if (shown > 0.02)
        for (const duck of [...ducks].sort((a, b) => a.y - b.y))
          draw(context, duck);
      if (!pointer.inside) {
        if (busy) return;
        ducks = [];
        return false;
      }
      // They stop looking around when nobody has moved for a while.
      return busy || still < 12 ? undefined : false;
    },
  });
}
