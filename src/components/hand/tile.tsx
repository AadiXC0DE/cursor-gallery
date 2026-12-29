"use client";

import Link from "next/link";
import { useRef } from "react";
import { useAwake } from "@/components/hand/use-awake";
import { hold, letGo } from "@/lib/hand";
import { DARK_GROUNDS, GROUNDS, type Ground } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";

export interface TileCursor {
  id: string;
  name: string;
  ground: Ground;
}

/** A cursor on its ground. Hover to pick it up, click for its page. */
export function Tile({
  cursor,
  label = true,
  className,
}: {
  cursor: TileCursor;
  label?: boolean;
  className?: string;
}) {
  const image = useRef<HTMLImageElement>(null);
  const awake = useAwake(image);
  return (
    <Link
      href={`/cursors/${cursor.id}`}
      prefetch={false}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && image.current)
          hold({ id: cursor.id, element: image.current });
      }}
      onPointerLeave={letGo}
      className={cn(
        "tile group relative flex aspect-square items-center justify-center",
        DARK_GROUNDS.includes(cursor.ground) ? "text-white" : "text-black",
        className
      )}
      style={{ background: GROUNDS[cursor.ground] }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={image}
        src={`/art/${cursor.id}.${awake ? "live." : ""}svg`}
        alt=""
        loading="lazy"
        decoding="async"
        width={96}
        height={96}
        className={cn(
          "tile-art",
          cursor.name.length > 13 && label && "max-sm:!mb-[24%]"
        )}
      />
      <span
        className={cn(
          "display absolute bottom-3 left-3 right-3 text-base leading-none md:text-lg",
          // A long name takes two lines, and they mustn't reach the drawing.
          cursor.name.length > 11 && "max-sm:text-sm max-sm:leading-none",
          !label && "sr-only"
        )}
      >
        {cursor.name}
      </span>
    </Link>
  );
}
