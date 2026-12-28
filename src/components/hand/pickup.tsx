"use client";

import { useRef, type ReactNode } from "react";
import { hold, letGo } from "@/lib/hand";
import { cn } from "@/lib/utils";

/** A drawing you can pick up that isn't a link to anywhere. */
export function Pickup({
  art,
  className,
  imageClassName,
  children,
}: {
  art: string;
  className?: string;
  imageClassName?: string;
  children?: ReactNode;
}) {
  const image = useRef<HTMLImageElement>(null);
  return (
    <div
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && image.current)
          hold({ id: art, element: image.current });
      }}
      onPointerLeave={letGo}
      className={className}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={image}
        src={`/art/${art}.svg`}
        alt=""
        loading="lazy"
        className={cn("tile-art !mb-0", imageClassName)}
      />
      {children}
    </div>
  );
}
