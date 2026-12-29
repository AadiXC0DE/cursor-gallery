import type { Metadata } from "next";
import { PixelEditor } from "@/components/pixels/editor";
import { fromArt, toSprite } from "@/components/pixels/model";
import { StudioSwitch } from "@/components/studio/switch";
import { getCursors } from "@/lib/art/load";
import { summarizeCursor } from "@/lib/summary";

export const metadata: Metadata = {
  title: "Pixel cursor editor",
  description:
    "Draw an animated pixel cursor in your browser. Frames, onion skin, palettes, undo, and a real preview. Export a Windows .ani or .cur, a PNG, or start from one of ours.",
  alternates: { canonical: "/studio/pixels" },
};

/** What is on the table when you walk in. */
const STARTER = "pixel-cat";

export default function PixelsPage() {
  const sprites = getCursors().filter(({ pixelated }) => pixelated);
  const starter = sprites.find(({ id }) => id === STARTER) ?? sprites[0];
  return (
    <>
      <StudioSwitch current="pixels" />
      <PixelEditor
        sprites={sprites.map(summarizeCursor)}
        starter={{
          ...summarizeCursor(starter),
          source: toSprite(fromArt(starter)),
        }}
      />
    </>
  );
}
