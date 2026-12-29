import type { Actor, Does } from "@/components/site/scene";

/**
 * Ways to fill a block with a handful of drawings. All of them run off the
 * edges on purpose, and always come out the same for the same drawings.
 */

/** The same "random" numbers every time, so the server and browser agree. */
function dice(seed: string) {
  let value = 2166136261;
  for (let i = 0; i < seed.length; i++)
    value = Math.imul(value ^ seed.charCodeAt(i), 16777619);
  return () => {
    value = Math.imul(value ^ (value >>> 15), 2246822519);
    value = Math.imul(value ^ (value >>> 13), 3266489917);
    value ^= value >>> 16;
    return (value >>> 0) / 4294967296;
  };
}

const round = (value: number) => Math.round(value * 10) / 10;

/** Bricks, edge to edge. Good for things that turn to look. */
export function wall(
  arts: string[],
  {
    cols = 8,
    rows = 3,
    size = 17,
    turn = 0,
    does = "look" as Does,
    by = 1,
  } = {}
): Actor[] {
  return Array.from({ length: rows * (cols + 1) }, (_, i) => {
    const row = Math.floor(i / (cols + 1));
    const col = i % (cols + 1);
    return {
      art: arts[(i + row * 2) % arts.length],
      x: round(((col + (row % 2) * 0.5) / cols) * 100),
      y: round(((row + 0.5) / rows) * 100),
      size,
      turn,
      does,
      by,
    };
  });
}

/** One big in the middle, the rest in a circle around it. */
export function ring(arts: string[], count = 12): Actor[] {
  const [first, ...rest] = arts;
  const others = rest.length ? rest : arts;
  return [
    ...Array.from({ length: count }, (_, i): Actor => {
      const angle = (i / count) * Math.PI * 2 - Math.PI / 2;
      return {
        art: others[i % others.length],
        x: round(50 + Math.cos(angle) * 41),
        y: round(50 + Math.sin(angle) * 43),
        size: 15,
        does: "look",
      };
    }),
    { art: first, x: 50, y: 50, size: 48, does: "follow", by: 0.06 },
  ];
}

/** Packed in loosely, and easily startled. */
export function crowd(
  arts: string[],
  { cols = 7, rows = 3, size = 21, does = "flee" as Does, by = 1 } = {}
): Actor[] {
  const roll = dice(arts.join());
  return Array.from({ length: cols * rows }, (_, i) => ({
    art: arts[i % arts.length],
    x: round((((i % cols) + 0.5 + (roll() - 0.5) * 0.6) / cols) * 100),
    y: round(
      ((Math.floor(i / cols) + 0.5 + (roll() - 0.5) * 0.6) / rows) * 100
    ),
    size: round(size * (0.75 + roll() * 0.6)),
    turn: round((roll() - 0.5) * 50),
    does,
    by,
  }));
}

/** Three rows that slide past each other. */
export function lanes(arts: string[], size = 27): Actor[] {
  return [0, 1, 2].flatMap((row) =>
    Array.from(
      { length: 9 },
      (_, i): Actor => ({
        art: arts[(i + row * 3) % arts.length],
        x: round(i * 17 - 18 + (row % 2) * 8),
        y: 14 + row * 36,
        size,
        does: "slide",
        by: row % 2 ? 0.28 : -0.28,
      })
    )
  );
}

/** One enormous and cropped, with the others looking up at it. */
export function giant(
  arts: string[],
  side: "left" | "right" = "right"
): Actor[] {
  const [first, ...rest] = arts;
  const others = rest.length ? rest : arts;
  const mirror = (x: number) => (side === "right" ? x : 100 - x);
  const marks = [
    [7, 20, 22],
    [24, 70, 25],
    [40, 22, 23],
    [6, 86, 19],
    [47, 88, 20],
  ];
  return [
    { art: first, x: mirror(78), y: 56, size: 100, does: "follow", by: -0.05 },
    ...marks.map(
      ([x, y, size], i): Actor => ({
        art: others[i % others.length],
        x: mirror(x),
        y,
        size,
        turn: [-14, 10, 16, -8, 12][i],
        does: "follow",
        by: 0.1 + i * 0.035,
      })
    ),
  ];
}

