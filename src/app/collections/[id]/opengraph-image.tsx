import { COLLECTIONS } from "@/content/collections";
import { findArt } from "@/lib/art/load";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "A collection from Cursor Gallery";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const collection = COLLECTIONS.find((item) => item.id === id)!;
  return ogImage({
    title: collection.name,
    line: `${collection.cursors.length} free cursors`,
    ground: collection.ground,
    art: collection.cursors.slice(0, 4).flatMap((name) => findArt(name) ?? []),
  });
}
