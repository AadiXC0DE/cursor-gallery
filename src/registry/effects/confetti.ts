import { context2d, createStage } from "./stage";

export interface ConfettiOptions {
  target?: HTMLElement;
  colors?: string[];
  /** Pieces thrown by a press. */
  amount?: number;
  /** Length of a piece, in pixels. */
  size?: number;
  /** How fast it falls, in pixels per second. */
  fall?: number;
}

interface Piece {
  x: number;
  y: number;
  vx: number;
  vy: number;
  long: number;
  wide: number;
  round: boolean;
  color: number;
  /** Heading on the page, and how far it has flipped over. */
  turn: number;
  flip: number;
  turning: number;
  flipping: number;
  /** Seconds left lying on the floor. */
  rest: number;
  landed: boolean;
}

const MOST = 420;

/** The same #rrggbb colour in shade. */
const shade = (hex: string) =>
  `rgb(${[1, 3, 5].map((i) => Math.round(parseInt(hex.slice(i, i + 2), 16) * 0.86))})`;

/** Flat bits of paper, kicked up by a press and shaken loose by fast moves. */
export function confetti({
  target,
  colors = ["#ff5436", "#2a4bff", "#ffffff", "#ffc4d1", "#1f7a4a"],
  amount = 80,
  size = 22,
  fall = 190,
}: ConfettiOptions = {}) {
  let live: Piece[] = [];
  let owed = 0;
  let next = 0;
  const sides = [...colors, ...colors.map(shade)];

  const toss = (x: number, y: number, vx: number, vy: number) => {
    if (live.length >= MOST) live.shift();
    const round = Math.random() < 0.18;
    const long = size * (0.65 + Math.random() * 0.6) * (round ? 0.8 : 1);
    live.push({
      x,
      y,
      vx,
      vy,
      long,
      // Discs, streamers and plain rectangles.
      wide: long * (round ? 1 : Math.random() < 0.3 ? 0.28 : 0.58),
      round,
      color: next++ % colors.length,
      turn: Math.random() * Math.PI * 2,
      flip: Math.random() * Math.PI * 2,
      turning: (Math.random() - 0.5) * 7,
      flipping: (4 + Math.random() * 9) * (Math.random() < 0.5 ? -1 : 1),
      rest: 0,
      landed: false,
    });
  };

  return createStage({
    target,
    press({ pointer }) {
      for (let i = 0; i < amount; i++) {
        const angle = -Math.PI / 2 + (Math.random() + Math.random() - 1) * 1.25;
        const speed = 260 + Math.random() * 1050;
        toss(
          pointer.x,
          pointer.y,
          Math.cos(angle) * speed,
          Math.sin(angle) * speed
        );
      }
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);

      const moved = Math.hypot(pointer.dx, pointer.dy);
      const speed = moved / dt;
      if (pointer.inside && speed > 90) {
        owed += (moved / 100) * Math.min(3 + speed / 60, 10);
        for (; owed >= 1; owed--) {
          const along = Math.random();
          toss(
            pointer.x - pointer.dx * along,
            pointer.y - pointer.dy * along,
            (pointer.dx / dt) * 0.35 + (Math.random() - 0.5) * 260,
            (pointer.dy / dt) * 0.25 - 120 - Math.random() * 240
          );
        }
      }

      const paths = sides.map(() => new Path2D());
      // Thrown paper stops almost at once, then only drifts.
      const slow = 1 - Math.exp(-2.6 * dt);
      const calm = 1 - Math.exp(-12 * dt);
      live = live.filter((piece) => {
        if (piece.landed) {
          const near = Math.abs(piece.x - pointer.x) + stage.height - pointer.y;
          if (pointer.inside && speed > 200 && near < 130) {
            // Swept up again.
            piece.landed = false;
            piece.vx = (pointer.dx / dt) * 0.5 + (Math.random() - 0.5) * 200;
            piece.vy = -260 - Math.random() * 320;
          }
          piece.rest -= dt;
        }
        if (piece.landed) {
          // Lies down flat, and after a while slips off the bottom.
          const lie = Math.round(piece.turn / Math.PI) * Math.PI;
          const show = Math.round(piece.flip / Math.PI) * Math.PI + 1.05;
          piece.turn += (lie - piece.turn) * calm;
          piece.flip += (show - piece.flip) * calm;
          piece.vx *= 1 - calm;
          piece.vy = piece.rest < 0 ? 70 : 0;
        } else {
          piece.turn += piece.turning * dt;
          piece.flip += piece.flipping * dt;
        }
        const flat = Math.cos(piece.flip);
        const ux = Math.cos(piece.turn);
        const uy = Math.sin(piece.turn);
        // Edge-on it drops. Tilted it catches the air and slides sideways.
        if (!piece.landed) {
          const slide = Math.sin(piece.flip) * flat * 170;
          piece.vx += (-uy * slide - piece.vx) * slow;
          piece.vy += (fall * (1.25 - 0.6 * Math.abs(flat)) - piece.vy) * slow;
        }
        piece.x += piece.vx * dt;
        piece.y += piece.vy * dt;
        if (piece.y > stage.height + size) return false;
        const floor = stage.height - size * 0.3 - Math.abs(piece.turning) * 2;
        if (!piece.landed && piece.vy > 0 && piece.y > floor) {
          piece.landed = true;
          piece.rest = 0.8 + Math.abs(piece.flipping) * 0.16;
        }

        // Flipping about its long axis squeezes only the short one.
        const { x, y, long, wide } = piece;
        const path = paths[piece.color + (flat < 0 ? colors.length : 0)];
        const ax = (ux * long) / 2;
        const ay = (uy * long) / 2;
        if (piece.round) {
          const squeezed = Math.abs(wide * flat) / 2;
          path.moveTo(x + ax, y + ay);
          path.ellipse(x, y, long / 2, squeezed, piece.turn, 0, Math.PI * 2);
          return true;
        }
        const bx = (-uy * wide * flat) / 2;
        const by = (ux * wide * flat) / 2;
        path.moveTo(x + ax + bx, y + ay + by);
        path.lineTo(x + ax - bx, y + ay - by);
        path.lineTo(x - ax - bx, y - ay - by);
        path.lineTo(x - ax + bx, y - ay + by);
        path.closePath();
        return true;
      });
      paths.forEach((path, i) => {
        context.fillStyle = sides[i];
        context.fill(path);
      });
      return live.length ? undefined : false;
    },
  });
}
