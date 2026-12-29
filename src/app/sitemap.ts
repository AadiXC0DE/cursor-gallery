import type { MetadataRoute } from "next";
import { COLLECTIONS } from "@/content/collections";
import { GAMES } from "@/content/games";
import { PLATFORMS } from "@/content/platforms";
import { TAGS } from "@/content/tags";
import { getCursors, getPacks } from "@/lib/art/load";
import { getPosts } from "@/lib/journal";
import { SITE } from "@/lib/site";
import { EFFECTS } from "@/registry/effects";

export default function sitemap(): MetadataRoute.Sitemap {
  const page = (path: string, lastModified?: string) => ({
    url: `${SITE.url}${path}`,
    ...(lastModified ? { lastModified } : {}),
  });
  return [
    page("/"),
    ...[
      "/cursors",
      "/packs",
      "/collections",
      "/effects",
      "/studio",
      "/studio/pixels",
      "/mix",
      "/tools",
      "/tools/convert",
      "/tools/mouse-test",
      "/tools/css",
      "/play",
      "/museum",
      "/css-cursors",
      "/journal",
      "/resources",
      "/docs",
      "/use",
      "/sponsor",
    ].map((path) => page(path)),
    ...PLATFORMS.map(({ id }) => page(`/use/${id}`)),
    ...Object.keys(TAGS).map((tag) => page(`/cursors/tag/${tag}`)),
    ...getCursors().map(({ id, added }) => ({
      ...page(`/cursors/${id}`, added),
      images: [`${SITE.url}/art/${id}.svg`],
    })),
    ...getPacks().map(({ id, added }) => ({
      ...page(`/packs/${id}`, added),
      images: [`${SITE.url}/art/${id}~arrow.svg`],
    })),
    ...EFFECTS.map(({ id, added }) => page(`/effects/${id}`, added)),
    ...COLLECTIONS.map(({ id }) => page(`/collections/${id}`)),
    ...GAMES.map(({ id }) => page(`/play/${id}`)),
    ...getPosts().map(({ slug, date }) => page(`/journal/${slug}`, date)),
  ];
}
