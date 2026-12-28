import Link from "next/link";
import { RunEffect } from "@/components/effects/run";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";
import type { EffectMeta } from "@/registry/effects";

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
      className={cn("group block", className)}
    >
      <RunEffect
        id={effect.id}
        fn={effect.fn}
        ground={effect.ground}
        className={cn(
          "h-full min-h-72",
          DARK_GROUNDS.includes(effect.ground) ? "text-white" : "text-black"
        )}
      >
        {/* A plate in the ground's own colour keeps busy fields off the words. */}
        <div
          className="absolute bottom-0 left-0 z-10 flex max-w-[24rem] flex-col gap-1.5 p-5"
          style={{ background: GROUNDS[effect.ground] }}
        >
          <span className="display text-3xl md:text-4xl">{effect.name}</span>
          <span className="max-w-sm text-sm leading-snug opacity-80">
            {effect.about}
          </span>
        </div>
      </RunEffect>
    </Link>
  );
}
