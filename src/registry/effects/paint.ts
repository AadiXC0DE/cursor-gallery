import { context2d, createStage, ease } from "./stage";

export interface PaintOptions {
  target?: HTMLElement;
  /** The brush takes the next one each time it is dipped. Press to dip. */
  colors?: string[];
  /** Width of the brush, in pixels. */
  width?: number;
  /** Seconds until a stroke has dried away. */
  life?: number;
}

interface Dab {
  x: number;
  y: number;
  /** Across the stroke. */
  nx: number;
  ny: number;
  /** Distance along the stroke. */
  at: number;
  age: number;
  /** How much paint was left on the brush, 0 to 1. */
  load: number;
}

const GAP = 8;
/** How far one brushful goes. */
const FULL = 1900;

/** Mix a #rrggbb colour toward black or white. */
const shade = (hex: string, by: number) =>
  `rgb(${[1, 3, 5].map((i) => {
    const value = parseInt(hex.slice(i, i + 2), 16);
    return Math.round(value + ((by > 0 ? 255 : 0) - value) * Math.abs(by));
  })})`;

/** The same number always gives the same noise, 0 to 1. */
const hash = (n: number) => {
  const wave = Math.sin(n * 127.1) * 43758.5453;
  return wave - Math.floor(wave);
};

/** A loaded brush. Bristles split and run out as the paint dries. */
export function paint({
  target,
  colors = ["#2a4bff", "#ff5436", "#1f7a4a"],
  width = 72,
  life = 3.2,
}: PaintOptions = {}) {
  type Stroke = { color: number; dabs: Dab[] };
  const count = Math.max(Math.min(Math.round(width / 1.8), 48), 8);
  const bristles = Array.from({ length: count }, (_, i) => ({
    across: ((i + 0.5 + (hash(i) - 0.5) * 0.8) / count) * 2 - 1,
    tone: Math.floor(hash(i + 50) ** 1.4 * 3),
    /** How far behind the others it touches down and lifts off. */
    late: hash(i + 90) * width * 0.45,
    seed: i * 71,
  }));
  const tones = colors.map((color) => [
    color,
    shade(color, -0.16),
    shade(color, 0.16),
  ]);

  let strokes: Stroke[] = [];
  let drawing: Stroke | undefined;
  let color = -1;
  let x = 0;
  let y = 0;
  let nx = 0;
  let ny = 1;
  let travelled = 0;

  const dip = () => {
    color = (color + 1) % colors.length;
    travelled = 0;
    drawing = { color, dabs: [] };
    strokes.push(drawing);
  };

  return createStage({
    target,
    press: () => {
      if (drawing) dip();
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);

      let busy = false;
      if (!pointer.inside) drawing = undefined;
      else {
        if (!drawing) {
          x = pointer.x;
          y = pointer.y;
          dip();
        }
        const beforeX = x;
        const beforeY = y;
        x += (pointer.x - x) * ease(20, dt);
        y += (pointer.y - y) * ease(20, dt);
        const moved = Math.hypot(x - beforeX, y - beforeY);
        busy = moved > 0.05;
        if (busy) {
          // The brush turns into the stroke instead of snapping round.
          const turn = 1 - Math.exp(-moved / (width * 0.3));
          nx += ((beforeY - y) / moved - nx) * turn;
          ny += ((x - beforeX) / moved - ny) * turn;
          const size = Math.hypot(nx, ny) || 1;
          nx /= size;
          ny /= size;
          const from = travelled;
          travelled += moved;
          const rush = Math.min(moved / dt / 6000, 0.2);
          for (
            let at = (Math.floor(from / GAP) + 1) * GAP;
            at <= travelled;
            at += GAP
          ) {
            const t = (at - from) / moved;
            drawing!.dabs.push({
              x: beforeX + (x - beforeX) * t,
              y: beforeY + (y - beforeY) * t,
              nx,
              ny,
              at,
              age: 0,
              load: 1 - (at / FULL) ** 2.4 - rush,
            });
          }
          if (travelled > FULL) dip();
        }
      }

      strokes = strokes.filter((stroke) => {
        for (const dab of stroke.dabs) dab.age += dt;
        const wet = stroke.dabs.findIndex(({ age }) => age < life);
        stroke.dabs.splice(0, wet < 0 ? stroke.dabs.length : wet);
        return stroke.dabs.length || stroke === drawing;
      });

      context.lineCap = "butt";
      context.lineJoin = "round";
      context.lineWidth = (width / count) * 1.7;
      for (const { color, dabs } of strokes) {
        if (!dabs.length) continue;
        busy = true;
        const end = dabs[dabs.length - 1].at;
        for (let tone = 0; tone < 3; tone++) {
          context.beginPath();
          for (const { across, late, seed, tone: own } of bristles) {
            if (own !== tone) continue;
            const half = (across * width) / 2;
            const edge = Math.abs(across) ** 3 * 0.16;
            let down = false;
            for (const dab of dabs) {
              // Long, slow noise makes the gaps run along the stroke.
              const place = dab.at / 58 + seed;
              const whole = Math.floor(place);
              const t = place - whole;
              const first = hash(whole);
              const grain =
                first + (hash(whole + 1) - first) * t * t * (3 - 2 * t);
              const dry = dab.age / life;
              const wet =
                dab.at > late &&
                dab.at < end - late * 0.5 + 1 &&
                dry ** 1.3 * 1.25 + (1 - dab.load) * 0.6 + edge <
                  0.42 + grain * 0.83;
              if (wet) {
                const px = dab.x + dab.nx * half;
                const py = dab.y + dab.ny * half;
                if (down) context.lineTo(px, py);
                else context.moveTo(px, py);
              }
              down = wet;
            }
          }
          context.strokeStyle = tones[color][tone];
          context.stroke();
        }
      }
      return busy ? undefined : false;
    },
  });
}
