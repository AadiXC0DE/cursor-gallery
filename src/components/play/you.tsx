"use client";

import { useEffect, useRef, useState } from "react";
import { GameFrame, type Round } from "./frame";

const SIZE = 34;
/** Liars on screen for each flag. */
const CROWDS = [6, 10, 15, 21, 28, 36, 45, 56];

/** The lies an arrow can tell about where you are going. */
const LIES: ((dx: number, dy: number) => [number, number])[] = [
  (dx, dy) => [-dx, dy],
  (dx, dy) => [dx, -dy],
  (dx, dy) => [-dx, -dy],
  (dx, dy) => [dy, dx],
  (dx, dy) => [-dy, dx],
  (dx, dy) => [dy, -dx],
  (dx, dy) => [dx * 0.55, dy * 0.55],
  (dx, dy) => [dx * 1.7, dy * 1.7],
  (dx, dy) => [dx, dy * 0.2],
  (dx, dy) => [dx * 0.2, dy],
  (dx, dy) => [dx * 0.8 - dy * 0.6, dx * 0.6 + dy * 0.8],
  (dx, dy) => [dx * 0.8 + dy * 0.6, -dx * 0.6 + dy * 0.8],
];

export function You() {
  return <GameFrame id="you">{(round) => <Crowd round={round} />}</GameFrame>;
}

function Crowd({ round: { field, setStatus, finish } }: { round: Round }) {
  const [level, setLevel] = useState(0);
  const [flag, setFlag] = useState<{ x: number; y: number }>();
  const liarsBox = useRef<HTMLDivElement>(null);
  const you = useRef<HTMLImageElement>(null);
  const pointer = useRef({ x: 0, y: 0, known: false });
  const started = useRef(0);
  const crowd = CROWDS[level];

  // A new flag, well away from where the pointer really is.
  useEffect(() => {
    setStatus(`Flag ${level + 1} of ${CROWDS.length}, ${crowd + 1} arrows`);
    const { clientWidth: w, clientHeight: h } = field.current!;
    const from = pointer.current.known
      ? pointer.current
      : { x: w / 2, y: h / 2 };
    let x = 0;
    let y = 0;
    do {
      x = 80 + Math.random() * (w - 160);
      y = 110 + Math.random() * (h - 190);
    } while (Math.hypot(x - from.x, y - from.y) < Math.min(w, h) * 0.38);
    const timer = setTimeout(() => setFlag({ x, y }));
    return () => clearTimeout(timer);
  }, [level, crowd, field, setStatus]);

  useEffect(() => {
    const box = field.current!;
    if (!flag) return;
    const { clientWidth: w, clientHeight: h } = box;
    const liars = [...liarsBox.current!.children].map((element, i) => ({
      element: element as HTMLElement,
      lie: LIES[i % LIES.length],
      x: Math.random() * w,
      y: Math.random() * h,
    }));
    // Walk off one side, come back on the other.
    const wrap = (value: number, size: number) =>
      ((value % size) + size) % size;
    const paint = () => {
      for (const { element, x, y } of liars)
        element.style.transform = `translate(${x}px, ${y}px)`;
      const { x, y, known } = pointer.current;
      you.current!.style.transform = `translate(${x}px, ${y}px)`;
      you.current!.hidden = !known;
    };
    paint();

    const move = (event: globalThis.PointerEvent) => {
      const rect = box.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      const { known, x: beforeX, y: beforeY } = pointer.current;
      pointer.current = { x, y, known: true };
      if (!started.current) started.current = performance.now();
      if (known)
        for (const liar of liars) {
          const [lx, ly] = liar.lie(x - beforeX, y - beforeY);
          liar.x = wrap(liar.x + lx, w);
          liar.y = wrap(liar.y + ly, h);
        }
      paint();
      if (Math.hypot(x - flag.x, y - flag.y) > 26) return;
      if (level + 1 === CROWDS.length)
        return finish(performance.now() - started.current);
      setFlag(undefined);
      setLevel(level + 1);
    };
    const leave = () => {
      pointer.current.known = false;
      paint();
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerleave", leave);
    return () => {
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
    };
  }, [flag, level, field, finish]);

  const arrow = {
    src: "/art/gallery~arrow.svg",
    width: SIZE,
    height: SIZE,
    draggable: false,
    // The tip of the drawing sits at 4, 3 of 32.
    style: { left: (-4 / 32) * SIZE, top: (-3 / 32) * SIZE },
    className: "pointer-events-none absolute will-change-transform",
  };

  return (
    <div className="nothing-to-point-with absolute inset-0">
      {flag && (
        <svg
          viewBox="0 0 40 40"
          className="absolute size-14 motion-safe:animate-[pop_0.25s_ease-out]"
          style={{ left: flag.x - 28, top: flag.y - 28 }}
          aria-hidden="true"
        >
          <path
            d="M12 36 V5"
            stroke="#111"
            strokeWidth="3.4"
            strokeLinecap="round"
          />
          <path
            d="M13.5 6 L33 12.5 L13.5 20 Z"
            fill="#ff5436"
            stroke="#111"
            strokeWidth="2.6"
            strokeLinejoin="round"
          />
        </svg>
      )}
      <div ref={liarsBox}>
        {Array.from({ length: crowd }, (_, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} alt="" {...arrow} />
        ))}
      </div>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img ref={you} alt="" {...arrow} hidden />
    </div>
  );
}
