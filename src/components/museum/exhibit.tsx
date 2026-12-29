"use client";

import Link from "next/link";
import { useRef } from "react";
import { Scene, type Actor, type Does } from "@/components/site/scene";
import type { Exhibit as ExhibitData } from "@/content/museum";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { hold, letGo } from "@/lib/hand";
import { cn } from "@/lib/utils";

const HABITS: Does[] = ["hop", "look", "slide", "flee", "hop", "look", "slide"];

/** The bottom edge: a whole row of the pointer of that year. */
function row(art: string, year: string): Actor[] {
  const does = HABITS[Number(year) % HABITS.length];
  return Array.from({ length: 13 }, (_, i) => ({
    art,
    x: i * 8.4,
    y: i % 2 ? 84 : 66,
    size: 12,
    does,
    by: does === "slide" ? (i % 2 ? 0.1 : -0.1) : does === "hop" ? 0.7 : 0.4,
  }));
}

/** One year. While the pointer is inside, it is the pointer of that year. */
export function Exhibit({
  exhibit,
  name,
  flip = false,
}: {
  exhibit: ExhibitData;
  name: string;
  /** Hangs the exhibit on the right instead. */
  flip?: boolean;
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
        "relative flex scroll-mt-32 flex-col overflow-hidden md:min-h-[calc(100svh-8rem)]",
        DARK_GROUNDS.includes(exhibit.ground) ? "text-white" : "text-black"
      )}
      style={{ background: GROUNDS[exhibit.ground] }}
    >
      <p
        className={cn(
          "display absolute top-6 text-[31vw] leading-[0.8] !tracking-[-0.025em] md:text-[23vw]",
          flip ? "left-2 md:left-6" : "left-2 md:left-auto md:right-10"
        )}
        aria-hidden="true"
      >
        {exhibit.year}
      </p>
      <div className="shell relative grid flex-1 items-end gap-6 pb-36 pt-[31vw] md:grid-cols-12 md:pb-48 md:pt-24">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          ref={image}
          src={`/art/${exhibit.art}.live.svg`}
          alt=""
          fetchPriority="low"
          className={cn(
            "tile-art !mb-0 !w-[min(82vw,26rem)] md:col-span-7 md:!w-[min(46vw,72svh)]",
            flip
              ? "justify-self-end md:order-2 md:-mr-6"
              : "justify-self-center md:-ml-6 md:justify-self-start"
          )}
        />
        <div
          className={cn(
            "flex max-w-md flex-col items-start gap-5 md:col-span-5 md:pt-[17vw]",
            flip && "md:order-1"
          )}
        >
          <h2 id={`${name}-title`} className="display text-5xl md:text-6xl">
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
      <Scene
        actors={row(exhibit.art, exhibit.year)}
        className="top-auto h-28 md:h-40"
      />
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
