"use client";

import { useRef } from "react";
import type { TileCursor } from "@/components/hand/tile";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { hold, letGo } from "@/lib/hand";
import { cn } from "@/lib/utils";

/** The cursor from the code beside it. Come in and it is yours. */
export function LiveCursor({ cursor }: { cursor: TileCursor }) {
  const image = useRef<HTMLImageElement>(null);
  const dark = DARK_GROUNDS.includes(cursor.ground);
  return (
    <div
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && image.current)
          hold({ id: cursor.id, element: image.current });
      }}
      onPointerLeave={letGo}
      className={cn(
        "relative flex min-h-96 flex-col items-center justify-center gap-6 overflow-hidden p-6",
        dark ? "text-white" : "text-black"
      )}
      style={{ background: GROUNDS[cursor.ground] }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={image}
        src={`/art/${cursor.id}.live.svg`}
        alt={`${cursor.name} cursor`}
        className="tile-art !mb-0 !w-56"
      />
      <button type="button" className={dark ? "btn-paper" : "btn-ink"}>
        Press me
      </button>
    </div>
  );
}
