import { findArt } from "@/lib/art/load";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Mix your own pointer pack";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    title: "Mix your own",
    line: "Pointers from every pack, in one set",
    ground: "lilac",
    art: [
      "arcade~arrow",
      "whiskers~hand",
      "onebit~wait",
      "garden~grab",
    ].flatMap((name) => findArt(name) ?? []),
  });
}
