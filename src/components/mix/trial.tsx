"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";
import { ROLES, type Role } from "@/lib/art/roles";
import type { Mix } from "@/lib/mix";
import { cn } from "@/lib/utils";

const THINGS = [
  { name: "One glove, left", where: "Platform 2", art: "hand" },
  { name: "A question", where: "Top deck", art: "help" },
  { name: "Pencil, chewed", where: "Under seat 14", art: "pen" },
] as const;

/**
 * A lost property office with a job for most of the set. It works like any
 * other page, so what you feel here is what your own site would feel like.
 */
export function Trial({
  mix,
  packNames,
}: {
  mix: Mix;
  packNames: Record<string, string>;
}) {
  // Real cursors are 45 KB a pack, so wait until a mouse turns up.
  const [near, setNear] = useState(false);
  const [now, setNow] = useState<Role>("arrow");
  const [asking, setAsking] = useState<"no" | "wait" | "done">("no");
  const [spot, setSpot] = useState<[number, number] | null>(null);
  const [split, setSplit] = useState(58);
  const [moved, setMoved] = useState<Record<string, number>>({});
  const [held, setHeld] = useState<string | null>(null);
  const page = useRef<HTMLDivElement>(null);
  const drag = useRef({ x: 0, from: 0 });

  useEffect(() => {
    if (asking !== "wait") return;
    const timer = setTimeout(() => {
      setAsking("done");
      setNow("arrow");
    }, 2600);
    return () => clearTimeout(timer);
  }, [asking]);

  const busy = asking === "wait";
  /** Wears a pointer for real, and says which one it is. */
  const wears = (role: Role) => ({
    "data-role": role,
    style: {
      cursor: `var(--${mix[busy ? "wait" : role]}-${busy ? "wait" : role})`,
    } as CSSProperties,
  });
  const notice = (event: React.PointerEvent) => {
    const role = (event.target as Element).closest<HTMLElement>("[data-role]")
      ?.dataset.role as Role | undefined;
    if (role && !held) setNow(role);
  };
  const shown = busy ? "wait" : held ? "grabbing" : now;

  return (
    <section aria-labelledby="trial" className="px-4 pt-16 md:pt-24">
      <h2 id="trial" className="display pb-6 text-4xl md:text-6xl">
        Give it a day’s work
      </h2>
      {near &&
        [...new Set(Object.values(mix))].map((id) => (
          <link key={id} rel="stylesheet" href={`/packs/${id}/vars.css`} />
        ))}
      <div className="grid border border-border lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div
          ref={page}
          {...wears("arrow")}
          aria-busy={busy}
          onPointerEnter={(event) => {
            if (event.pointerType !== "touch") setNear(true);
          }}
          onPointerOver={notice}
          onPointerDown={notice}
          className="min-w-0 bg-white p-5 text-black md:p-8"
        >
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b-2 border-black pb-4">
            <p
              {...wears("text")}
              className="text-2xl font-black tracking-tight"
            >
              Lost property office
            </p>
            <button
              type="button"
              {...wears("help")}
              title="Because nobody has ever lost anything before ten."
              className="min-h-11 text-sm underline decoration-dotted decoration-2 underline-offset-4"
              onClick={() => setNow("help")}
            >
              Open from ten. Why?
            </button>
          </div>
          <div
            className="grid gap-y-6 pt-6 md:grid-cols-[var(--a)_1.25rem_minmax(0,1fr)]"
            style={{ "--a": `${split}%` } as CSSProperties}
          >
            <div className="min-w-0">
              <p {...wears("text")} className="pb-4 text-sm leading-relaxed">
                Handed in this week. Slide a label to the right to put it aside.
              </p>
              <ul className="flex flex-col gap-2">
                {THINGS.map(({ name, where, art }) => {
                  const x = moved[name] ?? 0;
                  const aside = x > 70;
                  return (
                    <li key={name} className="overflow-hidden bg-[#efe8da]">
                      <div
                        role="slider"
                        tabIndex={0}
                        aria-label={`Put aside: ${name}`}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-valuenow={Math.round(x)}
                        aria-valuetext={aside ? "Put aside" : "On the shelf"}
                        data-role="grab"
                        style={{
                          ...wears(held === name ? "grabbing" : "grab").style,
                          transform: `translateX(${x}px)`,
                        }}
                        onKeyDown={(event) => {
                          const step = { ArrowRight: 100, ArrowLeft: 0 }[
                            event.key
                          ];
                          if (step === undefined) return;
                          event.preventDefault();
                          setMoved({ ...moved, [name]: step });
                        }}
                        onPointerDown={(event) => {
                          event.currentTarget.setPointerCapture(
                            event.pointerId
                          );
                          drag.current = { x: event.clientX, from: x };
                          setHeld(name);
                        }}
                        onPointerMove={(event) => {
                          if (held !== name) return;
                          const { x: start, from } = drag.current;
                          setMoved({
                            ...moved,
                            [name]: Math.max(
                              0,
                              Math.min(100, from + event.clientX - start)
                            ),
                          });
                        }}
                        onLostPointerCapture={() => {
                          setHeld(null);
                          setMoved((list) => ({
                            ...list,
                            [name]: (list[name] ?? 0) > 50 ? 100 : 0,
                          }));
                        }}
                        className={cn(
                          "flex touch-pan-y select-none items-center gap-3 border-l-8 border-black bg-[#ffb81f] p-3 focus-visible:outline-offset-[-4px]",
                          held !== name &&
                            "motion-safe:transition-transform motion-safe:duration-200"
                        )}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`/art/${mix[art]}~${art}.svg`}
                          alt=""
                          draggable={false}
                          className="size-11 shrink-0"
                        />
                        <span className="min-w-0 text-sm leading-snug">
                          <span className="block font-bold">{name}</span>
                          {aside ? "Put aside for you" : where}
                        </span>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
            <div
              role="separator"
              tabIndex={0}
              aria-label="Width of the shelf"
              aria-orientation="vertical"
              aria-valuemin={40}
              aria-valuemax={66}
              aria-valuenow={Math.round(split)}
              {...wears("ew-resize")}
              onKeyDown={(event) => {
                const by = { ArrowLeft: -3, ArrowRight: 3 }[event.key];
                if (!by) return;
                event.preventDefault();
                setSplit(Math.max(40, Math.min(66, split + by)));
              }}
              onPointerDown={(event) =>
                event.currentTarget.setPointerCapture(event.pointerId)
              }
              onPointerMove={(event) => {
                if (!event.currentTarget.hasPointerCapture(event.pointerId))
                  return;
                const box =
                  event.currentTarget.parentElement!.getBoundingClientRect();
                const at = ((event.clientX - box.left) / box.width) * 100;
                setSplit(Math.max(40, Math.min(66, at)));
              }}
              className="hidden touch-none justify-center md:flex"
            >
              <span className="w-1 bg-black" />
            </div>
            <div className="flex min-w-0 flex-col gap-3">
              <p
                className="text-sm font-bold"
                id="trial-map"
                {...wears("text")}
              >
                Where did you last see it?
              </p>
              <button
                type="button"
                aria-label="Mark a place on the map"
                {...wears("crosshair")}
                onClick={(event) => {
                  const box = event.currentTarget.getBoundingClientRect();
                  // A key press has no place, so it gets the middle.
                  setSpot(
                    event.detail
                      ? [
                          ((event.clientX - box.left) / box.width) * 100,
                          ((event.clientY - box.top) / box.height) * 100,
                        ]
                      : [50, 50]
                  );
                }}
                className="relative h-40 overflow-hidden bg-[#8be3b4]"
              >
                <svg
                  viewBox="0 0 200 100"
                  preserveAspectRatio="xMidYMid slice"
                  aria-hidden="true"
                  className="absolute inset-0 size-full"
                >
                  <path d="M-5 78Q45 52 90 74T210 58V105H-5Z" fill="#9bd6ff" />
                  <path
                    d="M-5 30H210M52 -5V62M128 -5V70M-5 -2L70 105"
                    stroke="#fff"
                    strokeWidth="7"
                    fill="none"
                  />
                  <path d="M66 6h48v16H66zM142 40h40v14h-40z" fill="#1f7a4a" />
                </svg>
                {spot && (
                  <span
                    className="absolute -ml-3 -mt-3 size-6"
                    style={{ left: `${spot[0]}%`, top: `${spot[1]}%` }}
                  >
                    <svg viewBox="0 0 24 24" aria-hidden="true">
                      <path
                        d="M4 4 20 20M20 4 4 20"
                        stroke="#000"
                        strokeWidth="6"
                      />
                    </svg>
                  </span>
                )}
              </button>
              <input
                aria-label="What did you lose?"
                placeholder="What did you lose?"
                autoComplete="off"
                {...wears("text")}
                className="h-11 w-full border-2 border-black bg-white px-3 text-base placeholder:text-black/60"
              />
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  {...wears("hand")}
                  disabled={busy}
                  onClick={() => setAsking("wait")}
                  className="min-h-11 bg-black px-4 text-sm font-bold text-white"
                >
                  <span aria-live="polite">
                    {
                      {
                        no: "Ask the clerk",
                        wait: "Looking in the back",
                        done: "Not here. Ask again",
                      }[asking]
                    }
                  </span>
                </button>
                <button
                  type="button"
                  aria-disabled="true"
                  {...wears("not-allowed")}
                  className="min-h-11 border-2 border-black/35 px-4 text-sm font-bold text-black/60"
                >
                  Claim the dog
                </button>
              </div>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-5 bg-[#ff5436] p-5 text-black lg:flex-col lg:justify-center lg:p-8 lg:text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            key={`${mix[shown]}-${shown}`}
            src={`/art/${mix[shown]}~${shown}.live.svg`}
            alt=""
            className="size-24 shrink-0 motion-safe:animate-[pop_.25s_cubic-bezier(.2,1.4,.4,1)] lg:size-52"
          />
          <div>
            <p className="display text-2xl lg:text-4xl">{ROLES[shown].label}</p>
            <p className="pt-2 text-sm font-semibold">
              On loan from {packNames[mix[shown]]}
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
