"use client";

import { useEffect, useRef, useState } from "react";

export interface Stop {
  year: string;
  title: string;
  art: string;
}

/**
 * The years, with the pointer of the one you are in standing on the line. It
 * follows the page, and dragging it or pressing the arrow keys moves the page.
 */
export function Timeline({ stops }: { stops: Stop[] }) {
  const range = useRef<HTMLInputElement>(null);
  const marker = useRef<HTMLImageElement>(null);
  const [current, setCurrent] = useState(0);
  const last = stops.length - 1;

  const rooms = () =>
    stops.map(({ year }) => document.getElementById(year)!).filter(Boolean);
  /** Rooms start below the header and this bar. */
  const OFFSET = 128;

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const tops = stops.map(
        ({ year }) =>
          document.getElementById(year)!.getBoundingClientRect().top - 128
      );
      // How far into which room, so the marker glides rather than jumps.
      let at = tops.findLastIndex((top) => top <= 1);
      if (at < 0) at = 0;
      const next = tops[at + 1];
      const into =
        next === undefined || tops[at] > 0
          ? 0
          : -tops[at] / (next - tops[at] || 1);
      const value = Math.min(at + into, last);
      if (range.current) range.current.value = String(value);
      if (marker.current)
        marker.current.style.left = `${(value / last) * 100}%`;
      setCurrent(Math.round(value));
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    window.addEventListener("resize", wake);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
      window.removeEventListener("resize", wake);
    };
  }, [stops, last]);

  const go = (value: number, behavior: ScrollBehavior) => {
    const all = rooms();
    const at = Math.max(0, Math.min(last, value));
    const here = all[Math.floor(at)];
    const top = here.getBoundingClientRect().top + window.scrollY - OFFSET;
    window.scrollTo({
      top: top + here.offsetHeight * (at % 1),
      behavior,
    });
  };

  const { year, title } = stops[current];
  return (
    <nav
      aria-label="Years"
      className="sticky top-16 z-30 h-16 border-y border-border bg-background"
    >
      <div className="shell flex h-full items-center gap-5">
        <p
          aria-hidden="true"
          className="display w-16 shrink-0 text-2xl tabular-nums md:hidden"
        >
          {year}
        </p>
        <div className="relative mx-5 h-full flex-1">
          <span className="absolute inset-x-0 top-5 h-0.5 bg-foreground/25" />
          <ol className="max-md:hidden">
            {stops.map((stop, i) => (
              <li
                key={stop.year}
                className="absolute top-3.5 -translate-x-1/2"
                style={{ left: `${(i / last) * 100}%` }}
              >
                <a
                  href={`#${stop.year}`}
                  aria-current={i === current ? "true" : undefined}
                  className="flex flex-col items-center gap-1.5 text-sm font-semibold tabular-nums text-muted-foreground transition-colors before:h-3.5 before:w-0.5 before:bg-current hover:text-foreground aria-[current]:text-foreground"
                >
                  {stop.year}
                </a>
              </li>
            ))}
          </ol>
          <input
            ref={range}
            type="range"
            min={0}
            max={last}
            step="any"
            defaultValue={0}
            aria-label="Year"
            aria-valuetext={`${year}, ${title}`}
            onChange={(event) => go(Number(event.target.value), "instant")}
            onKeyDown={(event) => {
              const to = {
                ArrowRight: current + 1,
                ArrowUp: current + 1,
                PageUp: current + 1,
                ArrowLeft: current - 1,
                ArrowDown: current - 1,
                PageDown: current - 1,
                Home: 0,
                End: last,
              }[event.key];
              if (to === undefined) return;
              event.preventDefault();
              go(to, "instant");
            }}
            className="peer absolute -inset-x-5 top-0 h-10 w-[calc(100%+2.5rem)] cursor-grab appearance-none bg-transparent opacity-0 active:cursor-grabbing max-md:h-full [&::-webkit-slider-thumb]:size-10 [&::-webkit-slider-thumb]:appearance-none [&::-moz-range-thumb]:size-10"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            ref={marker}
            src={`/art/${stops[current].art}.svg`}
            alt=""
            draggable={false}
            className="pointer-events-none absolute left-0 top-1 size-8 -translate-x-1/2 bg-background outline-foreground peer-focus-visible:outline-2"
          />
        </div>
      </div>
    </nav>
  );
}
