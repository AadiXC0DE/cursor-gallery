"use client";

import { useRef, type RefObject } from "react";
import { useLoop } from "./use-loop";

interface Thing {
  x: number;
  y: number;
  /** Where it was one step ago. The difference is its speed. */
  px: number;
  py: number;
  r: number;
  angle: number;
  spin: number;
  /** Has fallen past the words, which are solid from underneath. */
  landed: boolean;
}

/** How often the pile checks whether it has stopped, in seconds. */
const LOOK = 0.4;

/**
 * The drawings on the floor of the hero, and the physics that keeps them
 * there. Loaded once the page has settled, and asleep whenever nothing moves.
 */
export default function Heap({
  root,
  things,
}: {
  root: RefObject<HTMLElement | null>;
  things: string[];
}) {
  const heap = useRef<HTMLDivElement>(null);

  useLoop(root, (box, still, wake) => {
    const elements = [...heap.current!.children] as HTMLImageElement[];
    let width = box.clientWidth;
    let height = box.clientHeight;
    const scale = width < 640 ? 0.62 : Math.min(1.1, (width / 1440) * 0.92);
    // Only as many as fit under the words with a bit of air. The rest are
    // never fetched.
    const last = [...box.querySelectorAll("[data-clear]")].at(-1)!;
    const floor =
      (height -
        (last.getBoundingClientRect().bottom -
          box.getBoundingClientRect().top)) *
      width;
    const each = Math.PI * (66 * scale) ** 2;
    const shown = elements.slice(
      0,
      Math.max(8, Math.floor((floor / each) * (width < 640 ? 0.68 : 1)))
    );
    const items: Thing[] = shown.map((element, i) => {
      const r = (46 + ((i * 13) % 5) * 7) * scale;
      element.style.width = element.style.height = `${r * 2.3}px`;
      element.src = element.dataset.src!;
      element.style.opacity = "1";
      const x = r + ((i * 0.618) % 1) * (width - r * 2);
      const y = still ? height - r : -r * 2 - i * 58;
      return {
        x,
        y,
        px: x,
        py: y,
        r,
        angle: ((i % 7) - 3) * 0.12,
        spin: 0,
        landed: still,
      };
    });
    let words: { left: number; right: number; bottom: number }[] = [];
    const measure = () => {
      width = box.clientWidth;
      height = box.clientHeight;
      const origin = box.getBoundingClientRect();
      words = [...box.querySelectorAll("[data-clear]")].map((element) => {
        const rect = element.getBoundingClientRect();
        return {
          left: rect.left - origin.left - 14,
          right: rect.right - origin.left + 14,
          bottom: rect.bottom - origin.top + 12,
        };
      });
    };
    measure();
    const mouse = { x: -999, y: -999, vx: 0, vy: 0 };
    let held = -1;
    let age = 0;
    let owed = 0;
    let grip = { x: 0, y: 0 };
    /** Where everything was at the last look, and how long since a nudge. */
    let before = items.map(({ x, y }) => ({ x, y }));
    let looked = 0;
    let calm = 0;
    const stir = () => {
      calm = looked = 0;
      wake();
    };

    const solve = (h: number) => {
      items.forEach((item, i) => {
        const vx = (item.x - item.px) * 0.996;
        const vy = (item.y - item.py) * 0.998;
        item.px = item.x;
        item.py = item.y;
        if (i === held) {
          item.x += (mouse.x + grip.x - item.x) * 0.35;
          item.y += (mouse.y + grip.y - item.y) * 0.35;
          return;
        }
        item.x += vx;
        item.y += vy + 2300 * h * h;
      });
      for (let round = 0; round < 3; round++) {
        for (let i = 0; i < items.length; i++) {
          const a = items[i];
          for (let j = i + 1; j < items.length; j++) {
            const b = items[j];
            const dx = b.x - a.x;
            const dy = b.y - a.y;
            const reach = a.r + b.r;
            const square = dx * dx + dy * dy;
            if (square >= reach * reach || !square) continue;
            const far = Math.sqrt(square);
            const push = ((reach - far) / far) * 0.5;
            const wa = i === held ? 0 : j === held ? 2 : 1;
            a.x -= dx * push * wa;
            a.y -= dy * push * wa;
            b.x += dx * push * (2 - wa);
            b.y += dy * push * (2 - wa);
          }
          if (!a.landed)
            a.landed =
              age > 2.5 ||
              a.y > words[words.length - 1].bottom + a.r ||
              words.every(
                ({ left, right }) => a.x + a.r < left || a.x - a.r > right
              );
          if (a.landed && i !== held)
            for (const { left, right, bottom } of words) {
              const down = bottom + a.r - a.y;
              const toLeft = a.x + a.r - left;
              const toRight = right + a.r - a.x;
              if (down <= 0 || toLeft <= 0 || toRight <= 0) continue;
              // Out by the shortest way.
              if (down < toLeft && down < toRight) a.y += down;
              else if (toLeft < toRight) a.x -= toLeft * 0.5;
              else a.x += toRight * 0.5;
            }
          // The pointer is a solid thing down here.
          if (held < 0) {
            const dx = a.x - mouse.x;
            const dy = a.y - mouse.y;
            const far = Math.hypot(dx, dy) || 1;
            const reach = a.r + 26;
            if (far < reach) {
              a.x += (dx / far) * (reach - far) * 0.6;
              a.y += (dy / far) * (reach - far) * 0.6;
            }
          }
          if (a.x < a.r) a.x = a.r;
          if (a.x > width - a.r) a.x = width - a.r;
          if (a.y > height - a.r) {
            a.y = height - a.r;
            // The floor has a carpet.
            a.px += (a.x - a.px) * 0.06;
          }
        }
      }
    };

    const settle = () => {
      for (let i = 0; i < 400; i++) solve(1 / 120);
    };

    const at = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
      if (
        held >= 0 ||
        items.some(
          ({ x, y, r }) => Math.hypot(x - mouse.x, y - mouse.y) < r + 60
        )
      )
        stir();
    };
    const down = (event: PointerEvent) => {
      at(event);
      if ((event.target as Element).closest("a")) return;
      held = items.findIndex(
        ({ x, y, r }) => Math.hypot(x - mouse.x, y - mouse.y) < r * 1.05
      );
      if (held < 0) return;
      event.preventDefault();
      grip = { x: items[held].x - mouse.x, y: items[held].y - mouse.y };
    };
    const up = () => {
      if (held >= 0) stir();
      held = -1;
    };
    const leave = () => {
      if (held >= 0) stir();
      mouse.x = mouse.y = -999;
      held = -1;
    };
    const resize = new ResizeObserver(() => {
      const was = width;
      measure();
      // Without motion nothing falls back into view by itself.
      if (still && width !== was) settle();
      stir();
    });
    resize.observe(box);
    box.addEventListener("pointermove", at, { passive: true });
    box.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    window.addEventListener("pointercancel", leave);
    box.addEventListener("pointerleave", leave);

    if (still) settle();

    return {
      step: (_, dt) => {
        age += dt;
        // The same speed on every screen, however often it refreshes.
        owed = still ? 0 : owed + dt;
        for (; owed >= 1 / 120; owed -= 1 / 120) solve(1 / 120);
        let rolling = false;
        items.forEach((item, i) => {
          const roll = (item.x - item.px) / item.r;
          item.spin += (roll * 0.8 - item.spin) * 0.2;
          if (Math.abs(item.spin) > 0.004) rolling = true;
          if (Math.abs(item.spin) > 0.0004) item.angle += item.spin * dt * 120;
          shown[i].style.transform =
            `translate(${item.x}px, ${item.y}px) translate(-50%, -50%) rotate(${item.angle}rad)`;
        });
        if (still) return true;
        calm += dt;
        looked += dt;
        if (held >= 0 || looked < LOOK) return false;
        looked = 0;
        const drift = Math.max(
          ...items.map(({ x, y }, i) =>
            Math.hypot(x - before[i].x, y - before[i].y)
          )
        );
        before = items.map(({ x, y }) => ({ x, y }));
        // A heap this size creeps for ages. After a while, close is enough.
        if (age < 3 || drift > (calm > 6 ? 6 : 0.6)) return false;
        if (rolling && calm < 6) return false;
        // Nothing should shoot off when it wakes up.
        for (const item of items) {
          item.px = item.x;
          item.py = item.y;
          item.spin = 0;
        }
        owed = 0;
        return true;
      },
      stop: () => {
        resize.disconnect();
        box.removeEventListener("pointermove", at);
        box.removeEventListener("pointerdown", down);
        window.removeEventListener("pointerup", up);
        window.removeEventListener("pointercancel", leave);
        box.removeEventListener("pointerleave", leave);
      },
    };
  });

  return (
    <div ref={heap} aria-hidden="true" className="absolute inset-0">
      {things.map((src) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          data-src={src}
          alt=""
          draggable={false}
          className="absolute left-0 top-0 max-w-none cursor-grab opacity-0 will-change-transform active:cursor-grabbing"
        />
      ))}
    </div>
  );
}
