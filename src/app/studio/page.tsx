import type { Metadata } from "next";
import { Faq } from "@/components/seo/faq";
import { StudioSwitch } from "@/components/studio/switch";
import { Studio } from "@/components/studio/studio";
import { getCursors } from "@/lib/art/load";
import { summarizeCursor } from "@/lib/summary";

export const metadata: Metadata = {
  title: "Cursor maker",
  description:
    "Make a custom cursor in your browser. Start from any cursor in the gallery, a shape, a letter or your own image, make it move, and export PNG, SVG, CSS or a Windows .cur or .ani file. Nothing is uploaded.",
  alternates: { canonical: "/studio" },
};

export default function StudioPage() {
  return (
    <>
      <StudioSwitch current="shape" />
      <Studio cursors={getCursors().map(summarizeCursor)} />
      <Faq page="studio" />
    </>
  );
}
