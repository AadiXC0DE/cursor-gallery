import { boxOf, context2d, createStage, ease } from "./stage";

export interface LightningOptions {
  target?: HTMLElement;
  color?: string;
  /** Outline that keeps it readable on pale pages. */
  ink?: string;
  /** Bolts at once. */
  bolts?: number;
  /** How far they jump, in pixels. */
  reach?: number;
}

const KINKS = 13;

/** Bolts that jump from the pointer to the nearest links, or to thin air. */
export function lightning({
  target,
  color = "#f6e45a",
  ink = "#18181b",
  bolts = 5,
  reach = 260,
}: LightningOptions = {}) {
  type Bolt = {
    x: number;
    y: number;
    life: number;
    full: number;
    from: number[];
    to: number[];
    blend: number;
    fork: number;
    lean: number;
  };
  let live: Bolt[] = [];
  let links: { x: number; y: number }[] = [];
  let looked = 0;
  let charge = 0;
  let turn = 0;
  const jag = () => Array.from({ length: KINKS }, () => Math.random() * 2 - 1);

  return createStage({
    target,
    press() {
      charge = 1.6;
      live = [];
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, layer } = stage;
      context.clearRect(0, 0, stage.width, stage.height);
      const moved = Math.hypot(pointer.dx, pointer.dy);
      if (moved > 0.5) charge = Math.max(charge, 1);
      charge -= charge * ease(pointer.down ? 0 : 1.6, dt);
      const on = pointer.inside && charge > 0.12;

      looked -= dt;
      if (on && looked < 0) {
        looked = 0.5;
        const around = layer.parentElement ?? document.body;
        links = [];
        for (const element of around.querySelectorAll("a, button")) {
          const box = boxOf(stage, element);
          if (box.width && box.y < stage.height && box.y + box.height > 0)
            links.push({ x: box.x + box.width / 2, y: box.y + box.height / 2 });
          if (links.length > 60) break;
        }
      }

      while (on && live.length < bolts) {
        const close = links.filter(
          ({ x, y }) =>
            Math.hypot(x - pointer.x, y - pointer.y) < reach * 1.3 &&
            Math.hypot(x - pointer.x, y - pointer.y) > 70 &&
            !live.some((bolt) => bolt.x === x && bolt.y === y)
        );
        // Golden angle steps keep the loose ones spread out.
        turn += 2.4 + Math.random() * 0.5;
        const far = reach * (0.55 + Math.random() * 0.45);
        const spot = close[0] ?? {
          x: pointer.x + Math.cos(turn) * far,
          y: pointer.y + Math.sin(turn) * far,
        };
        const full = 0.22 + Math.random() * 0.4;
        live.push({
          ...spot,
          life: full,
          full,
          from: jag(),
          to: jag(),
          blend: 0,
          fork: 4 + Math.floor(Math.random() * 5),
          lean: Math.random() < 0.5 ? -0.6 : 0.6,
        });
      }

      const thick = new Path2D();
      const thin = new Path2D();
      const sparks = new Path2D();
      live = live.filter((bolt) => {
        bolt.life -= dt;
        const dx = bolt.x - pointer.x;
        const dy = bolt.y - pointer.y;
        const away = Math.hypot(dx, dy);
        if (bolt.life < 0 || away > reach * 1.7 || !pointer.inside)
          return false;
        // It writhes between two shapes instead of flickering.
        bolt.blend += dt * 11;
        if (bolt.blend > 1) {
          bolt.blend = 0;
          bolt.from = bolt.to;
          bolt.to = jag();
        }
        const grown = Math.min((bolt.full - bolt.life) / 0.07, 1);
        const path = bolt.life / bolt.full > 0.3 ? thick : thin;
        path.moveTo(pointer.x, pointer.y);
        for (let i = 1; i <= KINKS; i++) {
          const t = (i / KINKS) * grown;
          const off =
            i === KINKS && grown === 1
              ? 0
              : (bolt.from[i - 1] * (1 - bolt.blend) +
                  bolt.to[i - 1] * bolt.blend) *
                away *
                0.13 *
                Math.sin(Math.PI * Math.min(t + 0.12, 1));
          const x = pointer.x + dx * t - (dy / away) * off;
          const y = pointer.y + dy * t + (dx / away) * off;
          path.lineTo(x, y);
          if (i === bolt.fork) {
            const cos = Math.cos(bolt.lean) * 0.13;
            const sin = Math.sin(bolt.lean) * 0.13;
            const toX = x + dx * cos - dy * sin;
            const toY = y + dx * sin + dy * cos;
            const kink = bolt.to[2] * 14;
            thin.moveTo(x, y);
            thin.lineTo((x + toX) / 2 + kink, (y + toY) / 2 - kink);
            thin.lineTo(toX, toY);
            thin.lineTo(toX + dx * 0.1 - kink, toY + dy * 0.1);
            path.moveTo(x, y);
          }
        }
        if (grown === 1)
          for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2 + bolt.fork;
            const long = 9 + 9 * Math.abs(bolt.from[i]);
            sparks.moveTo(
              bolt.x + Math.cos(angle) * 5,
              bolt.y + Math.sin(angle) * 5
            );
            sparks.lineTo(
              bolt.x + Math.cos(angle) * long,
              bolt.y + Math.sin(angle) * long
            );
          }
        return true;
      });
      context.lineJoin = "miter";
      context.miterLimit = 3;
      context.lineCap = "butt";
      for (const [style, extra] of [
        [ink, 5],
        [color, 0],
      ] as const) {
        context.strokeStyle = style;
        context.lineWidth = 3 + extra;
        context.stroke(thin);
        context.stroke(sparks);
        context.lineWidth = 7 + extra;
        context.stroke(thick);
      }
      return on || live.length ? undefined : false;
    },
  });
}
