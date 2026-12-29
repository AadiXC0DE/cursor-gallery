import { context2d, createStage, spring } from "./stage";

export interface PopUpOptions {
  target?: HTMLElement;
  /** Paper the buildings are printed on. */
  colors?: string[];
  /** Backs of the pieces, which is all you see until they stand. */
  paper?: string;
  ink?: string;
  /** Width of a building, in pixels. */
  size?: number;
  /** How far from the pointer they stand, in pixels. */
  radius?: number;
}

/** Silhouettes, one unit wide with the fold along the bottom at 0. */
type Shape = { tall: number; path: Path2D; dark: Path2D; light: Path2D };

const shapes = (): Shape[] => {
  const grid = (
    path: Path2D,
    columns: number[],
    rows: number[],
    w: number,
    h: number
  ) => {
    for (const x of columns) for (const y of rows) path.rect(x, -y, w, h);
  };
  const make = (
    tall: number,
    outline: string,
    draw: (dark: Path2D, light: Path2D) => void
  ): Shape => {
    const dark = new Path2D();
    const light = new Path2D();
    draw(dark, light);
    return { tall, path: new Path2D(outline), dark, light };
  };
  return [
    // A house with a chimney.
    make(
      0.95,
      "M-.4 0V-.5L-.48-.5 0-.95 .18-.78V-.94H.31V-.66L.48-.5H.4V0Z",
      (dark, light) => {
        dark.addPath(new Path2D("M-.48-.5 0-.95 .48-.5Z"));
        dark.rect(-0.08, -0.27, 0.17, 0.27);
        grid(light, [-0.3, 0.17], [0.38], 0.14, 0.16);
      }
    ),
    // A tower block.
    make(1.7, "M-.33 0V-1.55H-.12V-1.7H.1V-1.55H.33V0Z", (dark, light) => {
      grid(light, [-0.24, -0.06, 0.12], [1.42, 1.17, 0.92, 0.67], 0.12, 0.14);
      grid(dark, [-0.24, 0.12], [0.42], 0.12, 0.14);
      dark.rect(-0.08, -0.26, 0.16, 0.26);
    }),
    // A church.
    make(
      1.85,
      "M-.44 0V-.98H-.46L-.27-1.85-.08-.98H-.1V-.66L.18-.86 .46-.56V0Z",
      (dark, light) => {
        dark.addPath(new Path2D("M-.46-.98-.27-1.85-.08-.98Z"));
        dark.addPath(new Path2D("M-.35 0V-.2A.08.08 0 0 1-.19-.2V0Z"));
        light.arc(-0.27, -0.76, 0.095, 0, 7);
        for (const x of [0.02, 0.24])
          light.addPath(
            new Path2D(`M${x}-.14V-.38A.06.06 0 0 1 ${x + 0.12}-.38V-.14Z`)
          );
      }
    ),
    // A tree.
    make(
      1.05,
      "M-.06 0V-.26H-.36L-.16-.5H-.29L-.1-.75H-.19L0-1.05 .19-.75H.1L.29-.5H.16L.36-.26H.06V0Z",
      (dark) => {
        dark.addPath(
          new Path2D("M0-1.05 .19-.75H.1L.29-.5H.16L.36-.26H.06V0H0Z")
        );
      }
    ),
    // A factory.
    make(
      1.35,
      "M-.47 0V-.5L-.2-.72V-.5L.07-.72V-.5H.14L.18-1.35H.36L.42-.5H.47V0Z",
      (dark, light) => {
        dark.rect(0.175, -1.24, 0.19, 0.13);
        dark.rect(0.16, -0.98, 0.21, 0.13);
        dark.rect(0.2, -0.28, 0.17, 0.28);
        grid(light, [-0.38, -0.12], [0.34], 0.17, 0.15);
      }
    ),
    // A shop with an awning.
    make(
      1.15,
      "M-.4 0V-.42H-.47L-.4-.6V-1.15H.4V-.6L.47-.42H.4V0Z",
      (dark, light) => {
        dark.addPath(
          new Path2D(
            "M-.47-.42-.4-.6H-.24L-.28-.42ZM-.09-.42-.08-.6H.08L.09-.42ZM.28-.42 .24-.6H.4L.47-.42Z"
          )
        );
        dark.rect(0.12, -0.33, 0.18, 0.33);
        light.rect(-0.31, -0.32, 0.34, 0.21);
        grid(light, [-0.27, 0.1], [0.98], 0.16, 0.2);
      }
    ),
  ];
};

