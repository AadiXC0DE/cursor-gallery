import { context2d, createStage, type Stage } from "./stage";

export interface SnakeOptions {
  target?: HTMLElement;
  color?: string;
  /** The dots it eats. */
  food?: string;
  /** Side of one square, in pixels. */
  cell?: number;
  /** Squares per second. */
  speed?: number;
}

type Cell = [column: number, row: number];
const START = 14;
const LONGEST = 60;
const DOTS = 7;
const WAYS: Cell[] = [
  [1, 0],
  [0, 1],
  [-1, 0],
  [0, -1],
];

const same = (a: Cell, b: Cell) => a[0] === b[0] && a[1] === b[1];
const steps = (a: Cell, b: Cell) =>
  Math.abs(a[0] - b[0]) + Math.abs(a[1] - b[1]);

/** The phone classic. It chases the pointer and eats what it passes. */
export function snake({
  target,
  color = "#f6e45a",
  food = "#ff9a7a",
  cell = 26,
  speed = 15,
}: SnakeOptions = {}) {
  let columns = 0;
  let rows = 0;
  let body: Cell[] = [];
  let dots: Cell[] = [];
  let way = 0;
  let size = START;
  let wait = 0;
  let alone = 0;
  /** Squares bitten off. They blink out. */
  let lost: { at: Cell; left: number }[] = [];

  const scatter = () => {
    for (let tries = 0; dots.length < DOTS && tries < 60; tries++) {
      const at: Cell = [
        1 + Math.floor(Math.random() * (columns - 2)),
        1 + Math.floor(Math.random() * (rows - 2)),
      ];
      if (![...body, ...dots].some((taken) => same(taken, at))) dots.push(at);
    }
  };

  const step = (goal: Cell) => {
    const head = body[0];
    // A dot close by is worth a detour. So is any dot once it has caught up.
    const caught = steps(head, goal) < 4;
    const snack = dots
      .filter((dot) => caught || steps(head, dot) < 6)
      .sort((a, b) => steps(head, a) - steps(head, b))[0];
    const aim = snack ?? goal;

    let least = Infinity;
    let best = (way + 2) % 4;
    for (const turn of [0, 1, 3]) {
      const next = (way + turn) % 4;
      const at: Cell = [head[0] + WAYS[next][0], head[1] + WAYS[next][1]];
      if (at[0] < 0 || at[1] < 0 || at[0] >= columns || at[1] >= rows) continue;
      const bite = body.some((part) => same(part, at));
      const cost = steps(at, aim) + (turn ? 0.5 : 0) + (bite ? 1000 : 0);
      if (cost >= least) continue;
      least = cost;
      best = next;
    }
    way = best;
    const next: Cell = [head[0] + WAYS[way][0], head[1] + WAYS[way][1]];

    const bitten = body.findIndex((part) => same(part, next));
    if (bitten > 0) {
      lost = body
        .splice(bitten)
        .map((at, i) => ({ at, left: 0.35 + i * 0.03 }));
      size = Math.max(body.length + 1, START);
    }
    body.unshift(next);
    const eaten = dots.findIndex((dot) => same(dot, next));
    if (eaten >= 0) {
      dots.splice(eaten, 1);
      size = Math.min(size + 3, LONGEST);
      scatter();
    }
    body.length = Math.min(body.length, size);
  };

  const draw = (stage: Stage) => {
    const context = context2d(stage);
    context.clearRect(0, 0, stage.width, stage.height);
    const gap = Math.max(Math.round(cell / 11), 1);
    const side = cell - gap;

    // Dots are four small squares in a plus, the way the phone drew them.
    context.fillStyle = food;
    const unit = Math.max(Math.round(cell / 4), 1);
    const inset = Math.round((side - unit * 3) / 2);
    for (const [c, r] of dots)
      for (const [x, y] of WAYS)
        context.fillRect(
          c * cell + inset + (x + 1) * unit,
          r * cell + inset + (y + 1) * unit,
          unit,
          unit
        );

    context.fillStyle = color;
    for (const { at, left } of lost)
      if (Math.floor(left * 14) % 2 === 0)
        context.fillRect(at[0] * cell, at[1] * cell, side, side);
    body.forEach(([c, r], i) => {
      // Reach across the gap to the square in front, so it reads as one body.
      const [toC, toR] = body[i - 1] ?? [c, r];
      context.fillRect(
        Math.min(c, toC) * cell,
        Math.min(r, toR) * cell,
        side + (c === toC ? 0 : cell),
        side + (r === toR ? 0 : cell)
      );
    });

    if (!body.length) return;
    // Eyes are holes, so they show whatever is behind the snake.
    const eye = Math.max(Math.round(cell / 6), 2);
    const [fx, fy] = WAYS[way];
    const place = (at: number, off: number) =>
      Math.round(at * cell + side / 2 + off * cell - eye / 2);
    for (const across of [-0.22, 0.22])
      context.clearRect(
        place(body[0][0], fx * 0.16 - fy * across),
        place(body[0][1], fy * 0.16 + fx * across),
        eye,
        eye
      );
  };

  return createStage({
    target,
    resize({ width, height }) {
      const wide = Math.max(Math.floor(width / cell), 4);
      const high = Math.max(Math.floor(height / cell), 4);
      if (wide === columns && high === rows) return;
      columns = wide;
      rows = high;
      body = [];
      dots = [];
    },
    frame(stage, dt) {
      const { pointer } = stage;
      const goal: Cell = [
        Math.min(Math.max(Math.floor(pointer.x / cell), 0), columns - 1),
        Math.min(Math.max(Math.floor(pointer.y / cell), 0), rows - 1),
      ];
      if (!body.length) {
        if (!pointer.inside) return false;
        body = [goal];
        size = START;
        scatter();
      }
      const watched = pointer.inside && (pointer.dx || pointer.dy);
      alone = watched ? 0 : alone + dt;
      wait += dt;
      for (; wait >= 1 / speed; wait -= 1 / speed) step(goal);
      lost = lost.filter((part) => (part.left -= dt) > 0);
      draw(stage);
      // Left by itself it plays on for a moment, then waits.
      return alone > 8 ? false : undefined;
    },
  });
}
