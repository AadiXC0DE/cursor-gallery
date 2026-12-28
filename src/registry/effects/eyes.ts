import { boxOf, context2d, createStage, spring, type Stage } from "./stage";

export interface EyesOptions {
  target?: HTMLElement;
  /** The whites. */
  color?: string;
  /** Pupils and outlines. */
  ink?: string;
  /** How many pairs, if they fit. */
  pairs?: number;
  /** Width of the largest eye, in pixels. */
  size?: number;
}

type Eye = {
  x: number;
  y: number;
  radius: number;
  pupilX: ReturnType<typeof spring>;
  pupilY: ReturnType<typeof spring>;
  /** 1 is wide open, 0 is shut. */
  lid: ReturnType<typeof spring>;
};
type Pair = { eyes: Eye[]; tilt: number; blink: number };

/** Seconds of nothing before they nod off. */
const BEDTIME = 12;

/** Boxes of everything solid in the target, so no eye ends up behind it. */
function solids(stage: Stage, target: HTMLElement) {
  return [...target.querySelectorAll("*")]
    .slice(0, 300)
    .filter((element) => {
      if (stage.layer.contains(element)) return false;
      const { backgroundColor } = getComputedStyle(element);
      return (
        !/transparent|, 0\)$/.test(backgroundColor) ||
        [...element.childNodes].some(
          ({ nodeType, nodeValue }) =>
            nodeType === Node.TEXT_NODE && nodeValue?.trim()
        )
      );
    })
    .map((element) => boxOf(stage, element));
}

/** Googly eyes that all watch the pointer, and wince when it gets close. */
export function eyes({
  target,
  color = "#ffffff",
  ink = "#18181b",
  pairs = 13,
  size = 124,
}: EyesOptions = {}) {
  let all: Pair[] = [];
  let bored = 0;

  const scatter = (stage: Stage) => {
    const { width, height } = stage;
    const walls = target ? solids(stage, target) : [];
    // The same crowd every time, however often the window changes.
    let seed = 11;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const biggest = (size / 2) * Math.min(1, Math.min(width, height) / 520);
    const taken: { x: number; y: number; half: number; radius: number }[] = [];
    let missed = 0;
    all = [];
    for (let tries = 0; all.length < pairs && tries < 900; tries++) {
      // Large ones first, then smaller ones in the gaps between them.
      const wanted = 0.3 + 0.7 * (1 - all.length / pairs) ** 1.4;
      // Every miss makes the next try a little smaller, until it fits.
      const radius = biggest * Math.max(wanted * 0.985 ** missed, 0.2) + 3;
      const half = radius * 2;
      const x = half + 12 + random() * (width - half * 2 - 24);
      const y =
        height * 0.1 + radius + random() * (height * 0.9 - radius * 2 - 14);
      const near = taken.some(
        (other) =>
          Math.abs(other.x - x) < other.half + half + 14 &&
          Math.abs(other.y - y) < (other.radius + radius) * 1.25 + 14
      );
      const behind = walls.some(
        (wall) =>
          x + half > wall.x - 6 &&
          x - half < wall.x + wall.width + 6 &&
          y + radius * 1.2 > wall.y - 6 &&
          y - radius * 1.2 < wall.y + wall.height + 6
      );
      if (near || behind) {
        missed++;
        continue;
      }
      missed = 0;
      taken.push({ x, y, half, radius });
      const tilt = (random() - 0.5) * 0.5;
      // Never quite a matching pair.
      const odd = 0.78 + random() * 0.22;
      const left = random() < 0.5 ? odd : 1;
      const right = left === 1 ? odd : 1;
      const eye = (scale: number, side: number): Eye => ({
        x: x + Math.cos(tilt) * side * radius * 0.94,
        y: y + Math.sin(tilt) * side * radius * 0.94,
        radius: radius * scale,
        pupilX: spring(),
        pupilY: spring(),
        lid: spring(1),
      });
      all.push({
        eyes: [eye(left, -1), eye(right, 1)],
        tilt,
        blink: random() * 5,
      });
    }
  };

  return createStage({
    target,
    resize: scatter,
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      bored = pointer.dx || pointer.dy || pointer.down ? 0 : bored + dt;
      const asleep = pointer.inside && bored > BEDTIME;
      let restless = 0;

      for (const { eyes, tilt, blink } of all)
        for (const eye of eyes) {
          const { radius, pupilX, pupilY, lid } = eye;
          const dx = pointer.x - eye.x;
          const dy = pointer.y - eye.y;
          const away = Math.hypot(dx, dy) || 1;
          const room = radius * 0.46;
          // Full travel from close by, so a pointer in between crosses them.
          const look = pointer.inside
            ? (Math.min(away / radius, 1) * room) / away
            : 0;
          pupilX.to(dx * look, 21, 0.48, dt);
          pupilY.to(dy * look, 21, 0.48, dt);
          // Loose pupils swing, but not through the rim.
          const swung = Math.hypot(pupilX.at, pupilY.at);
          if (swung > room) {
            pupilX.at *= room / swung;
            pupilY.at *= room / swung;
          }

          const poked = pointer.inside && away < radius * 0.8;
          let open = poked ? 0.16 : pointer.down ? 1.16 : 1;
          if (blink < 0 || asleep) open = 0.05;
          lid.to(open, open < 1 ? 46 : 26, open < 1 ? 0 : 0.3, dt);
          restless = Math.max(
            restless,
            Math.abs(pupilX.speed) + Math.abs(pupilY.speed),
            Math.abs(lid.at - open) * 50,
            Math.abs(lid.speed) * 10
          );

          const tall = Math.max(lid.at, 0.03);
          context.save();
          context.translate(eye.x, eye.y);
          context.rotate(tilt);
          context.beginPath();
          // Shut eyes spread a little, so a blink looks soft.
          const wide = radius * (1 + (1 - Math.min(tall, 1)) * 0.08);
          context.ellipse(0, 0, wide, radius * tall, 0, 0, Math.PI * 2);
          context.fillStyle = color;
          context.fill();
          context.lineWidth = Math.max(radius * 0.1, 2.5);
          context.strokeStyle = ink;
          context.stroke();
          if (tall > 0.1) {
            context.scale(1, Math.min(tall, 1));
            context.rotate(-tilt);
            context.beginPath();
            const pupil = radius * (pointer.down ? 0.36 : 0.47);
            context.arc(pupilX.at, pupilY.at, pupil, 0, Math.PI * 2);
            context.fillStyle = ink;
            context.fill();
            context.beginPath();
            context.arc(
              pupilX.at - pupil * 0.34,
              pupilY.at - pupil * 0.36,
              pupil * 0.25,
              0,
              Math.PI * 2
            );
            context.fillStyle = color;
            context.fill();
          }
          context.restore();
        }

      for (const pair of all) {
        pair.blink -= dt;
        // Shut for a moment, and now and then twice in a row.
        if (pair.blink < -0.11)
          pair.blink = Math.random() < 0.2 ? 0.16 : 1.5 + Math.random() * 6;
        if (!pointer.inside) pair.blink = Math.max(pair.blink, 0.5);
      }
      return (pointer.inside && !asleep) || restless > 0.5 ? undefined : false;
    },
  });
}
