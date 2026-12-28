import { GAMES } from "@/content/games";
import { findArt } from "@/lib/art/load";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "A game from Cursor Gallery";
export const size = OG_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  params: Promise<{ game: string }>;
}) {
  const { game: id } = await params;
  const game = GAMES.find((item) => item.id === id)!;
  return ogImage({
    title: game.name,
    line: game.about.replace(/\.$/, ""),
    ground: game.ground,
    art: game.art.flatMap((name) => findArt(name) ?? []),
  });
}
