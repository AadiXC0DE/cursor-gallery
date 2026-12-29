import type { ReactNode } from "react";
import { Scene, type Actor } from "@/components/site/scene";
import { DARK_GROUNDS, GROUNDS, type Ground } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";

/** Keeps the drawings on their own side, so none of them covers the words. */
const beside = (actors: Actor[]) =>
  actors
    .filter(({ x }) => x > -5)
    .map((actor) => ({
      ...actor,
      x: Math.max(actor.x, Math.round(actor.size * 4.3 - 60) / 10),
    }));

/** The top of a page on its own ground: words on one side, a scene on the other. */
export function SceneHeader({
  ground,
  actors,
  children,
}: {
  ground: Ground;
  actors: Actor[];
  children: ReactNode;
}) {
  return (
    <header
      className={cn(
        "relative overflow-hidden pt-16",
        DARK_GROUNDS.includes(ground) ? "text-white" : "text-black"
      )}
      style={{ background: GROUNDS[ground] }}
    >
      <div className="shell relative z-10 flex flex-col justify-center py-12 md:min-h-[34rem] md:py-16">
        <div className="flex flex-col items-start gap-7 md:w-1/2">
          {children}
        </div>
      </div>
      <Scene
        actors={beside(actors)}
        className="relative inset-auto h-72 md:absolute md:inset-y-0 md:left-[54%] md:right-0 md:top-16 md:h-auto"
      />
    </header>
  );
}
