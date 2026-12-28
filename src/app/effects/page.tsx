import type { Metadata } from "next";
import { EffectCard } from "@/components/effects/card";
import { Faq } from "@/components/seo/faq";
import { PageTitle } from "@/components/site/page-title";
import { EFFECTS } from "@/registry/effects";

export const metadata: Metadata = {
  title: "Cursor effects and mouse trails",
  description: `${EFFECTS.length} canvas and WebGL cursor effects: trails, fields and pointers that react. Tune them live, then copy the React or HTML.`,
  alternates: { canonical: "/effects" },
};

export default function EffectsPage() {
  return (
    <>
      <PageTitle title="Effects">
        Trails, fields and stranger things that happen around the pointer. Open
        one to tune it, then copy the code with your settings in it.
      </PageTitle>
      <div className="grid md:grid-cols-2 xl:grid-cols-3">
        {EFFECTS.map((effect) => (
          <EffectCard key={effect.id} effect={effect} className="h-96" />
        ))}
      </div>
      <Faq page="effects" />
    </>
  );
}
