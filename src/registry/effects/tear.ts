import { context2d, createStage } from "./stage";

export interface TearOptions {
  target?: HTMLElement;
  /** Stripes on whatever is behind the page. */
  colors?: string[];
  /** The torn edge. */
  paper?: string;
  /** Widest part of the rip, in pixels. */
  width?: number;
  /** Seconds before it has closed again. */
  life?: number;
}

/** Pixels between two teeth of the rip. */
const TOOTH = 13;

/** The pointer rips the page open, and the page heals behind it. */
export function tear({
  target,
  colors = ["#ff5436", "#ffb81f", "#2a4bff"],
  paper = "#ffffff",
  width = 96,
  life = 1.3,
}: TearOptions = {}) {
  type Tooth = {
    x: number;
    y: number;
    acrossX: number;
    acrossY: number;
    age: number;
    /** How far each edge strays: hole left, hole right, paper left, paper right. */
    rough: number[];
  };
  let rip: Tooth[] = [];
  let last = { x: 0, y: 0 };
  let was = false;

  /** Both edges of the rip as one closed shape. */
  const outline = (extra: number) => {
    const path = new Path2D();
    const edge = (side: 1 | -1, i: number) => {
      const tooth = rip[i];
      const open = Math.max(1 - tooth.age / life, 0);
      // Comes to a point at the pointer and swells just behind it.
      const swell = Math.min((rip.length - 1 - i) / 10, 1) ** 0.7;
      const half = (width / 2) * Math.sin((open * Math.PI) / 2) * swell;
      const at = side === 1 ? 0 : 1;
      const jag = tooth.rough[at] * Math.min(half * 0.5, 9);
      const rim = extra * (0.5 + tooth.rough[at + 2]) * Math.min(half / 10, 1);
      const out = Math.max(half + jag, 0) + rim;
      return [
        tooth.x + tooth.acrossX * out * side,
        tooth.y + tooth.acrossY * out * side,
      ] as const;
    };
    for (let i = 0; i < rip.length; i++) path.lineTo(...edge(1, i));
    for (let i = rip.length - 1; i >= 0; i--) path.lineTo(...edge(-1, i));
    path.closePath();
    return path;
  };

  return createStage({
    target,
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      if (pointer.inside && !was) {
        last = { x: pointer.x, y: pointer.y };
        rip = [];
      }
      was = pointer.inside;
      if (pointer.inside) {
        const dx = pointer.x - last.x;
        const dy = pointer.y - last.y;
        const away = Math.hypot(dx, dy);
        const teeth = Math.floor(away / TOOTH);
        for (let n = 1; n <= teeth; n++) {
          const before = rip[rip.length - 1];
          // Eases round corners so the edges do not cross.
          let acrossX = -dy / away + (before?.acrossX ?? 0) * 1.6;
          let acrossY = dx / away + (before?.acrossY ?? 0) * 1.6;
          const long = Math.hypot(acrossX, acrossY) || 1;
          acrossX /= long;
          acrossY /= long;
          rip.push({
            x: last.x + (dx / away) * TOOTH,
            y: last.y + (dy / away) * TOOTH,
            acrossX,
            acrossY,
            age: 0,
            rough: [
              Math.random() * 2 - 1,
              Math.random() * 2 - 1,
              Math.random(),
              Math.random(),
            ],
          });
          last = { x: rip[rip.length - 1].x, y: rip[rip.length - 1].y };
        }
      }
      for (const tooth of rip) tooth.age += dt;
      while (rip.length && rip[0].age > life) rip.shift();
      if (rip.length < 2) return rip.length ? undefined : false;

      context.lineJoin = "round";
      // The lifted paper leaves a hard little shadow on the page.
      const rim = outline(13);
      context.translate(3, 5);
      context.fillStyle = "rgb(0 0 0 / 0.22)";
      context.fill(rim);
      context.translate(-3, -5);
      context.fillStyle = paper;
      context.fill(rim);
      context.save();
      context.clip(outline(0));
      let left = stage.width;
      let top = stage.height;
      let right = 0;
      let bottom = 0;
      for (const { x, y } of rip) {
        left = Math.min(left, x - width);
        top = Math.min(top, y - width);
        right = Math.max(right, x + width);
        bottom = Math.max(bottom, y + width);
      }
      // Stripes stay where they are while the hole moves over them.
      const stripe = 22;
      const tall = bottom - top;
      const start = Math.floor((left + top) / stripe);
      const end = Math.ceil((right + bottom) / stripe);
      for (let n = start; n <= end; n++) {
        const x = n * stripe - top;
        context.fillStyle =
          colors[((n % colors.length) + colors.length) % colors.length];
        context.beginPath();
        context.moveTo(x, top);
        context.lineTo(x + stripe + 0.5, top);
        context.lineTo(x + stripe + 0.5 - tall, bottom);
        context.lineTo(x - tall, bottom);
        context.fill();
      }
      context.restore();
    },
  });
}
