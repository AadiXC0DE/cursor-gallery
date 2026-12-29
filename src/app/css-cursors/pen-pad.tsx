"use client";

import { useRef, useState } from "react";
import { GROUNDS } from "@/lib/art/grounds";

/** Somewhere to use an image as a cursor, with a hotspot that matters. */
export function PenPad() {
  // The pack's pointers are heavy, so wait until someone comes near.
  const [near, setNear] = useState(false);
  const [lines, setLines] = useState<string[]>([]);
  const drawing = useRef(false);
  const at = (event: React.PointerEvent) => {
    const rect = event.currentTarget.getBoundingClientRect();
    return `${Math.round(event.clientX - rect.left)} ${Math.round(event.clientY - rect.top)}`;
  };
  return (
    <div
      onPointerEnter={() => setNear(true)}
      onPointerDown={(event) => {
        if (event.pointerType === "touch") return;
        drawing.current = true;
        event.currentTarget.setPointerCapture(event.pointerId);
        const point = at(event);
        setLines((before) => [...before.slice(-40), `M${point}L${point}`]);
      }}
      onPointerMove={(event) => {
        if (!drawing.current) return;
        const point = at(event);
        setLines((before) => [
          ...before.slice(0, -1),
          `${before.at(-1)}L${point}`,
        ]);
      }}
      onPointerUp={() => (drawing.current = false)}
      onPointerCancel={() => (drawing.current = false)}
      className="relative min-h-80 flex-1 select-none overflow-hidden text-black"
      style={{ background: GROUNDS.lemon, cursor: "var(--gallery-pen)" }}
    >
      {/* eslint-disable-next-line @next/next/no-css-tags */}
      {near && <link rel="stylesheet" href="/packs/gallery/vars.css" />}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/art/gallery~pen.svg"
        alt=""
        draggable={false}
        className="pointer-events-none absolute -bottom-10 -right-8 w-72"
      />
      <svg aria-hidden="true" className="absolute inset-0 size-full">
        {lines.map((line, i) => (
          <path
            key={i}
            d={line}
            fill="none"
            stroke="#18181b"
            strokeWidth={5}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ))}
      </svg>
      <p className="pointer-events-none relative max-w-60 p-6 text-lg font-bold leading-snug md:p-8">
        This pen is an image. The ink comes out where its hotspot is.
        <span className="pointer-coarse:hidden"> Draw something.</span>
      </p>
    </div>
  );
}
