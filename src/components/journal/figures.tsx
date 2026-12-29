import { RunEffect } from "@/components/effects/run";
import { Specimen } from "@/components/packs/specimen";
import { DARK_GROUNDS, GROUNDS, type Ground } from "@/lib/art/grounds";
import { getPack } from "@/lib/art/load";
import { getEffect } from "@/lib/effects";
import { summarizePack } from "@/lib/summary";
import { cn } from "@/lib/utils";

const Caption = ({ children }: { children?: string }) =>
  children ? (
    <figcaption className="pt-3 text-sm leading-relaxed text-muted-foreground">
      {children}
    </figcaption>
  ) : null;

/** Drawings from the gallery in a row. `art` is "penguin gallery~arrow". */
export function Drawings({
  art,
  ground = "bone",
  labels,
  caption,
}: {
  art: string;
  ground?: Ground;
  /** Comma separated, one per drawing. */
  labels?: string;
  caption?: string;
}) {
  const names = labels?.split(",").map((label) => label.trim());
  return (
    <figure data-figure className="my-4 md:-mx-10">
      <div
        className={cn(
          "flex flex-wrap items-end justify-center gap-x-10 gap-y-8 px-6 py-12",
          DARK_GROUNDS.includes(ground) ? "text-white" : "text-black"
        )}
        style={{ background: GROUNDS[ground] }}
      >
        {art.split(/\s+/).map((id, i) => (
          <span key={id} className="flex flex-col items-center gap-4">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/art/${id}.live.svg`}
              alt={names ? "" : id.replace(/[~-]/g, " ")}
              loading="lazy"
              className="size-24 md:size-28"
            />
            {names?.[i] && (
              <span className="text-sm font-semibold">{names[i]}</span>
            )}
          </span>
        ))}
      </div>
      <Caption>{caption}</Caption>
    </figure>
  );
}

/** A live effect. Move over it. */
export function EffectFigure({
  id,
  caption,
}: {
  id: string;
  caption?: string;
}) {
  const effect = getEffect(id);
  if (!effect) throw new Error(`No effect called ${id}`);
  return (
    <figure data-figure className="my-4 md:-mx-10">
      <RunEffect
        id={effect.id}
        fn={effect.fn}
        ground={effect.ground}
        className="h-80"
      />
      <Caption>{caption}</Caption>
    </figure>
  );
}

/** Every pointer in a pack, usable. */
export function PackFigure({ id, caption }: { id: string; caption?: string }) {
  const pack = getPack(id);
  if (!pack) throw new Error(`No pack called ${id}`);
  return (
    <figure data-figure className="my-4 md:-mx-10">
      <Specimen pack={summarizePack(pack)} />
      <Caption>{caption}</Caption>
    </figure>
  );
}
