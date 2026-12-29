"use client";

import { Lock, LockOpen, X } from "lucide-react";
import { useEffect, useRef } from "react";
import type { PackSummary } from "@/components/packs/specimen";
import { GROUNDS } from "@/lib/art/grounds";
import { ROLES, type Role } from "@/lib/art/roles";
import { cn } from "@/lib/utils";
import { withFriends } from "./themes";

/** What each pointer is for, for people who have never had to name them. */
const JOBS: Record<Role, string> = {
  arrow: "The one you see all day.",
  hand: "Says this can be pressed.",
  text: "Says there are words here.",
  wait: "Nothing works until it stops.",
  progress: "Busy, but carry on.",
  help: "There is an explanation, somewhere.",
  crosshair: "For being exact.",
  "not-allowed": "The answer is no.",
  move: "Picks the whole thing up.",
  "ns-resize": "All four resizes change together.",
  "ew-resize": "All four resizes change together.",
  "nwse-resize": "All four resizes change together.",
  "nesw-resize": "All four resizes change together.",
  grab: "Comes with its closed fist.",
  grabbing: "Comes with its open hand.",
  pen: "For writing on the screen.",
  up: "Windows has kept a slot for it since the nineties.",
};

/**
 * Twenty drawings for one job. Beside the stage where there is room, and a
 * drawer along the bottom where there isn't.
 */
export function Picker({
  role,
  packs,
  value,
  shown,
  locked,
  onPick,
  onLock,
  onWhole,
  onNear,
  onClose,
}: {
  role: Role;
  packs: PackSummary[];
  value: string;
  /** Whether the drawer is up, on a small screen. */
  shown: boolean;
  locked: boolean;
  onPick: (pack: string) => void;
  onLock: () => void;
  onWhole: () => void;
  onNear: (pack: string) => void;
  onClose: () => void;
}) {
  const list = useRef<HTMLDivElement>(null);
  const current = packs.find(({ id }) => id === value)!;

  useEffect(() => {
    const box = list.current;
    const chosen = box?.querySelector<HTMLElement>("[data-on]");
    if (!box || !chosen) return;
    const a = box.getBoundingClientRect();
    const b = chosen.getBoundingClientRect();
    box.scrollBy({
      left: b.left - a.left - (a.width - b.width) / 2,
      top: b.top - a.top - (a.height - b.height) / 2,
    });
  }, [role, shown, value]);

  return (
    <section
      aria-label={`Choose the ${ROLES[role].label} pointer`}
      onKeyDown={(event) => event.key === "Escape" && onClose()}
      className={cn(
        "flex min-h-0 min-w-0 flex-col bg-background max-lg:fixed max-lg:inset-x-0 max-lg:bottom-0 max-lg:z-50 max-lg:border-t-4 max-lg:border-foreground lg:border-l lg:border-border",
        !shown && "max-lg:hidden"
      )}
    >
      <div className="flex items-start gap-2 p-4 max-lg:pb-3">
        <div className="min-w-0 flex-1">
          <h2 className="display text-2xl lg:text-3xl">{ROLES[role].label}</h2>
          <p className="pt-1.5 text-sm leading-snug text-muted-foreground">
            {JOBS[role]}
          </p>
        </div>
        <button
          type="button"
          aria-pressed={locked}
          onClick={onLock}
          className={cn(
            "inline-flex h-11 shrink-0 items-center gap-2 border-2 px-3 text-sm font-bold transition-colors",
            locked
              ? "border-foreground bg-foreground text-background"
              : "border-foreground/25 hover:border-foreground"
          )}
        >
          {locked ? (
            <Lock className="size-4" aria-hidden="true" />
          ) : (
            <LockOpen className="size-4" aria-hidden="true" />
          )}
          {locked ? "Kept" : "Keep"}
        </button>
        <button
          type="button"
          aria-label="Close"
          onClick={onClose}
          className="flex size-11 shrink-0 items-center justify-center hover:bg-muted lg:hidden"
        >
          <X className="size-5" aria-hidden="true" />
        </button>
      </div>
      <div
        ref={list}
        role="radiogroup"
        aria-label={ROLES[role].label}
        className="min-h-0 flex-1 max-lg:flex max-lg:overflow-x-auto max-lg:overscroll-x-contain lg:grid lg:auto-rows-max lg:grid-cols-3 lg:overflow-y-auto"
      >
        {packs
          .filter(({ roles }) => roles.includes(role))
          .map((pack) => {
            const on = pack.id === value;
            return (
              <label
                key={pack.id}
                data-on={on || undefined}
                title={pack.name}
                onPointerEnter={() => onNear(pack.id)}
                style={{
                  background: GROUNDS[pack.ground],
                  cursor: `var(--${pack.id}-${role}, pointer)`,
                }}
                className="group relative flex aspect-square shrink-0 items-center justify-center max-lg:w-28 has-[:focus-visible]:z-10 has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-offset-[-6px] has-[:focus-visible]:outline-white"
              >
                <input
                  type="radio"
                  name="mix-pack"
                  value={pack.id}
                  checked={on}
                  onChange={() => onPick(pack.id)}
                  aria-label={pack.name}
                  className="absolute inset-0 size-full cursor-[inherit] appearance-none outline-none"
                />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  key={role}
                  src={`/art/${pack.id}~${role}.svg`}
                  alt=""
                  loading="lazy"
                  draggable={false}
                  className="pointer-events-none w-[72%] transition-transform duration-200 ease-out motion-safe:group-hover:scale-[1.18]"
                />
                {on && (
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 border-[5px] border-black shadow-[inset_0_0_0_2px_#fff]"
                  />
                )}
              </label>
            );
          })}
      </div>
      <div className="flex min-h-14 flex-wrap items-center justify-between gap-x-4 px-4 py-2 text-sm">
        <p>
          From <span className="font-bold">{current.name}</span>
          {withFriends(role).length > 1 && (
            <span className="text-muted-foreground">
              , all {withFriends(role).length}
            </span>
          )}
        </p>
        <button
          type="button"
          onClick={onWhole}
          className="link min-h-11 font-semibold"
        >
          Use all of {current.name}
        </button>
      </div>
    </section>
  );
}
