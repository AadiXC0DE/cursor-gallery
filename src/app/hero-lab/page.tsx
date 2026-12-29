import type { Metadata } from "next";
import { Crew } from "@/components/hero/crew";
import { Crowd } from "@/components/hero/crowd";
import { Pile } from "@/components/hero/pile";
import { getCursors, getPacks } from "@/lib/art/load";
import { PILE } from "@/lib/featured";
import { EFFECTS } from "@/registry/effects";

export const metadata: Metadata = { robots: { index: false } };

export default async function Lab({
  searchParams,
}: {
  searchParams: Promise<{ v?: string }>;
}) {
  const { v = "crowd" } = await searchParams;
  const packs = getPacks();
  const facts = { cursors: getCursors().length, effects: EFFECTS.length };
  if (v === "pile")
    return (
      <Pile
        {...facts}
        packs={packs.length}
        things={PILE.map((id) => `/art/${id}.svg`)}
      />
    );
  if (v === "crew")
    return (
      <Crew
        {...facts}
        count={packs.length}
        packs={["gallery", "whiskers", "bones", "arcade"]}
      />
    );
  return (
    <Crowd
      {...facts}
      packs={packs.length}
      arrows={packs.map(({ id }) => `/art/${id}~arrow.svg`)}
      stars={["rubber-duck", "crown", "penguin", "cat"].map(
        (id) => `/art/${id}.live.svg`
      )}
    />
  );
}
