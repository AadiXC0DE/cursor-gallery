"use client";

import { Lock, LockOpen } from "lucide-react";
import { useEffect, useRef } from "react";
import { ROLES, ROLE_IDS, type Role } from "@/lib/art/roles";
import type { Mix } from "@/lib/mix";
import { packCell, packRow } from "@/lib/sheet";
import { cn } from "@/lib/utils";

/** One pull of the handle. */
export interface Spin {
  id: number;
  from: Mix;
  roles: Role[];
}

/** How long reel number `at` turns before it stops. */
export const spinTime = (at: number) => 650 + at * 105;

const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

/** The big ones. Everything else gets a single cell. */
const SPAN: Partial<Record<Role, string>> = {
  arrow: "col-span-2 row-span-2 lg:col-span-3 lg:row-span-3",
  hand: "col-span-2 row-span-2",
  wait: "max-lg:col-span-2",
};

/** Seventeen pointers standing together. Each one is a button and a reel. */
export function Stage({
  mix,
  ids,
  open,
  locked,
  spin,
  onOpen,
  onLock,
  onNear,
}: {
  mix: Mix;
  ids: string[];
  open: Role | null;
  locked: Role[];
  spin: Spin | null;
  onOpen: (role: Role) => void;
  onLock: (role: Role) => void;
  onNear: (pack: string) => void;
}) {
  const root = useRef<HTMLDivElement>(null);

  // Whatever is near the pointer swells, like a crowd leaning in.
  useEffect(() => {
    const box = root.current!;
    if (calm()) return;
    const arts = [...box.querySelectorAll<HTMLElement>("[data-art]")];
    let frame = 0;
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch" || frame) return;
      const { clientX, clientY } = event;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const rects = arts.map((art) =>
          art.parentElement!.getBoundingClientRect()
        );
        arts.forEach((art, i) => {
          const { left, top, width, height } = rects[i];
          const dx = clientX - left - width / 2;
          const dy = clientY - top - height / 2;
          const near = Math.max(0, 1 - Math.hypot(dx, dy) / 260);
          const lean = Math.max(-1, Math.min(1, dx / 200)) * near * 9;
          art.style.transform = `scale(${1 + near * near * 0.2}) rotate(${lean}deg)`;
        });
      });
    };
    const leave = () => {
      cancelAnimationFrame(frame);
      frame = 0;
      for (const art of arts) art.style.transform = "";
    };
    box.addEventListener("pointermove", move, { passive: true });
    box.addEventListener("pointerleave", leave);
    return () => {
      leave();
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      ref={root}
      role="group"
      aria-label="Your seventeen pointers"
      className="grid min-h-0 flex-1 grid-cols-4 [grid-auto-flow:dense] max-lg:auto-rows-[minmax(5.5rem,24vw)] sm:max-lg:auto-rows-[9rem] lg:grid-cols-7 lg:grid-rows-4"
    >
      {ROLE_IDS.map((role, i) => {
        const kept = locked.includes(role);
        const on = open === role;
        return (
          <div
            key={role}
            className={cn("group/cell relative min-h-0 min-w-0", SPAN[role])}
          >
            <button
              type="button"
              id={`mix-${role}`}
              aria-pressed={on}
              aria-label={`${ROLES[role].label}. Change it`}
              onPointerEnter={() => onNear(mix[role])}
              onClick={() => onOpen(role)}
              style={{ cursor: `var(--${mix[role]}-${role}, pointer)` }}
              className={cn(
                "absolute inset-0 flex scroll-mb-80 scroll-mt-24 items-center justify-center overflow-hidden p-[9%] transition-colors focus-visible:z-10 focus-visible:outline-offset-[-4px] focus-visible:outline-current",
                on
                  ? "shadow-[inset_0_0_0_4px_currentColor]"
                  : "hover:bg-black/10"
              )}
            >
              <Reel
                role={role}
                column={i}
                pack={mix[role]}
                ids={ids}
                spin={spin}
              />
            </button>
            <button
              type="button"
              aria-pressed={kept}
              aria-label={`Keep ${ROLES[role].label} when shuffling`}
              title={kept ? "Kept. Let it go" : "Keep this one"}
              onClick={() => onLock(role)}
              className={cn(
                "absolute right-0 top-0 z-10 flex size-9 items-center justify-center focus-visible:opacity-100 focus-visible:outline-offset-[-3px]",
                kept
                  ? "bg-black text-white"
                  : "opacity-0 hover:bg-black hover:text-white group-hover/cell:opacity-100 pointer-coarse:hidden"
              )}
            >
              {kept ? (
                <Lock className="size-4" aria-hidden="true" />
              ) : (
                <LockOpen className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        );
      })}
    </div>
  );
}

function Reel({
  role,
  column,
  pack,
  ids,
  spin,
}: {
  role: Role;
  column: number;
  pack: string;
  ids: string[];
  spin: Spin | null;
}) {
  const art = useRef<HTMLImageElement>(null);
  const reel = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const at = spin?.roles.indexOf(role) ?? -1;
    if (!spin || at < 0 || calm()) return;
    const image = art.current!;
    const strip = reel.current!;
    const show = () => {
      strip.style.visibility = "hidden";
      image.style.visibility = "";
    };
    const to = ids.indexOf(pack);
    // The strip repeats, so a few whole turns further on is where it started.
    const from = ids.indexOf(spin.from[role]) + ids.length * (2 + (at >> 2));
    strip.style.visibility = "visible";
    image.style.visibility = "hidden";
    const turn = strip.animate(
      {
        backgroundPositionY: [
          packRow(from, ids.length),
          packRow(to - 0.18, ids.length),
          packRow(to, ids.length),
        ],
        offset: [0, 0.88, 1],
        easing: ["cubic-bezier(0.3, 0.5, 0.35, 1)", "ease-out", "linear"],
      },
      { duration: spinTime(at), fill: "forwards" }
    );
    turn.onfinish = show;
    return () => {
      turn.onfinish = null;
      turn.cancel();
      show();
    };
    // `pack` changes with `spin`, and picking by hand should not spin.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spin]);

  return (
    <span
      data-art
      className="relative block aspect-square max-h-full w-full max-w-full transition-transform duration-200 ease-out [container-type:size] max-lg:h-full max-lg:w-auto lg:h-full lg:w-auto"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        ref={art}
        key={pack}
        src={`/art/${pack}~${role}.svg`}
        alt=""
        draggable={false}
        className="absolute inset-0 size-full motion-safe:animate-[pop_.3s_cubic-bezier(.2,1.4,.4,1)]"
      />
      <span
        ref={reel}
        aria-hidden="true"
        className="absolute inset-0"
        style={{
          visibility: "hidden",
          // Only asked for once there is something to spin.
          ...(spin
            ? packCell(column, ids.indexOf(pack), ROLE_IDS.length, ids.length)
            : {}),
        }}
      />
    </span>
  );
}
