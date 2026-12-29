"use client";

import { useRef, type ReactNode } from "react";
import { useLoop } from "@/components/hero/use-loop";

/** Arrows are drawn leaning 22.5 degrees left of straight up. */
const LEAN = (-112.5 * Math.PI) / 180;
const GAP = 72;

interface Head {
  x: number;
  y: number;
  /** Where it is standing right now, after making room. */
  dx: number;
  dy: number;
  angle: number;
  spin: number;
  size: number;
  art: number;
  hop: number;
}

/**
 * A crowd of arrows, one from every pack, and all of them stare at your
 * pointer. When you hold still, something else walks past and they watch that.
 */
export function Crowd({
  arrows,
  stars,
  children,
}: {
  /** Drawings of arrows. */
  arrows: string[];
  /** Cursors that take turns walking through. */
  stars: string[];
  /** Anything marked `data-clear` is given room. */
  children: ReactNode;
}) {
  const root = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const star = useRef<HTMLImageElement>(null);

  useLoop(root, (box, still, wake) => {
    const board = canvas.current!;
    const walker = star.current!;
    const pen = board.getContext("2d")!;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const sprites: (HTMLCanvasElement | undefined)[] = [];
    let heads: Head[] = [];
    let width = 0;
    let height = 0;

    arrows.forEach((src, i) => {
      const image = new Image();
      image.onload = () => {
        // Drawing a bitmap is far cheaper than drawing an SVG every frame.
        const sprite = document.createElement("canvas");
        sprite.width = sprite.height = 64 * ratio;
        sprite
          .getContext("2d")!
          .drawImage(image, 0, 0, sprite.width, sprite.height);
        sprites[i] = sprite;
        wake();
      };
      image.src = src;
    });

    const layout = () => {
      width = box.clientWidth;
      height = box.clientHeight;
      board.width = width * ratio;
      board.height = height * ratio;
      const origin = box.getBoundingClientRect();
      const clear = [...box.querySelectorAll("[data-clear]")].flatMap((el) => {
        const lines = el.querySelectorAll(":scope > .block");
        return (lines.length ? [...lines] : [el]).map((line) => {
          const range = document.createRange();
          range.selectNodeContents(line);
          const rect = range.getBoundingClientRect();
          return {
            left: rect.left - origin.left - 34,
            right: rect.right - origin.left + 34,
            top: rect.top - origin.top - 26,
            bottom: rect.bottom - origin.top + 30,
          };
        });
      });
      const gap = width < 640 ? 56 : GAP;
      const next: Head[] = [];
      let row = 0;
      for (let y = 64 + gap * 0.55; y < height + gap / 2; y += gap * 0.88) {
        const shift = row++ % 2 ? gap / 2 : 0;
        for (let x = shift; x < width + gap / 2; x += gap) {
          if (
            clear.some(
              (r) => x > r.left && x < r.right && y > r.top && y < r.bottom
            )
          )
            continue;
          const n = next.length;
          next.push({
            x,
            y,
            dx: 0,
            dy: 0,
            angle: -Math.PI / 2,
            spin: 0,
            size: gap * (0.62 + ((n * 7) % 5) * 0.045),
            // Shuffled by position, so no pattern shows.
            art: Math.floor(
              Math.abs(Math.sin(x * 12.9898 + y * 78.233) * 43758.5) %
                arrows.length
            ),
            hop: -1,
          });
        }
      }
      heads = next;
      wake();
    };
    layout();
    const resize = new ResizeObserver(layout);
    resize.observe(box);
    document.fonts?.ready.then(layout);

    let mouse: { x: number; y: number } | null = null;
    let quietSince = -1e9;
    let wave: { x: number; y: number; at: number } | null = null;
    let turn = 0;
    let offstage = true;

    const move = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      mouse = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      quietSince = performance.now();
    };
    const leave = () => {
      quietSince = -1e9;
    };
    const down = (event: PointerEvent) => {
      move(event);
      wave = { ...mouse!, at: performance.now() };
    };
    if (!still) {
      box.addEventListener("pointermove", move, { passive: true });
      box.addEventListener("pointerleave", leave);
      box.addEventListener("pointerdown", down);
    }

    const step = (time: number, dt: number) => {
      const yours = mouse && time - quietSince < 3500;
      // It walks round the headline, so the crowd is always between them.
      const t = still ? 5.5 : time / 6500;
      const path = {
        x: width / 2 + Math.cos(t) * width * 0.42,
        y: height * 0.54 + Math.sin(t) * height * 0.36,
      };
      const target = yours ? mouse! : path;

      const away = !!yours;
      if (away !== offstage) {
        offstage = away;
        walker.style.opacity = away ? "0" : "1";
        if (!away) walker.src = stars[turn++ % stars.length];
      }
      walker.style.transform = `translate(${path.x - 40}px, ${path.y - 40}px) rotate(${still ? 0 : Math.sin(time / 130) * 5}deg)`;

      pen.setTransform(ratio, 0, 0, ratio, 0, 0);
      pen.clearRect(0, 0, width, height);
      for (const head of heads) {
        const dx = target.x - head.x;
        const dy = target.y - head.y;
        const far = Math.hypot(dx, dy) || 1;
        // Turn the short way round. People further back are slower to notice.
        const want = Math.atan2(dy, dx);
        let off = want - head.angle;
        off = Math.atan2(Math.sin(off), Math.cos(off));
        if (still) head.angle = want;
        else {
          const pull = 170 / (1 + far / 420);
          head.spin += (off * pull - head.spin * 13) * dt;
          head.angle += head.spin * dt;
        }
        // Step back to make room.
        const room = Math.max(0, 1 - far / 130);
        const ease = still ? 1 : Math.min(1, dt * 12);
        head.dx += ((-dx / far) * room * 46 - head.dx) * ease;
        head.dy += ((-dy / far) * room * 46 - head.dy) * ease;

        let lift = 0;
        if (wave) {
          const late =
            (time - wave.at) / 1000 -
            Math.hypot(head.x - wave.x, head.y - wave.y) / 1100;
          if (late > 0 && late < 0.42) lift = Math.sin((late / 0.42) * Math.PI);
        }
        const sprite = sprites[head.art];
        if (!sprite) continue;
        const size = head.size * (1 + lift * 0.45 + room * 0.25);
        pen.save();
        pen.translate(head.x + head.dx, head.y + head.dy - lift * 26);
        pen.rotate(head.angle - LEAN);
        pen.drawImage(sprite, -size / 2, -size / 2, size, size);
        pen.restore();
      }
      // Without motion it is a photograph: one pose, looking at the walker.
      return still;
    };

    return {
      step,
      stop: () => {
        resize.disconnect();
        box.removeEventListener("pointermove", move);
        box.removeEventListener("pointerleave", leave);
        box.removeEventListener("pointerdown", down);
      },
    };
  });

  return (
    <section
      ref={root}
      className="relative flex min-h-[36rem] items-center justify-center overflow-hidden px-4 pb-10 pt-24 md:min-h-[42rem]"
    >
      <canvas
        ref={canvas}
        aria-hidden="true"
        className="absolute inset-0 size-full"
      />
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={star}
        src={stars[0]}
        alt=""
        className="pointer-events-none absolute left-0 top-0 z-[5] size-20 opacity-0 max-sm:hidden transition-opacity duration-300"
      />
      <div className="pointer-events-none relative z-10">{children}</div>
    </section>
  );
}
