"use client";

import Link from "next/link";
import { useRef } from "react";
import type { Exhibit as ExhibitData } from "@/content/museum";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { hold, letGo } from "@/lib/hand";
import { cn } from "@/lib/utils";

/** One year. While the pointer is inside, it is the pointer of that year. */
export function Exhibit({
  exhibit,
  name,
}: {
  exhibit: ExhibitData;
  name: string;
}) {
  const image = useRef<HTMLImageElement>(null);
  const shaking = useShake();
  return (
    <section
      id={exhibit.year}
      aria-labelledby={`${name}-title`}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse" && image.current)
          hold({ id: exhibit.art, element: image.current });
      }}
      onPointerLeave={letGo}
      onPointerMove={exhibit.shake ? shaking : undefined}
      className={cn(
        "relative overflow-hidden",
        DARK_GROUNDS.includes(exhibit.ground) ? "text-white" : "text-black"
      )}
      style={{ background: GROUNDS[exhibit.ground] }}
    >
      <div className="shell grid items-center gap-8 py-16 md:min-h-[34rem] md:grid-cols-[1fr_1fr] md:gap-16 md:py-20">
        <div className="flex flex-col gap-10">
          <p
            className="display -ml-1 text-[27vw] leading-[0.8] !tracking-[-0.025em] md:text-[13rem]"
            aria-hidden="true"
          >
            {exhibit.year}
          </p>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={image}
            src={`/art/${exhibit.art}.live.svg`}
            alt=""
            loading="lazy"
            className="tile-art !mb-0 !w-40 md:!w-48"
          />
        </div>
        <div className="flex max-w-md flex-col items-start gap-5">
          <h2 id={`${name}-title`} className="display text-4xl md:text-5xl">
            <span className="sr-only">{exhibit.year}: </span>
            {exhibit.title}
          </h2>
          <p className="text-lg leading-relaxed">{exhibit.text}</p>
          {exhibit.try && (
            <p className="text-lg font-bold pointer-coarse:hidden">
              {exhibit.try}
            </p>
          )}
          <Link
            href={exhibit.source.url}
            target={exhibit.source.url.startsWith("/") ? undefined : "_blank"}
            className="py-2 text-sm font-semibold underline decoration-current/40 decoration-2 underline-offset-4 hover:decoration-current"
          >
            {exhibit.source.label}
          </Link>
        </div>
      </div>
    </section>
  );
}

/**
 * Notices three quick changes of direction and presses the pointer for as long
 * as they keep coming. The shake drawing grows when it is pressed.
 */
function useShake() {
  const state = useRef({ x: 0, direction: 0, turns: [] as number[], timer: 0 });
  return (event: { clientX: number }) => {
    const memory = state.current;
    const dx = event.clientX - memory.x;
    memory.x = event.clientX;
    if (Math.abs(dx) < 5) return;
    const direction = Math.sign(dx);
    if (direction === memory.direction) return;
    memory.direction = direction;
    const now = performance.now();
    memory.turns = [...memory.turns.filter((at) => now - at < 500), now];
    if (memory.turns.length < 4) return;
    window.dispatchEvent(new PointerEvent("pointerdown"));
    window.clearTimeout(memory.timer);
    memory.timer = window.setTimeout(
      () => window.dispatchEvent(new PointerEvent("pointerup")),
      450
    );
  };
}
