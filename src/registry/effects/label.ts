import { context2d, createStage, ease, spring } from "./stage";

export interface LabelOptions {
  target?: HTMLElement;
  /** Shown where nothing sets data-cursor. Empty leaves only the dot. */
  text?: string;
  color?: string;
  /** The words, and the eyelet that marks the spot that clicks. */
  ink?: string;
  /** Size of the words, in pixels. */
  size?: number;
  /** How far it swings with speed, 0 to 1. */
  tilt?: number;
}

/** A tag pinned to the pointer. It reads data-cursor="..." off the page. */
export function label({
  target,
  text = "View",
  color = "#ff5436",
  ink = "#18181b",
  size = 34,
  tilt = 0.5,
}: LabelOptions = {}) {
  const open = spring(0);
  const dot = spring(0);
  const angle = spring(0);
  let vx = 0;
  let vy = 0;
  /** What the tag says now, and which way it hangs. */
  let words = "";
  let side = 1;
  let family = "sans-serif";

  return createStage({
    target,
    hideCursor: true,
    front: true,
    ignoreReducedMotion: true,
    resize({ layer }) {
      family = getComputedStyle(layer).fontFamily;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      context.font = `800 ${size}px ${family}`;

      const tagged = pointer.over?.closest("[data-cursor]");
      const next = tagged?.getAttribute("data-cursor") ?? text;
      const half = size * 0.95;
      const lengthOf = (of: string) =>
        half * 2.05 + context.measureText(of).width;
      const room = stage.width - pointer.x;
      const need = lengthOf(next) + half;
      // Hang left where the right has no room, and not back until it has plenty.
      let turn = side;
      if (side > 0 && room < need && pointer.x > need) turn = -1;
      if (side < 0 && (room > need * 1.4 || pointer.x < need)) turn = 1;

      // Changing the words or the side means rolling up first.
      const stale = next !== words || turn !== side;
      if (stale && open.at < 0.06) {
        words = next;
        side = turn;
      }
      const goal =
        pointer.inside && words && next === words && turn === side ? 1 : 0;
      open.to(goal, goal ? 17 : 30, goal ? 0.36 : 0, dt);
      dot.to(
        pointer.inside ? (pointer.down ? 0.72 : 1) : 0,
        28,
        pointer.inside ? 0.3 : 0,
        dt
      );

      vx += (pointer.dx / dt - vx) * ease(14, dt);
      vy += (pointer.dy / dt - vy) * ease(14, dt);
      // The loose end drags behind, the way a tag on a string would.
      const lean = tilt * (vx * 0.0007 - vy * 0.0016 * side);
      const swing = Math.min(Math.max(lean, -0.75), 0.75);
      angle.to(swing, 15, 0.55, dt);

      const roll = Math.max(open.at, 0);
      const pop = Math.max(dot.at, 0);
      const tall = half * pop * (0.42 + 0.58 * Math.min(roll * 1.6, 1));
      const long = Math.max((lengthOf(words) - half) * roll * pop, tall);
      context.save();
      context.translate(pointer.x, pointer.y);
      context.rotate(angle.at);
      context.beginPath();
      // A luggage tag: square at the loose end, corners cut at the eyelet.
      const cut = tall * 0.3;
      context.moveTo(-side * tall, -cut);
      context.lineTo(-side * cut, -tall);
      context.lineTo(side * long, -tall);
      context.lineTo(side * long, tall);
      context.lineTo(-side * cut, tall);
      context.lineTo(-side * tall, cut);
      context.closePath();
      context.fillStyle = color;
      context.fill();
      context.clip();
      context.fillStyle = ink;
      context.beginPath();
      context.arc(0, 0, half * 0.2 * pop, 0, Math.PI * 2);
      context.fill();
      if (roll > 0.05) {
        // The words ride the end of the tag as it unrolls, past the eyelet.
        context.beginPath();
        context.rect(side * half * 0.5, -half * 2, side * long * 2, half * 4);
        context.clip();
        context.textAlign = side > 0 ? "right" : "left";
        context.textBaseline = "alphabetic";
        context.fillText(words, side * (long - half * 0.62), size * 0.35);
      }
      context.restore();

      const moving =
        stale ||
        Math.abs(open.at - goal) > 0.001 ||
        Math.abs(open.speed) + Math.abs(dot.speed) > 0.01 ||
        Math.abs(angle.at) + Math.abs(angle.speed) > 0.002 ||
        Math.abs(vx) + Math.abs(vy) > 1;
      return moving ? undefined : false;
    },
  });
}
