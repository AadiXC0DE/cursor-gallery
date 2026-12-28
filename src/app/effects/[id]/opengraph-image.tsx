import { getEffect } from "@/lib/effects";
import { findArt } from "@/lib/art/load";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "A cursor effect from Cursor Gallery";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const effect = getEffect((await params).id)!;
  return ogImage({
    title: effect.name,
    line: "Cursor effect for React and HTML",
    ground: effect.ground,
    art: [findArt("gallery~arrow")!],
  });
}