/** A mess, until someone comes in. Then they stand in line. */
export function lineup(arts: string[], count = 12): Actor[] {
  const roll = dice(arts.join("+"));
  const half = Math.ceil(count / 2);
  return Array.from({ length: count }, (_, i) => ({
    art: arts[i % arts.length],
    x: round((((i % half) + 0.5) / half) * 100 + (roll() - 0.5) * 13),
    y: round((i < half ? 27 : 74) + (roll() - 0.5) * 34),
    size: 28,
    turn: round((roll() - 0.5) * 150),
    does: "gather",
    to: [round((((i % half) + 0.5) / half) * 100), i < half ? 26 : 76, 0],
    lag: round(1 + roll() * 0.9),
  }));
}

/** From tiny to too big, and each one jumps as you pass. */
export function steps(arts: string[]): Actor[] {
  const sizes = [15, 20, 27, 36, 48, 64];
  let x = 1;
  return sizes.map((size, i) => {
    const width = size * 0.62;
    x += width / 2;
    const actor: Actor = {
      art: arts[i % arts.length],
      x: round(x),
      y: round(96 - size * 0.62),
      size,
      does: "hop",
      by: 0.7 + i * 0.12,
    };
    x += width / 2;
    return actor;
  });
}

/** Planets, more or less. */
export function orbit(arts: string[]): Actor[] {
  const [first, ...rest] = arts;
  const others = rest.length ? rest : arts;
  const loop = (
    count: number,
    rx: number,
    ry: number,
    size: number,
    by: number
  ) =>
    Array.from({ length: count }, (_, i): Actor => {
      const angle = (i / count) * Math.PI * 2 + rx;
      return {
        art: others[(i + count) % others.length],
        x: round(50 + Math.cos(angle) * rx),
        y: round(50 + Math.sin(angle) * ry),
        size,
        does: "orbit",
        by,
      };
    });
  return [
    ...loop(9, 47, 48, 19, 0.5),
    ...loop(5, 25, 34, 15, -0.9),
    { art: first, x: 50, y: 50, size: 40, does: "follow", by: 0.05 },
  ];
}

/** Quarter circles out of the bottom right corner. */
export function fan(arts: string[]): Actor[] {
  const rows = [
    { count: 4, radius: 42, size: 27 },
    { count: 6, radius: 72, size: 24 },
    { count: 8, radius: 101, size: 21 },
  ];
  return rows.flatMap(({ count, radius, size }, row) =>
    Array.from({ length: count }, (_, i): Actor => {
      const share = i / (count - 1);
      const angle = Math.PI * (1 + share * 0.5);
      return {
        art: arts[(i + row * 3) % arts.length],
        x: round(96 + Math.cos(angle) * radius),
        y: round(100 + Math.sin(angle) * radius),
        size,
        turn: round(share * 80 - 50),
        does: "follow",
        by: 0.04 + row * 0.04,
      };
    })
  );
}

/** Moves whatever would reach up into a title above the scene, on the left. */
export const below = (actors: Actor[]): Actor[] =>
  actors.map((actor) =>
    actor.x > 50 || actor.size > 60
      ? actor
      : { ...actor, y: Math.max(actor.y, round(actor.size * 0.74 - 3)) }
  );

/** A different arrangement for each block in a list. */
export function arrange(arts: string[], index: number): Actor[] {
  const ways = [
    () => giant(arts),
    () => wall(arts),
    () => lineup(arts),
    () => ring(arts),
    () => crowd(arts),
    () => fan(arts),
    () => steps(arts),
    () => lanes(arts),
    () => orbit(arts),
    () => giant(arts, "left"),
  ];
  return ways[index % ways.length]();
}
