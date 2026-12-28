import type { Metadata } from "next";
import { PixelEditor } from "@/components/pixels/editor";
import { PageTitle } from "@/components/site/page-title";
import { StudioSwitch } from "@/components/studio/switch";
import { getCursors } from "@/lib/art/load";
import { summarizeCursor } from "@/lib/summary";

export const metadata: Metadata = {
  title: "Pixel cursor editor",
  description:
    "Draw an animated pixel cursor in your browser. Frames, onion skin, undo, and a real preview. Export a Windows .ani or .cur, a PNG, or start from one of ours.",
  alternates: { canonical: "/studio/pixels" },
};

export default function PixelsPage() {
  return (
    <>
      <PageTitle title="Studio">
        Sixteen squares by sixteen is enough for a sword, a cat or a very small
        wizard. Your drawing stays in this browser.
      </PageTitle>
      <StudioSwitch current="pixels" />
      <PixelEditor
        sprites={getCursors()
          .filter(({ pixelated }) => pixelated)
          .map(summarizeCursor)}
      />
    </>
  );
}
