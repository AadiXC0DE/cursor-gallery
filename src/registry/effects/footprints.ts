import { context2d, createStage, ease } from "./stage";

export interface FootprintsOptions {
  target?: HTMLElement;
  color?: string;
  /** What is walking. */
  feet?: "person" | "cat" | "hen";
  /** Length of a foot, in pixels. */
  size?: number;
  /** Seconds before a print starts to go. */
  life?: number;
}

const oval = (
  path: Path2D,
  x: number,
  y: number,
  w: number,
  h: number,
  a = 0
) => {
  path.moveTo(x + w * Math.cos(a), y + w * Math.sin(a));
  path.ellipse(x, y, w, h, a, 0, Math.PI * 2);
};
/** Left feet, one unit long, toes toward -y. Right ones are mirrored. */
const SHAPES = {
  person() {
    const path = new Path2D();
    path.moveTo(-0.17, -0.12);
    path.bezierCurveTo(-0.2, -0.32, 0.17, -0.36, 0.18, -0.14);
    path.bezierCurveTo(0.19, 0.04, 0.09, 0.1, 0.13, 0.3);
    path.bezierCurveTo(0.17, 0.52, -0.1, 0.55, -0.11, 0.33);
    path.bezierCurveTo(-0.11, 0.16, -0.14, 0.06, -0.17, -0.12);
    oval(path, 0.13, -0.41, 0.075, 0.1);
    oval(path, 0.005, -0.42, 0.05, 0.065);
    oval(path, -0.09, -0.385, 0.043, 0.055, -0.2);
    oval(path, -0.165, -0.325, 0.038, 0.048, -0.3);
    oval(path, -0.215, -0.25, 0.033, 0.042, -0.4);
    return path;
  },
  cat() {
    const path = new Path2D();
    path.moveTo(0, -0.02);
    path.bezierCurveTo(0.16, -0.02, 0.32, 0.2, 0.22, 0.31);
    path.bezierCurveTo(0.14, 0.4, 0.08, 0.32, 0, 0.32);
    path.bezierCurveTo(-0.08, 0.32, -0.14, 0.4, -0.22, 0.31);
    path.bezierCurveTo(-0.32, 0.2, -0.16, -0.02, 0, -0.02);
    oval(path, -0.3, -0.03, 0.085, 0.12, -0.45);
    oval(path, -0.11, -0.22, 0.09, 0.13, -0.12);
    oval(path, 0.11, -0.22, 0.09, 0.13, 0.12);
    oval(path, 0.3, -0.03, 0.085, 0.12, 0.45);
    return path;
  },
  hen() {
    const path = new Path2D();
    for (const angle of [-0.75, 0, 0.75, Math.PI]) {
      const long = angle > 3 ? 0.26 : 0.5;
      const x = Math.sin(angle);
      const y = -Math.cos(angle);
      path.moveTo(-y * 0.05, 0.12 + x * 0.05);
      path.lineTo(x * long, 0.12 + y * long);
      path.lineTo(y * 0.05, 0.12 - x * 0.05);
      path.closePath();
    }
    oval(path, 0, 0.12, 0.075, 0.075);
    return path;
  },
};

/** Somebody you cannot see walks after the pointer and leaves prints. */
export function footprints({
  target,
  color = "#18181b",
  feet = "person",
  size = 58,
  life = 2.4,
}: FootprintsOptions = {}) {
  type Print = {
    x: number;
    y: number;
    angle: number;
    side: number;
    age: number;
  };
  const shape = (SHAPES[feet] ?? SHAPES.person)();
  const stride = size * 0.84;
  const prints: Print[] = [];
  const walker = { x: 0, y: 0, angle: 0 };
  let here = false;
  let since = 0;
  let side = 1;
  let together = true;

  const stamp = () => {
    side = -side;
    since = 0;
    const out = side * size * 0.27;
    prints.push({
      x: walker.x + Math.cos(walker.angle) * out,
      y: walker.y + Math.sin(walker.angle) * out,
      angle: walker.angle + side * 0.12,
      side,
      age: 0,
    });
    if (prints.length > 160) prints.shift();
  };

  return createStage({
    target,
    press() {
      // A jump, both feet at once.
      if (!here) return;
      stamp();
      stamp();
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (pointer.inside && !here) {
        walker.x = pointer.x;
        walker.y = pointer.y;
        since = 0;
        here = true;
      }
      if (!pointer.inside) here = false;

      let walking = false;
      if (here) {
        const dx = pointer.x - walker.x;
        const dy = pointer.y - walker.y;
        const away = Math.hypot(dx, dy);
        walking = away > size * 0.55;
        if (walking) {
          together = false;
          const heading = Math.atan2(dx, -dy);
          const off = Math.atan2(
            Math.sin(heading - walker.angle),
            Math.cos(heading - walker.angle)
          );
          walker.angle += off * ease(14, dt);
          let left = Math.min((away - size * 0.5) * ease(9, dt), away);
          // Long moves put down more than one foot in a frame.
          while (left > 0) {
            const go = Math.min(left, stride - since);
            walker.x += (dx / away) * go;
            walker.y += (dy / away) * go;
            since += go;
            left -= go;
            if (since >= stride - 0.01) stamp();
          }
        } else if (!together) {
          // Feet together at the end.
          together = true;
          stamp();
        }
      }

      while (prints.length && prints[0].age > life + 0.5) prints.shift();
      context.fillStyle = color;
      for (const print of prints) {
        print.age += dt;
        const land = Math.min(print.age / 0.1, 1);
        const gone = Math.max((print.age - life) / 0.5, 0);
        const scale = size * (1.25 - 0.25 * land) * (1 - gone * gone);
        if (scale <= 0) continue;
        context.save();
        context.translate(print.x, print.y);
        context.rotate(print.angle);
        context.scale(-print.side * scale, scale);
        context.fill(shape);
        context.restore();
      }
      return walking || prints.length ? undefined : false;
    },
  });
}