/** A pop-up book. The town stands up around the pointer and folds away. */
export function popUp({
  target,
  colors = ["#ffffff", "#ffb81f", "#2a4bff", "#8be3b4"],
  paper = "#ffc4d1",
  ink = "#18181b",
  size: wanted = 62,
  radius: near = 135,
}: PopUpOptions = {}) {
  type Piece = {
    x: number;
    y: number;
    shape: Shape;
    color: string;
    glass: string;
    big: number;
    /** 0 lying down, 1 standing. */
    up: ReturnType<typeof spring>;
    /** Pieces do not all move together. */
    late: number;
    wait: number;
  };
  const kinds = shapes();
  let pieces: Piece[] = [];
  let size = wanted;
  let radius = near;
  /** Radius of the ring a press sends out. */
  let wave = -1;
  let waveX = 0;
  let waveY = 0;

  return createStage({
    target,
    resize({ width, height }) {
      const room = Math.sqrt(width * height) / 620;
      const scale = Math.min(Math.max(room, 0.9), 1.5);
      size = wanted * scale;
      radius = near * scale;
      pieces = [];
      const columns = Math.ceil(width / size) + 1;
      const gap = size * 0.62;
      const rows = Math.ceil((height + size) / gap);
      for (let row = 0; row < rows; row++)
        for (let column = 0; column < columns; column++) {
          const n = column * 7 + row * 11 + ((column * row) % 5);
          const shape = kinds[n % kinds.length];
          const tree = shape === kinds[3];
          pieces.push({
            x: (column + (row % 2 ? 0.5 : 0)) * size,
            y: (row + 0.75) * gap,
            shape,
            color: tree ? "#1f7a4a" : colors[(n * 3 + row) % colors.length],
            glass: (n * 3 + row) % colors.length === 1 ? "#ffffff" : "#f6e45a",
            big: size * (0.86 + ((n * 0.618) % 1) * 0.2),
            up: spring(),
            late: ((n * 0.382) % 1) * 0.09,
            wait: 0,
          });
        }
    },
    press({ pointer }) {
      wave = 0;
      waveX = pointer.x;
      waveY = pointer.y;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, width, height } = stage;
      context.clearRect(0, 0, width, height);
      if (wave >= 0) {
        wave += Math.max(width, height) * 1.25 * dt + 300 * dt;
        if (wave > Math.hypot(width, height) + radius) wave = -1;
      }
      let busy = wave >= 0;
      const flat = new Path2D();
      const folds = new Path2D();
      const standing: Piece[] = [];
      for (const piece of pieces) {
        const { x, y, up } = piece;
        const away = Math.hypot(
          x - pointer.x,
          (y - pointer.y - size * 0.3) * 1.2
        );
        const ring =
          wave >= 0 &&
          Math.abs(Math.hypot(x - waveX, y - waveY) - wave) < radius;
        const goal = (pointer.inside && away < radius) || ring ? 1 : 0;
        // A beat of delay each, so it goes up as a clatter, not a curtain.
        piece.wait = goal === (up.at > 0.5 ? 1 : 0) ? 0 : piece.wait + dt;
        const go = piece.wait > piece.late || Math.abs(up.speed) > 0.1;
        if (go || piece.wait === 0)
          up.to(goal, goal ? 17 : 11, goal ? 0.55 : 0.1, dt);
        if (Math.abs(up.at - goal) + Math.abs(up.speed) > 0.01) busy = true;
        else up.at = goal;
        if (up.at > 0.02) standing.push(piece);
        else {
          up.at = Math.max(up.at, 0);
          // Flat on its face: a paper back with a fold along the top.
          const long = piece.shape.tall * piece.big * 0.3;
          const half = piece.big * 0.36;
          flat.rect(x - half, y, half * 2, long);
          folds.moveTo(x - half, y);
          folds.lineTo(x + half, y);
        }
      }
      context.lineJoin = context.lineCap = "round";
      context.fillStyle = paper;
      context.fill(flat);
      context.strokeStyle = ink;
      context.lineWidth = Math.max(size * 0.035, 2);
      context.stroke(folds);

      // Shadows first, all on the page.
      context.fillStyle = "rgba(24,16,48,.24)";
      const shadow = new Path2D();
      for (const { x, y, shape, big, up } of standing) {
        const at = Math.min(up.at, 1.1);
        const long = shape.tall * big * at;
        const half = big * 0.36;
        shadow.moveTo(x - half, y);
        shadow.lineTo(x + half, y);
        shadow.lineTo(x + half + long * 0.5, y - long * 0.16);
        shadow.lineTo(x - half + long * 0.5, y - long * 0.16);
        shadow.closePath();
      }
      context.fill(shadow);

      for (const { x, y, shape, color, glass, big, up } of standing) {
        // It swings up on its fold: down toward you, edge on, then face on.
        const angle = Math.max(up.at, 0) * (Math.PI / 2);
        const face = Math.sin(angle) - Math.cos(angle) * 0.3;
        const { a, b, c, d, e, f } = context.getTransform();
        context.translate(x, y);
        context.scale(big, big * face);
        if (face > 0) {
          // Card has a thickness, seen down its right side.
          context.save();
          context.translate(0.055, 0);
          context.fillStyle = ink;
          context.fill(shape.path);
          context.restore();
        }
        context.lineWidth = Math.max(0.05, 2.4 / big);
        context.strokeStyle = ink;
        context.stroke(shape.path);
        context.fillStyle = face > 0 ? color : paper;
        context.fill(shape.path);
        if (face > 0) {
          context.fillStyle = "rgba(24,16,48,.72)";
          context.fill(shape.dark);
          context.fillStyle = glass;
          context.fill(shape.light);
        }
        context.setTransform(a, b, c, d, e, f);
      }
      return busy ? undefined : false;
    },
  });
}
