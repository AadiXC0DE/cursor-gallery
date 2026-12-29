import { createStage, spring } from "./stage";

export interface MagnetOptions {
  target?: HTMLElement;
  /** How close the pointer has to come, in pixels from the edge. */
  reach?: number;
  /** Share of the way to the pointer it leans, 0 to 1. */
  strength?: number;
  /** How much it swings on the way back, 0 to 1. */
  bounce?: number;
  /**
   * Round chips to try it on. Left out, they only appear when `target` has
   * nothing to click.
   */
  chips?: number;
}

const PULLS = "a, button, [role=button]";
/** Anything larger is a card, and cards stay put. */
const WIDEST = 380;
const TALLEST = 180;
const COLORS = [
  ["#18181b", "#ffffff"],
  ["#ffffff", "#18181b"],
  ["#2a4bff", "#ffffff"],
  ["#f6e45a", "#18181b"],
];
/** Arrow, plus, play, cross, menu. */
const SIGNS = [
  "M7 17 17 7M8 7h9v9",
  "M12 5v14M5 12h14",
  "M9 6l9 6-9 6z",
  "M6 6l12 12M18 6 6 18",
  "M5 8h14M5 16h14",
];

/** Links and buttons that lean toward the pointer when it comes near. */
export function magnet({
  target,
  reach = 140,
  strength = 0.5,
  bounce = 0.6,
  chips,
}: MagnetOptions = {}) {
  type Item = {
    x: ReturnType<typeof spring>;
    y: ReturnType<typeof spring>;
    /** The inline style it had, to put back. */
    before: string;
  };
  const items = new Map<HTMLElement, Item>();
  const demo = document.createElement("div");
  let look = 0;

  const release = (element: HTMLElement) => {
    const item = items.get(element);
    if (item) element.style.translate = item.before;
    items.delete(element);
  };

  const find = () => {
    const found = new Set<HTMLElement>(demo.querySelectorAll("i"));
    for (const element of (target ?? document).querySelectorAll<HTMLElement>(
      PULLS
    ))
      // Text links in a sentence cannot move.
      if (getComputedStyle(element).display !== "inline") found.add(element);
    for (const element of [...items.keys()])
      if (!found.has(element)) release(element);
    for (const element of found)
      if (!items.has(element))
        items.set(element, {
          x: spring(),
          y: spring(),
          before: element.style.translate,
        });
  };

  /** A honeycomb of chips, each over a ring that marks where it belongs. */
  const deal = (width: number, height: number, count: number) => {
    const columns = Math.max(
      Math.round(Math.sqrt((count * width) / height)),
      1
    );
    const rows = Math.ceil(count / columns);
    const step = Math.min(
      (width * 0.92) / (columns + 0.5),
      (height * 0.8) / rows / 0.88,
      230
    );
    const size = step * 0.68;
    const rings: HTMLElement[] = [];
    const tops: HTMLElement[] = [];
    for (let i = 0; i < count; i++) {
      const row = Math.floor(i / columns);
      const shift = row % 2 ? 0.25 : -0.25;
      const inRow = Math.min(count - row * columns, columns);
      const x = width / 2 + ((i % columns) - (inRow - 1) / 2 + shift) * step;
      const y = height * 0.42 + (row - (rows - 1) / 2) * step * 0.88;
      const place = `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;border-radius:50%;box-sizing:border-box;`;
      const [back, front] = COLORS[(i * 3 + row) % COLORS.length];
      const ring = document.createElement("span");
      ring.style.cssText = `${place}border:3px solid #18181b`;
      const chip = document.createElement("i");
      chip.style.cssText = `${place}background:${back};color:${front}`;
      chip.innerHTML = `<svg viewBox="0 0 24 24" style="position:absolute;inset:27%;width:46%;height:46%" fill="none" stroke="currentColor" stroke-width="3.2"><path d="${SIGNS[i % SIGNS.length]}"/></svg>`;
      rings.push(ring);
      tops.push(chip);
    }
    demo.replaceChildren(...rings, ...tops);
  };

  return createStage({
    target,
    resize({ layer, width, height }) {
      const bare = target && !target.querySelector(PULLS);
      const count = chips ?? (bare ? 6 : 0);
      if (count) {
        layer.append(demo);
        deal(width, height, count);
      }
      look = 0;
    },
    destroy() {
      for (const element of [...items.keys()]) release(element);
    },
    frame({ layer, pointer }, dt) {
      look -= dt;
      if (look <= 0) {
        look = 0.5;
        find();
      }
      const from = layer.getBoundingClientRect();
      // Read every box before moving anything, so layout runs once.
      const boxes = [...items].map(([element, item]) => ({
        element,
        item,
        box: element.getBoundingClientRect(),
      }));
      let restless = false;
      for (const { element, item, box } of boxes) {
        const { x, y } = item;
        const { width, height } = box;
        const dx = pointer.x + from.left - (box.left - x.at + width / 2);
        const dy = pointer.y + from.top - (box.top - y.at + height / 2);
        const gap = Math.hypot(
          Math.max(Math.abs(dx) - width / 2, 0),
          Math.max(Math.abs(dy) - height / 2, 0)
        );
        const near =
          pointer.inside &&
          gap < reach &&
          width > 0 &&
          width < WIDEST &&
          height < TALLEST;
        if (!near && !x.at && !y.at) continue;
        // Full strength on top of it, fading out to nothing at the limit.
        const lean = near
          ? // Hardly anything from far off, then a real tug.
            strength * (1 - (gap / reach) ** 1.7) * (pointer.down ? 0.4 : 1)
          : 0;
        // Never further than half its own height, or menus would pile up.
        const most = Math.min(width, height) / 2;
        const far = Math.hypot(dx, dy) * lean;
        const held = far > most ? (lean * most) / far : lean;
        const goalX = dx * held;
        const goalY = dy * held;
        const pull = near ? 17 : 14;
        const swing = near ? bounce * 0.5 : bounce;
        x.to(goalX, pull, swing, dt);
        y.to(goalY, pull, swing, dt);
        const rest =
          Math.abs(x.at - goalX) + Math.abs(y.at - goalY) < 0.05 &&
          Math.abs(x.speed) + Math.abs(y.speed) < 1;
        if (rest && !near) {
          x.at = y.at = x.speed = y.speed = 0;
          element.style.translate = item.before;
          continue;
        }
        restless ||= !rest;
        // The practice chips are loose enough to roll as they slide.
        const sign = element.firstElementChild;
        if (sign instanceof SVGElement && demo.contains(element))
          sign.style.transform = `rotate(${((x.at / width) * 1.1).toFixed(3)}rad)`;
        element.style.translate = `${x.at.toFixed(2)}px ${y.at.toFixed(2)}px`;
      }
      return restless ? undefined : false;
    },
  });
}
