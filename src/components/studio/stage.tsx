"use client";

import { useRef, useState, type KeyboardEvent, type PointerEvent } from "react";
import { GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";
import { fromCanvas, GRID, hotspot, type Design } from "./build";

type Mode = "aim" | "move" | "extra";
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};
const PAPER = Object.entries(GROUNDS).filter(([name]) =>
  [
    "sky",
    "marigold",
    "tomato",
    "mint",
    "cobalt",
    "plum",
    "bone",
    "ink",
  ].includes(name)
);

/** The drawing, huge, on its pixel grid. Around it, the real cursor. */
export function Stage({
  image,
  design,
  change,
  onFile,
}: {
  image: string;
  design: Design;
  change: (next: Partial<Design>) => void;
  onFile: (file?: File) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const from = useRef<[number, number]>([0, 0]);
  const [picked, setMode] = useState<Mode>("aim");
  const { extra } = design;
  const mode = picked === "extra" && !extra ? "aim" : picked;
  const [hx, hy] = hotspot(design);
  const clamp = (value: number, low = 0, high = GRID) =>
    Math.min(high, Math.max(low, value));

  const at = (event: PointerEvent): [number, number] => {
    const rect = box.current!.getBoundingClientRect();
    return [
      ((event.clientX - rect.left) / rect.width) * GRID,
      ((event.clientY - rect.top) / rect.height) * GRID,
    ];
  };
  const aim = (x: number, y: number) =>
    change({
      aim: fromCanvas(design, [
        clamp(Math.floor(x), 0, GRID - 1) + 0.5,
        clamp(Math.floor(y), 0, GRID - 1) + 0.5,
      ]),
    });
  const shift = (dx: number, dy: number) =>
    mode === "extra" && extra
      ? change({
          extra: {
            ...extra,
            x: clamp(extra.x + dx),
            y: clamp(extra.y + dy),
          },
        })
      : change({
          x: clamp(design.x + dx, -16, 16),
          y: clamp(design.y + dy, -16, 16),
        });

  const drag = (event: PointerEvent) => {
    if (event.type === "pointermove" && !event.buttons) return;
    const [x, y] = at(event);
    if (mode === "aim") return aim(x, y);
    if (event.type === "pointermove")
      shift(x - from.current[0], y - from.current[1]);
    from.current = [x, y];
  };
  const nudge = (event: KeyboardEvent) => {
    const step = KEYS[event.key];
    if (!step) return;
    event.preventDefault();
    if (mode === "aim") aim(hx + step[0], hy + step[1]);
    else shift(step[0], step[1]);
  };

  const modes: [Mode, string][] = [
    ["aim", "Set the hotspot"],
    ["move", "Move it"],
  ];
  if (extra) modes.push(["extra", "Move the one on top"]);
  const what = {
    aim: `Hotspot at ${Math.floor(hx)}, ${Math.floor(hy)}. Use the arrow keys to move it.`,
    move: "The drawing. Use the arrow keys to move it.",
    extra: "The one on top. Use the arrow keys to move it.",
  }[mode];

  return (
    <div
      className="flex min-h-0 min-w-0 flex-col transition-colors duration-300 [container-type:size] max-lg:aspect-[4/5]"
      style={{ background: design.ground, cursor: "var(--made)" }}
    >
      <div className="flex h-12 shrink-0 items-stretch bg-black text-sm font-semibold text-white">
        {modes.map(([id, label]) => (
          <button
            key={id}
            type="button"
            aria-pressed={mode === id}
            onClick={() => setMode(id)}
            className={cn(
              "px-4 transition-colors",
              mode === id ? "bg-white text-black" : "hover:bg-white/20"
            )}
          >
            {label}
          </button>
        ))}
        <div
          role="group"
          aria-label="Background"
          className="ml-auto hidden items-center sm:flex"
        >
          {PAPER.map(([name, color]) => (
            <button
              key={name}
              type="button"
              aria-label={`${name} background`}
              aria-pressed={design.ground === color}
              onClick={() => change({ ground: color })}
              className={cn(
                "h-full w-7 transition-[width]",
                design.ground === color && "w-11"
              )}
              style={{ background: color }}
            />
          ))}
        </div>
      </div>
      <div className="flex min-h-0 flex-1 items-center justify-center">
        <div
          ref={box}
          role="application"
          tabIndex={0}
          aria-label={what}
          onPointerDown={(event) => {
            event.currentTarget.setPointerCapture(event.pointerId);
            drag(event);
          }}
          onPointerMove={drag}
          onKeyDown={nudge}
          onDragOver={(event) => event.preventDefault()}
          onDrop={(event) => {
            event.preventDefault();
            onFile(event.dataTransfer.files[0]);
          }}
          className={cn(
            "relative size-[min(100cqw,calc(100cqh-3rem))] shrink-0 touch-none",
            mode === "aim" ? "cursor-crosshair" : "cursor-move"
          )}
          style={{
            backgroundImage:
              "linear-gradient(#0002 1px, transparent 1px), linear-gradient(90deg, #0002 1px, transparent 1px)",
            backgroundSize: `${100 / GRID}% ${100 / GRID}%`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image}
            alt=""
            draggable={false}
            className="pointer-events-none absolute inset-0 size-full"
          />
          {mode === "aim" && (
            <span
              aria-hidden="true"
              className="pointer-events-none absolute border-2 border-white bg-[#2a4bff] shadow-[0_0_0_2px_#000]"
              style={{
                left: `${(Math.floor(hx) / GRID) * 100}%`,
                top: `${(Math.floor(hy) / GRID) * 100}%`,
                width: `${100 / GRID}%`,
                height: `${100 / GRID}%`,
              }}
            />
          )}
        </div>
      </div>
    </div>
  );
}
