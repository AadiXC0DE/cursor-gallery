import { getCursor } from "@/lib/art/load";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "A cursor from Cursor Gallery";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const cursor = getCursor((await params).id)!;
  return ogImage({
    title: cursor.name,
    line: "Free for React, HTML and Windows",
    ground: cursor.ground,
    art: [cursor],
  });
}
