"use client";

import { useEffect, useRef, useState } from "react";
import { DrawnMouse } from "./drawn-mouse";

/** The button on the side you point at gets pressed. */
export function MiniMouse({ className }: { className?: string }) {
  const [held, setHeld] = useState<number[]>([0]);
  const [turn, setTurn] = useState(0);
  return (
    <div
      className={className}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = (event.clientX - rect.left) / rect.width;
        const y = (event.clientY - rect.top) / rect.height;
        setTurn(y * 160);
        setHeld(
          x < 0.25 && y > 0.4
            ? [y > 0.6 ? 3 : 4]
            : x < 0.44
              ? [0]
              : x > 0.56
                ? [2]
                : [1]
        );
      }}
    >
      <DrawnMouse held={held} turn={turn} className="size-full" />
    </div>
  );
}

const ART = [
  "................",
  ".............oo.",
  "............oxo.",
  "...........oxxo.",
  "..........oxxo..",
  ".........oxxo...",
  "........oxxo....",
  "..oo...oxxo.....",
  "..oyo.oxxo......",
  "...oyoxxo.......",
  "....oyyo........",
  "....oyyyo.......",
  "...obooyyo......",
  "..obo..ooo......",
  ".obo............",
  ".oo.............",
];
const INKS: Record<string, string> = {
  o: "#111",
  x: "#fff",
  y: "#ff5436",
  b: "#2a4bff",
};

/** A sheet of pixels. Pass over it and it gets painted on. */
export function MiniPixels({ className }: { className?: string }) {
  const [painted, setPainted] = useState<Record<string, string>>({});
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      shapeRendering="crispEdges"
      className={className}
      onPointerMove={(event) => {
        const rect = event.currentTarget.getBoundingClientRect();
        const x = Math.floor(((event.clientX - rect.left) / rect.width) * 16);
        const y = Math.floor(((event.clientY - rect.top) / rect.height) * 16);
        const key = `${x},${y}`;
        if (x >= 0 && y >= 0 && x < 16 && y < 16 && !painted[key])
          setPainted({ ...painted, [key]: "#4b2173" });
      }}
    >
      {ART.flatMap((row, y) =>
        [...row].map((letter, x) => (
          <rect
            key={`${x},${y}`}
            x={x + 0.03}
            y={y + 0.03}
            width="0.94"
            height="0.94"
            fill={INKS[letter] ?? painted[`${x},${y}`] ?? "#6fd3a0"}
          />
        ))
      )}
    </svg>
  );
}

/** One frame after another, the way an .ani stores them. */
export function MiniFrames({ className }: { className?: string }) {
  const box = useRef<HTMLDivElement>(null);
  const [at, setAt] = useState(0);
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let timer: ReturnType<typeof setInterval> | undefined;
    const watch = new IntersectionObserver(([entry]) => {
      clearInterval(timer);
      if (entry.isIntersecting)
        timer = setInterval(() => setAt((n) => (n + 1) % 5), 420);
    });
    watch.observe(box.current!);
    return () => {
      watch.disconnect();
      clearInterval(timer);
    };
  }, []);
  return (
    <div ref={box} className={className} aria-hidden="true">
      {[256, 128, 64, 32, 16].map((size, i) => (
        <span
          key={size}
          className="flex min-w-0 flex-col items-center justify-end gap-3"
          style={{ flex: `${Math.sqrt(size)} 1 0` }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/art/penguin.live.svg"
            alt=""
            className="w-full"
            style={{ maxWidth: size * 1.4 }}
          />
          <span
            className={`w-full py-1 text-center text-sm font-black tabular-nums ${i === at ? "bg-black text-white" : "bg-black/10"}`}
          >
            {size}
          </span>
        </span>
      ))}
    </div>
  );
}
