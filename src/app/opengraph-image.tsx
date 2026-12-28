import { getCursor, getCursors } from "@/lib/art/load";
import { OG_SIZE, ogImage } from "@/lib/og";

export const alt = "Cursor Gallery";
export const size = OG_SIZE;
export const contentType = "image/png";

export default function Image() {
  return ogImage({
    title: "Cursors that command attention",
    line: `${getCursors().length} cursors, plus packs and effects`,
    ground: "tomato",
    art: ["penguin", "pencil", "jellyfish", "rocket"].flatMap(
      (id) => getCursor(id) ?? []
    ),
  });
}
