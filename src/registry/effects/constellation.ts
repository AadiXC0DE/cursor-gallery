import { context2d, createStage, ease, spring } from "./stage";

export interface ConstellationOptions {
  target?: HTMLElement;
  /** The lines, and the stars they join. */
  color?: string;
  /** Stars nothing has reached yet. */
  dots?: string;
  /** Distance between stars, in pixels. */
  gap?: number;
  /** How close the pointer has to come before a figure draws itself. */
  radius?: number;
  /** Write each figure's name under it. */
  names?: boolean;
}

/** Name, then lines through points on a 100 by 100 square. */
const FIGURES: [string, number[][]][] = [
  [
    "The Kettle",
    [
      [28, 40, 30, 12, 60, 12, 63, 40],
      [20, 40, 68, 40, 76, 85, 11, 85, 20, 40],
      [73, 68, 98, 40],
    ],
  ],
  [
    "The Pointer",
    [[22, 2, 22, 80, 40, 63, 54, 95, 68, 88, 54, 58, 80, 56, 22, 2]],
  ],
  [
    "The Cat",
    [
      [20, 52, 18, 8, 38, 28, 62, 28, 82, 8, 80, 52, 66, 80, 34, 80, 20, 52],
      [50, 58, 99, 50],
      [50, 58, 1, 50],
    ],
  ],
  [
    "The Umbrella",
    [
      [50, 6, 80, 18, 96, 48, 4, 48, 20, 18, 50, 6],
      [50, 48, 50, 88, 38, 95, 29, 84],
    ],
  ],
  [
    "The Odd Sock",
    [[34, 4, 66, 4, 66, 48, 96, 72, 86, 94, 52, 90, 32, 62, 34, 4]],
  ],
  [
    "The Fish",
    [
      [
        2, 50, 28, 26, 58, 30, 78, 50, 98, 24, 94, 76, 78, 50, 58, 70, 28, 74,
        2, 50,
      ],
      [24, 46],
    ],
  ],
  ["The Teaspoon", [[6, 94, 56, 44, 62, 20, 82, 6, 95, 20, 80, 40, 56, 44]]],
];

