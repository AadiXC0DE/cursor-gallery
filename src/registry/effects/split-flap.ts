import { context2d, createStage } from "./stage";

export interface SplitFlapOptions {
  target?: HTMLElement;
  /** What the board says. Split lines with a slash. */
  text?: string;
  /** Letters. */
  color?: string;
  /** Every fourth line, for bad news. */
  accent?: string;
  /** The flaps. */
  flap?: string;
  /** Width of a letter, in pixels. */
  size?: number;
  /** How wide a strip the pointer brushes, in letters. */
  brush?: number;
}

const DRUM = " ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:'!?-&";
/** Seconds one flap takes to fall. */
const FALL = 0.062;

/** A departures board. Brush past it and it changes its mind. */
export function splitFlap({
  target,
  text = "PARIS 11:04/THE MOON/NOWHERE/SORRY/OSLO ISH/YOUR SOFA/ATLANTIS/ALL LATE/THE PUB/MONDAY/MARS 9:40/NO TRAINS/BED/LUNCH/HOME",
  color = "#ffffff",
  accent = "#f6e45a",
  flap = "#33333b",
  size: wanted = 40,
  brush = 1.5,
}: SplitFlapOptions = {}) {
  type Cell = {
    /** The letter showing, and the one falling into place over it. */
    now: number;
    next: number;
    /** How far the flap has fallen, 0 to 1. */
    fall: number;
    /** Flips left before it may stop. */
    spin: number;
    goal: number;
    /** Which edition of its line it is showing. */
    edition: number;
    bright: boolean;
    drawn: boolean;
  };
  const lines = text
    .toUpperCase()
    .split("/")
    .map((line) => line.trim());
  const longest = Math.max(...lines.map((line) => line.length), 1);
  let cells: Cell[] = [];
  let columns = 0;
  let rows = 0;
  let wide = 0;
  let high = 0;
  let editions: number[] = [];
  /** Seconds since each line was last brushed. Negative when it is whole. */
  let smudged: number[] = [];
  let wave = -1;
  let waveX = 0;
  let waveY = 0;
  /** Every letter in both colours, painted once. */
  const sheet = document.createElement("canvas");
  let scale = 1;

  const letter = (row: number, column: number, version: number) => {
    // On a wide board, as many lines side by side as will fit.
    const across = Math.max(Math.floor(columns / (longest + 1)), 1);
    const block = Math.floor(columns / across);
    const part = Math.min(Math.floor(column / block), across - 1);
    const n = row * across + part + version * (rows * across + 1);
    const line = lines[n % lines.length];
    const start = Math.max(Math.floor((block - line.length) / 2), 0);
    const found = DRUM.indexOf(line[column - part * block - start] ?? " ");
    return { goal: Math.max(found, 0), bright: n % 4 === 3 };
  };

  const paint = (dpr: number) => {
    scale = dpr;
    const w = Math.round(wide * dpr);
    const h = Math.round(high * dpr);
    sheet.width = w * DRUM.length;
    sheet.height = h * 2;
    const context = sheet.getContext("2d")!;
    context.textAlign = "center";
    context.font = `800 ${Math.min(h * 0.78, w * 1.2)}px "Helvetica Neue", Arial, sans-serif`;
    context.textBaseline = "middle";
    const gap = Math.max(Math.round(w * 0.035), 1);
    for (const [row, fill] of [color, accent].entries())
      for (let i = 0; i < DRUM.length; i++) {
        context.fillStyle = flap;
        context.fillRect(i * w + gap, row * h + gap, w - gap * 2, h - gap * 2);
        context.fillStyle = fill;
        context.fillText(DRUM[i], (i + 0.5) * w, (row + 0.53) * h, w * 0.86);
      }
  };

  const send = (row: number, column: number, version: number) => {
    const cell = cells[row * columns + column];
    if (cell.edition === version) return;
    cell.edition = version;
    const { goal, bright } = letter(row, column, version);
    cell.goal = goal;
    cell.bright = bright;
    cell.spin = 2 + ((row * 5 + column * 3) % 4);
    smudged[row] = 0;
  };

  return createStage({
    target,
    resize({ width, height, dpr }) {
      const room = Math.sqrt(width * height) / 620;
      const size = wanted * Math.min(Math.max(room, 0.8), 1.1);
      columns = Math.max(Math.round(width / size), 1);
      wide = width / columns;
      rows = Math.max(Math.round(height / (wide * 1.42)), 1);
      high = height / rows;
      paint(dpr);
      smudged = Array.from({ length: rows }, () => -1);
      editions = Array.from({ length: rows }, () => 0);
      cells = Array.from({ length: rows * columns }, (_, i) => {
        const row = Math.floor(i / columns);
        const { goal, bright } = letter(row, i % columns, 0);
        return {
          now: goal,
          next: goal,
          fall: 0,
          spin: 0,
          goal,
          edition: 0,
          bright,
          drawn: false,
        };
      });
    },
    press({ pointer }) {
      wave = 0;
      waveX = pointer.x;
      waveY = pointer.y;
      editions = editions.map((n) => n + 1);
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      const moved = Math.hypot(pointer.dx, pointer.dy);
      if (wave >= 0) {
        // It rolls out from the press as fast as a rumour.
        wave += (500 + Math.max(width, height) * 0.9) * dt;
        for (let i = 0; i < cells.length; i++) {
          const row = Math.floor(i / columns);
          const column = i % columns;
          const away = Math.hypot(
            (column + 0.5) * wide - waveX,
            (row + 0.5) * high - waveY
          );
          if (away < wave) send(row, column, editions[row]);
        }
        if (wave > Math.hypot(width, height)) {
          wave = -1;
          smudged.fill(-1);
        }
      } else if (pointer.inside && moved) {
        const reach = brush * wide;
        const oldX = pointer.x - pointer.dx;
        const oldY = pointer.y - pointer.dy;
        for (let row = 0; row < rows; row++)
          for (let column = 0; column < columns; column++) {
            const cx = (column + 0.5) * wide - oldX;
            const cy = (row + 0.5) * high - oldY;
            const along = (cx * pointer.dx + cy * pointer.dy) / moved ** 2;
            const t = Math.min(Math.max(along, 0), 1);
            const away = Math.hypot(cx - pointer.dx * t, cy - pointer.dy * t);
            if (away > reach) continue;
            const cell = cells[row * columns + column];
            // Keeps rattling for as long as you are on it.
            if (cell.edition > editions[row]) {
              cell.spin = Math.max(cell.spin, 2);
              smudged[row] = 0;
            } else send(row, column, editions[row] + 1);
          }
      }
      // Leave a line alone and the rest of it makes up its mind too.
      let waiting = false;
      if (wave < 0)
        smudged.forEach((since, row) => {
          if (since < 0) return;
          waiting = true;
          smudged[row] += dt;
          if (since < 0.4) return;
          editions[row]++;
          for (let column = 0; column < columns; column++)
            send(row, column, editions[row]);
          smudged[row] = -1;
        });

      let busy = wave >= 0 || waiting;
      const w = Math.round(wide * scale);
      const h = Math.round(high * scale);
      const half = high / 2;
      cells.forEach((cell, i) => {
        const turning =
          cell.spin > 0 || cell.now !== cell.goal || cell.fall > 0;
        // Only what is moving gets painted again.
        if (!turning && cell.drawn) return;
        const x = (i % columns) * wide;
        const y = Math.floor(i / columns) * high;
        if (turning) {
          busy = true;
          if (!cell.fall) {
            cell.spin--;
            // Runs through a few letters, then lands on the right one.
            cell.next =
              cell.spin <= 0 ? cell.goal : (cell.now + 7 + i) % DRUM.length;
          }
          cell.fall += dt / FALL / (cell.spin <= 0 ? 1.8 : 1);
          if (cell.fall >= 1) {
            cell.fall = 0;
            cell.now = cell.next;
          }
        }
        cell.drawn = !turning;
        const { now, next, fall } = cell;
        const line = cell.bright ? h : 0;
        /** Half a letter, `low` for the bottom one, folded by `squash`. */
        const piece = (glyph: number, low: number, squash: number) =>
          context.drawImage(
            sheet,
            glyph * w,
            line + (low * h) / 2,
            w,
            h / 2,
            x,
            y + (low ? half : half * (1 - squash)),
            wide,
            half * squash
          );
        context.clearRect(x, y, wide, high);
        piece(fall ? next : now, 0, 1);
        piece(now, 1, 1);
        if (fall) {
          const turn = Math.cos(fall * Math.PI);
          const tall = Math.abs(turn) * half;
          if (turn > 0) piece(now, 0, turn);
          else piece(next, 1, -turn);
          // The flap in the air catches less light.
          context.fillStyle = "rgba(0,0,0,.32)";
          context.fillRect(
            x + 1,
            turn > 0 ? y + half - tall : y + half,
            wide - 2,
            tall
          );
        }
        // The split.
        context.clearRect(x, y + half - 1, wide, 2);
      });
      return busy ? undefined : false;
    },
  });
}
