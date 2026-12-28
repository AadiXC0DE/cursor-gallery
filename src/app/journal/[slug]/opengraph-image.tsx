import { getCursor, getPack } from "@/lib/art/load";
import type { Role } from "@/lib/art/roles";
import { getPosts } from "@/lib/journal";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "From the Cursor Gallery journal";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const post = getPosts().find((item) => item.slug === slug)!;
  return ogImage({
    title: post.title,
    line: `${post.minutes} minute read`,
    ground: post.ground,
    art: post.cover.flatMap((id) => {
      const [pack, role] = id.split("~");
      return (role ? getPack(pack)?.roles[role as Role] : getCursor(id)) ?? [];
    }),
  });
}
