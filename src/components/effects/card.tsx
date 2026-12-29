import Link from "next/link";
import { RunEffect } from "@/components/effects/run";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";
import type { EffectMeta } from "@/registry/effects";

/** These dangle from the pointer, so it has to keep high to show them. */
const HANGS = ["string", "slinky", "puppet"];

export function EffectCard({
  effect,
  className,
}: {
  effect: EffectMeta;
  className?: string;
}) {
  return (
    <Link
      href={`/effects/${effect.id}`}
      className={cn(
        "group flex flex-col",
        DARK_GROUNDS.includes(effect.ground) ? "text-white" : "text-black",
        className
      )}
      style={{ background: GROUNDS[effect.ground] }}
    >
      {/* The stage stops where the words start, so whatever falls lands on them. */}
      <RunEffect
        id={effect.id}
        fn={effect.fn}
        ground={effect.ground}
        middle={HANGS.includes(effect.id) ? 0.2 : 0.5}
        className="min-h-0 flex-1"
      />
      <span className="flex shrink-0 flex-col gap-1.5 p-5 pt-4">
        <span className="display text-3xl md:text-4xl">{effect.name}</span>
        <span className="max-w-sm text-sm leading-snug">{effect.about}</span>
      </span>
    </Link>
  );
}
