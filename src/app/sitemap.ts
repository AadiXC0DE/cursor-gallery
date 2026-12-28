import type { MetadataRoute } from "next";
import { COLLECTIONS } from "@/content/collections";
import { GAMES } from "@/content/games";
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
      "/play",
      "/museum",
      "/css-cursors",
      "/journal",
      "/resources",
      "/docs",
      "/sponsor",
    ].map((path) => page(path)),
    ...getCursors().map(({ id, added }) => page(`/cursors/${id}`, added)),
    ...getPacks().map(({ id, added }) => page(`/packs/${id}`, added)),
    ...EFFECTS.map(({ id, added }) => page(`/effects/${id}`, added)),
    ...COLLECTIONS.map(({ id }) => page(`/collections/${id}`)),
    ...GAMES.map(({ id }) => page(`/play/${id}`)),
    ...getPosts().map(({ slug, date }) => page(`/journal/${slug}`, date)),
  ];
}
