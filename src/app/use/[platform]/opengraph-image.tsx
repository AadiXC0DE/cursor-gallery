import { PLATFORMS } from "@/content/platforms";
import { findArt } from "@/lib/art/load";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "A guide from Cursor Gallery";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ platform: string }>;
}) {
  const { platform: id } = await params;
  const platform = PLATFORMS.find((item) => item.id === id)!;
  return ogImage({
    title: platform.title.replace(/^How to /, ""),
    line: `${platform.steps.length} steps`,
    ground: platform.ground,
    art: platform.art.flatMap((name) => findArt(name) ?? []),
  });
}
