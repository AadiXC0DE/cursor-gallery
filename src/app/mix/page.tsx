import type { Metadata } from "next";
import { Mixer } from "@/components/mix/mixer";
import { getPacks } from "@/lib/art/load";
import { summarizePack } from "@/lib/summary";

export const metadata: Metadata = {
  title: "Mix your own cursor pack",
  description:
    "Take the arrow from one pack and the hand from another. Build your own set of seventeen pointers, then install it on Windows, Linux or Mac, or copy the CSS.",
  alternates: { canonical: "/mix" },
};

export default function MixPage() {
  return (
    <>
      <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-3 px-4 pb-4 pt-24">
        <h1 className="display text-5xl">Mix</h1>
        <p className="max-w-xl text-sm leading-snug text-muted-foreground">
          A sword to point with, a paw for links and an egg while you wait. Take
          each pointer from whichever pack you like.
        </p>
      </div>
      <Mixer packs={getPacks().map(summarizePack)} />
    </>
  );
}
