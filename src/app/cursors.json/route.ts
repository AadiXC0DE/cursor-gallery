import { getCursors } from "@/lib/art/load";
import { SITE } from "@/lib/site";

export const dynamic = "force-static";

/** The whole collection as data, for anyone who wants to build with it. */
export function GET() {
  return Response.json({
    license: "MIT",
    cursors: getCursors().map(
      ({ id, name, about, tags, ground, added, hotspot, box }) => ({
        id,
        name,
        about,
        tags,
        ground,
        added,
        hotspot: hotspot.map((value) => value / box),
        page: `${SITE.url}/cursors/${id}`,
        still: `${SITE.url}/art/${id}.svg`,
        live: `${SITE.url}/art/${id}.live.svg`,
      })
    ),
  });
}