/** Stars that join up into figures when the pointer comes near. */
export function constellation({
  target,
  color = "#ff9a7a",
  dots = "#cbb8ff",
  gap = 66,
  radius = 230,
  names = true,
}: ConstellationOptions = {}) {
  type Star = {
    x: number;
    y: number;
    size: number;
    turn: number;
    /** How far along its figure's line it sits. Loose stars have none. */
    at: number;
    pop: ReturnType<typeof spring>;
  };
  type Edge = { from: Star; to: Star; at: number; length: number };
  type Figure = {
    name: string;
    x: number;
    y: number;
    low: number;
    stars: Star[];
    edges: Edge[];
    total: number;
    drawn: number;
    /** Seconds it stays up after the pointer has gone. */
    stay: number;
  };
  let loose: Star[] = [];
  let figures: Figure[] = [];
  let shot: {
    x: number;
    y: number;
    ux: number;
    uy: number;
    age: number;
  } | null = null;
  let rest = 0;

  const chart = (width: number, height: number) => {
    // The same sky every time, however often the window changes.
    let seed = 7;
    const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const star = (x: number, y: number, size: number, at = 0): Star => ({
      x,
      y,
      size,
      turn: (random() - 0.5) * 0.7,
      at,
      pop: spring(),
    });
    figures = [];
    const across = Math.max(Math.round(width / (gap * 4.6)), 1);
    const down = Math.max(Math.round(height / (gap * 4)), 1);
    const cellX = width / across;
    const cellY = height / down;
    const scale = (Math.min(cellX, cellY) * 0.74) / 100;
    for (let i = 0; i < across * down; i++) {
      const row = Math.floor(i / across);
      const [name, lines] = FIGURES[(i + row * 3) % FIGURES.length];
      const x = ((i % across) + 0.5 + (random() - 0.5) * 0.16) * cellX;
      const y = (row + 0.47 + (random() - 0.5) * 0.1) * cellY;
      const lean = (random() - 0.5) * 0.34;
      const size = scale * (0.86 + random() * 0.2);
      const figure: Figure = {
        name,
        x,
        y,
        low: y,
        stars: [],
        edges: [],
        total: 0,
        drawn: 0,
        stay: 0,
      };
      const seen = new Map<string, Star>();
      for (const line of lines) {
        let last: Star | undefined;
        for (let n = 0; n < line.length; n += 2) {
          const key = `${line[n]},${line[n + 1]}`;
          const px = (line[n] - 50) * size;
          const py = (line[n + 1] - 50) * size;
          let here = seen.get(key);
          const atX = x + px * Math.cos(lean) - py * Math.sin(lean);
          const atY = y + px * Math.sin(lean) + py * Math.cos(lean);
          const length = last ? Math.hypot(atX - last.x, atY - last.y) : 0;
          if (!here) {
            here = star(
              atX,
              atY,
              0.1 + random() ** 2 * 0.7,
              figure.total + length
            );
            seen.set(key, here);
            figure.stars.push(here);
            figure.low = Math.max(figure.low, atY);
          }
          if (last)
            figure.edges.push({
              from: last,
              to: here,
              at: figure.total,
              length,
            });
          figure.total += length;
          last = here;
        }
      }
      figures.push(figure);
    }
    const spare = Math.min((width * height) / (gap * gap * 0.75), 500);
    loose = Array.from({ length: spare }, () =>
      star(random() * width, random() * height, random() ** 3 * 0.5)
    );
  };

  /** Four points, cut with straight sides. */
  const cut = (path: Path2D, { x, y, turn }: Star, size: number) => {
    for (let i = 0; i < 8; i++) {
      const angle = turn + (i / 8) * Math.PI * 2;
      const out = i % 2 ? size * 0.36 : size;
      if (i) path.lineTo(x + Math.cos(angle) * out, y + Math.sin(angle) * out);
      else path.moveTo(x + Math.cos(angle) * out, y + Math.sin(angle) * out);
    }
    path.closePath();
  };

  return createStage({
    target,
    resize: ({ width, height }) => chart(width, height),
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      const reach = radius * (pointer.down ? 2.4 : 1);
      const moved = Math.hypot(pointer.dx, pointer.dy);
      let busy = false;

      const quiet = new Path2D();
      const lit = new Path2D();
      const lines = new Path2D();
      const written: [string, number, number][] = [];
      for (const star of loose) cut(quiet, star, 2.2 + star.size * 7);

      for (const figure of figures) {
        const { total, edges, stars } = figure;
        const away = Math.hypot(figure.x - pointer.x, figure.y - pointer.y);
        const near = pointer.inside && away < reach;
        const goal = near ? total : 0;
        const before = figure.drawn;
        if (near)
          // Quick off the mark, then careful over the last few stars.
          figure.drawn = Math.min(
            figure.drawn + (total * 0.45 + (total - figure.drawn) * 4.5) * dt,
            total
          );
        else if (figure.stay > 0) figure.stay -= dt;
        else figure.drawn = Math.max(figure.drawn - total * 1.7 * dt, 0);
        if (near) figure.stay = 0.7;
        if (figure.drawn !== before || figure.drawn !== goal) busy = true;

        for (const { from, to, at, length } of edges) {
          const done = Math.min((figure.drawn - at) / length, 1);
          if (done <= 0) continue;
          // Lines stop short of the stars, the way they do on a chart.
          const shy = Math.min(10 / length, 0.3);
          const end = Math.min(done, 1 - shy);
          if (end <= shy) continue;
          lines.moveTo(
            from.x + (to.x - from.x) * shy,
            from.y + (to.y - from.y) * shy
          );
          lines.lineTo(
            from.x + (to.x - from.x) * end,
            from.y + (to.y - from.y) * end
          );
        }
        for (const star of stars) {
          const on = figure.drawn > 0 && figure.drawn >= star.at - 1 ? 1 : 0;
          star.pop.to(on, on ? 19 : 9, on ? 0.6 : 0, dt);
          if (Math.abs(star.pop.at - on) + Math.abs(star.pop.speed) > 0.02)
            busy = true;
          const size = 3 + star.size * 5 + star.pop.at * (2.5 + star.size * 5);
          cut(star.pop.at > 0.3 ? lit : quiet, star, Math.max(size, 1));
        }
        const letters = Math.floor(
          (figure.drawn / total - 0.55) * 2.23 * figure.name.length
        );
        if (names && letters > 0)
          written.push([
            figure.name.slice(0, letters),
            figure.x,
            figure.low + 24,
          ]);
      }

      // A hard flick knocks one loose.
      if (!shot && rest <= 0 && pointer.inside && moved / dt > 1500) {
        shot = {
          x: pointer.x,
          y: pointer.y,
          ux: pointer.dx / moved,
          uy: pointer.dy / moved,
          age: 0,
        };
        rest = 0.9;
      }
      rest -= dt;

      context.strokeStyle = color;
      context.lineWidth = 2.5;
      context.stroke(lines);
      context.fillStyle = dots;
      context.fill(quiet);
      context.fillStyle = color;
      context.fill(lit);
      context.font = "italic 800 14px system-ui, sans-serif";
      for (const [words, x, y] of written) {
        context.fillText(words, x - words.length * 3.6, y);
      }

      if (shot) {
        busy = true;
        shot.age += dt;
        const t = shot.age / 0.7;
        const speed = 1500 * (1 - ease(3, shot.age));
        shot.x += shot.ux * speed * dt;
        shot.y += shot.uy * speed * dt + 60 * t * dt;
        const long = 190 * Math.sin(Math.min(t, 1) * Math.PI);
        const { x, y, ux, uy } = shot;
        context.fillStyle = "#ffffff";
        context.beginPath();
        context.moveTo(x + ux * 9, y + uy * 9);
        context.lineTo(x - uy * 4, y + ux * 4);
        context.lineTo(x - ux * long, y - uy * long);
        context.lineTo(x + uy * 4, y - ux * 4);
        context.fill();
        if (t >= 1) shot = null;
      }
      return busy ? undefined : false;
    },
  });
}
