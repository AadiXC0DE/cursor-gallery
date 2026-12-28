import { findArt } from "@/lib/art/load";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Museum of the mouse pointer";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    title: "Since 1968",
    line: "A museum of the mouse pointer",
    ground: "marigold",
    art: [
      "extras~upright",
      "extras~watch",
      "extras~hourglass",
      "extras~disc",
    ].flatMap((name) => findArt(name) ?? []),
  });
}
