"use client";

import { useEffect, useRef, useState } from "react";
import { burst, onReshape, play, squash } from "./feel";
import { GameFrame, type Round } from "./frame";

const SIZE = 34;
/** Liars on screen for each flag. */
const CROWDS = [6, 10, 15, 21, 28, 36, 45, 56];
/** Seconds before another arrow has had enough. Less for every flag. */
const patience = (level: number) => 26 - level;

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
  const [moved, setMoved] = useState(false);
  const liarsBox = useRef<HTMLDivElement>(null);
  const you = useRef<HTMLImageElement>(null);
  const pointer = useRef({ x: 0, y: 0, known: false });
  const started = useRef(0);
  const crowd = CROWDS[level];

  // A new flag, well away from where the pointer really is.
  useEffect(() => {
    setStatus(`Flag ${level + 1} of ${CROWDS.length}, ${crowd + 1} arrows`);
    const box = field.current!;
    const plant = () => {
      const { clientWidth: w, clientHeight: h } = box;
      const from = pointer.current.known
        ? pointer.current
        : { x: w / 2, y: h / 2 };
      let x = 0;
      let y = 0;
      do {
        x = 60 + Math.random() * (w - 120);
        y = 110 + Math.random() * (h - 190);
      } while (Math.hypot(x - from.x, y - from.y) < Math.min(w, h) * 0.38);
      setFlag({ x, y });
    };
    // A breath between two flags, to see which one you were.
    const timer = setTimeout(plant, level ? 260 : 0);
    // A turned phone would leave the flag off the screen.
    const stop = onReshape(box, plant);
    return () => {
      clearTimeout(timer);
      stop();
    };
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
    let over = 0;
    let waiting = started.current ? performance.now() : 0;
    let finger: { x: number; y: number } | null = null;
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

    const go = (x: number, y: number) => {
      if (over) return;
      const { known, x: beforeX, y: beforeY } = pointer.current;
      pointer.current = { x, y, known: true };
      if (!started.current) started.current = performance.now();
      if (!waiting) {
        waiting = performance.now();
        setMoved(true);
      }
      if (known)
        for (const liar of liars) {
          const [lx, ly] = liar.lie(x - beforeX, y - beforeY);
          liar.x = wrap(liar.x + lx, w);
          liar.y = wrap(liar.y + ly, h);
        }
      paint();
      if (Math.hypot(x - flag.x, y - flag.y) > 26) return;
      play("hit");
      squash(you.current, 0.6);
      burst(box, flag.x, flag.y, ["gallery~arrow"], 7, 26);
      if (level + 1 === CROWDS.length)
        return finish(performance.now() - started.current);
      setFlag(undefined);
      setLevel(level + 1);
    };

    const move = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      const x = event.clientX - rect.left;
      const y = event.clientY - rect.top;
      if (event.pointerType !== "touch") return go(x, y);
      // A finger would give the answer away, so the field is a trackpad.
      if (!finger) return;
      const me = pointer.current.known
        ? pointer.current
        : { x: w / 2, y: h / 2 };
      const nx = me.x + (x - finger.x) * 1.4;
      const ny = me.y + (y - finger.y) * 1.4;
      finger = { x, y };
      go(Math.max(0, Math.min(w - 6, nx)), Math.max(0, Math.min(h - 6, ny)));
    };
    const down = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      finger = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    };
    const leave = (event: PointerEvent) => {
      finger = null;
      if (event.pointerType === "touch") return;
      pointer.current.known = false;
      paint();
    };

    const watch = setInterval(() => {
      if (!waiting || over) return;
      const left = patience(level) - (performance.now() - waiting) / 1000;
      if (left <= 6)
        setStatus(
          `Flag ${level + 1} of ${CROWDS.length}, another arrow takes it in ${Math.max(0, Math.ceil(left))} s`
        );
      if (left > 0) return;
      // The nearest liar goes and gets it.
      const thief = liars.reduce((a, b) =>
        Math.hypot(a.x - flag.x, a.y - flag.y) <
        Math.hypot(b.x - flag.x, b.y - flag.y)
          ? a
          : b
      );
      thief.element.style.transition = "transform 0.35s ease-in";
      thief.element.style.transform = `translate(${flag.x}px, ${flag.y}px) scale(1.8)`;
      play("miss");
      over = window.setTimeout(
        () =>
          finish(0, {
            lost: true,
            note: `You got to flag ${level + 1} of ${CROWDS.length}.`,
          }),
        1000
      );
    }, 200);

    box.addEventListener("pointermove", move);
    box.addEventListener("pointerdown", down);
    box.addEventListener("pointerleave", leave);
    return () => {
      clearInterval(watch);
      clearTimeout(over);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerdown", down);
      box.removeEventListener("pointerleave", leave);
    };
  }, [flag, level, field, finish, setStatus]);

  const arrow = {
    src: "/art/gallery~arrow.svg",
    width: SIZE,
    height: SIZE,
    draggable: false,
    // The tip of the drawing sits at 4, 3 of 32.
    style: {
      left: (-4 / 32) * SIZE,
      top: (-3 / 32) * SIZE,
      transformOrigin: "12% 9%",
    },
    className: "pointer-events-none absolute will-change-transform",
  };

  return (
    <div className="nothing-to-point-with absolute inset-0">
      {!moved && (
        <p className="display absolute inset-x-5 top-[38%] text-center text-4xl md:text-7xl">
          Wiggle to find yourself
        </p>
      )}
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
