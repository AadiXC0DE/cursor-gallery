import { getCursors, getPacks } from "@/lib/art/load";
import { SITE } from "@/lib/site";
import { EFFECTS } from "@/registry/effects";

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
        snippet: `${SITE.url}/snippet/${id}.txt`,
        registry: `${SITE.url}/registry/${id}`,
      })
    ),
    packs: getPacks().map(({ id, name, about, tags, added, roles }) => ({
      id,
      name,
      about,
      tags,
      added,
      roles: Object.keys(roles),
      page: `${SITE.url}/packs/${id}`,
      css: `${SITE.url}/packs/${id}/cursors.css`,
      registry: `${SITE.url}/registry/pack-${id}`,
    })),
    effects: EFFECTS.map(({ id, name, about, kind, tags, added }) => ({
      id,
      name,
      about,
      kind,
      tags,
      added,
      page: `${SITE.url}/effects/${id}`,
      registry: `${SITE.url}/registry/effect-${id}`,
    })),
  });
}
