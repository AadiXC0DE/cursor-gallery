"use client";

import Link from "next/link";
import { useRef } from "react";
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
      <picture>
        {/* Nothing to hover on a phone, so let them move on their own. */}
        <source media="(hover: none)" srcSet={`/art/${cursor.id}.live.svg`} />
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={image}
          src={`/art/${cursor.id}.svg`}
          alt=""
          loading="lazy"
          decoding="async"
          width={96}
          height={96}
          className="tile-art"
        />
      </picture>
      <span
        className={cn(
          "display absolute bottom-3 left-3 right-3 text-base leading-none md:text-lg",
          !label && "sr-only"
        )}
      >
        {cursor.name}
      </span>
    </Link>
  );
}
