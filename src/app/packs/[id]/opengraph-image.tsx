import { getPack } from "@/lib/art/load";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "A pointer pack from Cursor Gallery";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const pack = getPack((await params).id)!;
  const { arrow, hand, wait, grab } = pack.roles;
  return ogImage({
    title: pack.name,
    line: "Pointer pack for Windows, Mac, Linux and CSS",
    ground: pack.ground,
    art: [arrow, hand, wait, grab].flatMap((art) => art ?? []),
  });
}
