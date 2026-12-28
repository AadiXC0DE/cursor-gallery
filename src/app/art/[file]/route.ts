import { getCursor, getCursors, getPack, getPacks } from "@/lib/art/load";
import { innerMarkup, stylesheet, svgFile } from "@/lib/art/render";
import type { Role } from "@/lib/art/roles";

/**
 * Drawings as files, all built ahead of time:
 *   /art/penguin.svg        still
 *   /art/penguin.live.svg   moving, on its own
 *   /art/penguin.json       what the page needs to use it as the pointer
 *   /art/penguin.art.json   the parsed drawing, for making Windows files
 *   /art/gallery~arrow.svg  one role of a pack
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  const ids = [
    ...getCursors().map((cursor) => cursor.id),
    ...getPacks().flatMap((pack) =>
      Object.keys(pack.roles).map((role) => `${pack.id}~${role}`)
    ),
  ];
  return ids.flatMap((id) =>
    ["svg", "live.svg", "json", "art.json"].map((type) => ({
      file: `${id}.${type}`,
    }))
  );
}

export async function GET(
  _: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const file = decodeURIComponent((await params).file);
  const [id, ...type] = file.split(".");
  const [pack, role] = id.split("~");
  const art = role ? getPack(pack)?.roles[role as Role] : getCursor(id);
  if (!art) return new Response("Not found", { status: 404 });

  if (type.join(".") === "json")
    return Response.json({
      id: art.id,
      name: art.meta.name ?? art.id,
      box: art.box,
      hotspot: art.hotspot,
      pixelated: art.pixelated,
      css: stylesheet(art),
      inner: innerMarkup(art),
    });

  if (type[0] === "art") return Response.json(art);

  return new Response(svgFile(art, { motion: type[0] === "live", size: 240 }), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
  });
}
