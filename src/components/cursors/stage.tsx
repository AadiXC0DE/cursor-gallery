"use client";

import { useRef, type ReactNode } from "react";
import type { TileCursor } from "@/components/hand/tile";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { hold, letGo } from "@/lib/hand";
import { cn } from "@/lib/utils";

/** The top of a cursor's page: the drawing, big, and things to try it on. */
export function Stage({
  cursor,
  children,
}: {
  cursor: TileCursor;
  children: ReactNode;
}) {
  const image = useRef<HTMLImageElement>(null);
  const dark = DARK_GROUNDS.includes(cursor.ground);
  return (
    <section
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && image.current)
          hold({ id: cursor.id, element: image.current });
      }}
      onPointerLeave={letGo}
      className={cn(
        "grid min-h-[38rem] pt-16 lg:min-h-[44rem] lg:grid-cols-2",
        dark ? "text-white" : "text-black"
      )}
      style={{ background: GROUNDS[cursor.ground] }}
    >
      <div className="flex items-center justify-center px-6 pt-12 lg:py-16">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={image}
          src={`/art/${cursor.id}.live.svg`}
          alt={`${cursor.name} cursor`}
          width={340}
          height={340}
          className="tile-art !mb-0 !w-[min(21rem,58vw)]"
        />
      </div>
      <div className="flex flex-col justify-center gap-8 px-4 py-12 sm:px-8 lg:pr-16">
        {children}
      </div>
    </section>
  );
}

/** Ordinary page furniture, because that is where a cursor has to work. */
export function Bench({ dark }: { dark: boolean }) {
  const line = dark ? "border-white/40" : "border-black/40";
  return (
    <div
      className="flex max-w-md flex-wrap items-center gap-x-5 gap-y-4 text-sm font-semibold pointer-coarse:hidden"
      aria-label="Things to try the cursor on"
      role="group"
    >
      <button type="button" className={cn("h-10 border-2 px-4", line)}>
        A button
      </button>
      <label className="flex items-center gap-2">
        <input type="checkbox" className="size-4 accent-current" />A checkbox
      </label>
      <input
        aria-label="A text field"
        placeholder="A field"
        className={cn(
          "h-10 w-28 border-b-2 bg-transparent outline-none placeholder:text-current placeholder:opacity-70",
          line
        )}
      />
      <span className="opacity-70">Plain text</span>
    </div>
  );
}
