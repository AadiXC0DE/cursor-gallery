"use client";

import { Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { frameUrl } from "./export";
import { holdsOf, MAX_FRAMES, type Drawing } from "./model";

const HOLES = {
  backgroundImage:
    "repeating-linear-gradient(90deg, #efe8da 0 10px, transparent 10px 22px)",
};

/** The frames, on film. Drag one to move it, or hold Alt and use the arrows. */
export function Strip({
  drawing,
  at,
  onLook,
  onReorder,
  onAdd,
}: {
  drawing: Drawing;
  at: number;
  onLook: (at: number) => void;
  onReorder: (from: number, to: number) => void;
  onAdd: () => void;
}) {
  const [dragged, setDragged] = useState<number | null>(null);
  const [over, setOver] = useState<number | null>(null);
  const list = useRef<HTMLOListElement>(null);
  const holds = holdsOf(drawing);

  // Keep the chosen frame in sight without moving the page.
  useEffect(() => {
    const box = list.current!;
    const item = box.children[at] as HTMLElement | undefined;
    if (!item) return;
    const left = item.offsetLeft - box.offsetLeft;
    if (left < box.scrollLeft) box.scrollLeft = left;
    else if (left + item.offsetWidth > box.scrollLeft + box.clientWidth)
      box.scrollLeft = left + item.offsetWidth - box.clientWidth;
  }, [at, drawing.frames.length]);

  return (
    <div className="flex h-full min-w-0 flex-col justify-between gap-2 bg-black py-2.5">
      <div aria-hidden="true" className="h-2 shrink-0" style={HOLES} />
      <ol
        ref={list}
        aria-label="Frames"
        className="no-scrollbar flex min-w-0 gap-2 overflow-x-auto px-2"
      >
        {drawing.frames.map((frame, i) => (
          <li key={i} className="shrink-0">
            <button
              type="button"
              draggable
              aria-label={`Frame ${i + 1} of ${drawing.frames.length}, held for ${holds[i]}`}
              aria-pressed={i === at}
              onClick={() => onLook(i)}
              onDragStart={(event) => {
                event.dataTransfer.effectAllowed = "move";
                event.dataTransfer.setData("text/plain", String(i));
                setDragged(i);
              }}
              onDragOver={(event) => {
                if (dragged === null) return;
                event.preventDefault();
                setOver(i);
              }}
              onDrop={(event) => {
                event.preventDefault();
                if (dragged !== null && dragged !== i) onReorder(dragged, i);
              }}
              onDragEnd={() => {
                setDragged(null);
                setOver(null);
              }}
              className={cn(
                "flex h-24 w-20 flex-col items-center justify-between bg-[#efe8da] p-1.5 outline-offset-[-4px] focus-visible:outline-4 focus-visible:outline-[#2a4bff]",
                i === at && "bg-[#ffb81f]",
                dragged === i && "opacity-40",
                over === i &&
                  dragged !== null &&
                  dragged !== i &&
                  (dragged < i
                    ? "border-r-8 border-[#ff5436]"
                    : "border-l-8 border-[#ff5436]")
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={frameUrl(frame, drawing.size)}
                alt=""
                draggable={false}
                className="size-16"
              />
              <span
                aria-hidden="true"
                className="flex w-full justify-between px-0.5 text-xs font-black leading-none text-black"
              >
                {i + 1}
                {holds[i] > 1 && <span>x{holds[i]}</span>}
              </span>
            </button>
          </li>
        ))}
        {/* The rest of the roll, not exposed yet. */}
        {Array.from({ length: MAX_FRAMES - drawing.frames.length }, (_, i) => (
          <li key={`spare-${i}`} className="shrink-0">
            {i ? (
              <div className="h-24 w-20 bg-[#26262b]" />
            ) : (
              <button
                type="button"
                title="New frame (N)"
                aria-label="New frame"
                onClick={onAdd}
                className="flex h-24 w-20 items-center justify-center bg-[#26262b] text-white transition-colors hover:bg-[#3f3f47]"
              >
                <Plus className="size-7" aria-hidden="true" />
              </button>
            )}
          </li>
        ))}
      </ol>
      <div aria-hidden="true" className="h-2 shrink-0" style={HOLES} />
    </div>
  );
}
