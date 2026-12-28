import type { Metadata } from "next";
import { Mixer } from "@/components/mix/mixer";
import { PageTitle } from "@/components/site/page-title";
import { getPacks } from "@/lib/art/load";
import { summarizePack } from "@/lib/summary";

export const metadata: Metadata = {
  title: "Mix your own cursor pack",
  description:
    "Take the arrow from one pack and the hand from another. Build your own set of seventeen pointers, then install it on Windows or copy the CSS.",
  alternates: { canonical: "/mix" },
};

export default function MixPage() {
  return (
    <>
      <PageTitle title="Mix">
        A sword to point with, a paw for links and an egg while you wait. Take
        each pointer from whichever pack you like.
      </PageTitle>
      <Mixer packs={getPacks().map(summarizePack)} />
    </>
  );
}
