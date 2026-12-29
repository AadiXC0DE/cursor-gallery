import { context2d, createStage } from "./stage";

export interface DominoesOptions {
  target?: HTMLElement;
  /** Rows take these in turn. */
  colors?: string[];
  /** The shelf each row stands on. */
  shelf?: string;
  /** Height of one, in pixels. */
  size?: number;
  /** Seconds they stay down. */
  rest?: number;
}

/** Shelves of dominoes. Brush past one and the whole row goes. */
export function dominoes({
  target,
  colors = ["#ffffff", "#ffb81f", "#ff9a7a"],
  shelf = "#18181b",
  size = 66,
  rest = 1.6,
}: DominoesOptions = {}) {
  type Domino = {
    x: number;
    angle: number;
    speed: number;
    /** -1 or 1 while it is falling or down, 0 while it stands. */
    way: number;
    down: number;
    pushed: boolean;
  };
  let rows: { y: number; tiles: Domino[] }[] = [];
  const pitch = size * 0.4;
  const thick = size * 0.17;
  const rowGap = size * 1.5;
  /** Where one rests on the next, and where it first touches it. */
  const lean = Math.acos(thick / pitch);
  const touch = Math.asin((pitch - thick) / size);

  const knock = (tile: Domino | undefined, way: number, speed: number) => {
    if (!tile || tile.way) return;
    tile.way = way;
    tile.speed = Math.max(speed, 2.4);
    tile.down = 0;
    tile.pushed = false;
  };

  return createStage({
    target,
    resize({ width, height }) {
      const across = Math.ceil(width / pitch) + 2;
      const count = Math.max(Math.floor((height - size * 0.2) / rowGap), 1);
      const top = (height - (count - 1) * rowGap + size) / 2;
      rows = Array.from({ length: count }, (_, row) => ({
        y: top + row * rowGap,
        tiles: Array.from({ length: across }, (_, i) => ({
          x: (i - 0.5) * pitch,
          angle: 0,
          speed: 0,
          way: 0,
          down: 0,
          pushed: false,
        })),
      }));
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { width, height, pointer } = stage;
      context.clearRect(0, 0, width, height);
      const { x, y, dx, dy } = pointer;
      let busy = false;

      rows.forEach((row, n) => {
        const { tiles } = row;
        // Everything the pointer swept past since the last frame.
        const top = Math.min(y, y - dy);
        const bottom = Math.max(y, y - dy);
        if (
          pointer.inside &&
          Math.abs(dx) + Math.abs(dy) > 1 &&
          bottom > row.y - size &&
          top < row.y
        ) {
          const from = Math.floor(Math.min(x, x - dx) / pitch + 0.5);
          const to = Math.ceil(Math.max(x, x - dx) / pitch + 0.5);
          const way = dx < 0 ? -1 : 1;
          for (let i = Math.max(from, 0); i <= to; i++)
            knock(tiles[i], way, Math.min(Math.abs(dx) / dt / size, 7));
        }

        context.fillStyle = shelf;
        context.fillRect(0, row.y, width, 5);
        context.fillStyle = colors[n % colors.length];
        context.beginPath();
        tiles.forEach((tile, i) => {
          if (tile.way) {
            busy = true;
            const { way } = tile;
            if (tile.down > rest) {
              // Back on its feet, once whatever leans on it has gone.
              tile.angle -= tile.angle * (1 - Math.exp(-9 * dt));
              if (tile.angle < 0.01) {
                tile.angle = 0;
                tile.way = 0;
              }
            } else {
              tile.speed += (5 + 26 * Math.sin(tile.angle)) * dt;
              tile.angle += tile.speed * dt;
              if (!tile.pushed && tile.angle > touch) {
                tile.pushed = true;
                knock(tiles[i + way], way, tile.speed * 0.85);
              }
              if (tile.angle > lean) {
                tile.angle = lean;
                tile.speed *= -0.18;
                if (Math.abs(tile.speed) < 0.6) tile.speed = 0;
              }
              if (tile.angle > lean * 0.9) tile.down += dt;
            }
          }
          const turn = tile.angle * tile.way;
          const cos = Math.cos(turn);
          const sin = Math.sin(turn);
          // It tips over whichever bottom corner is in front.
          const side = (tile.way || 1) * (thick / 2);
          const footX = tile.x + side;
          const plot = (atX: number, atY: number, first?: boolean) => {
            const toX = footX + (atX - side) * cos - atY * sin;
            const toY = row.y + (atX - side) * sin + atY * cos;
            if (first) context.moveTo(toX, toY);
            else context.lineTo(toX, toY);
          };
          plot(-thick / 2, 0, true);
          plot(thick / 2, 0);
          plot(thick / 2, -size);
          plot(-thick / 2, -size);
          context.closePath();
        });
        context.fill();
        context.strokeStyle = shelf;
        context.lineWidth = 2;
        context.stroke();
      });
      return busy ? undefined : false;
    },
  });
}
