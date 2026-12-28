import type { MetadataRoute } from "next";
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
      "/effects",
      "/studio",
      "/css-cursors",
      "/journal",
      "/resources",
      "/docs",
      "/sponsor",
    ].map((path) => page(path)),
    ...getCursors().map(({ id, added }) => page(`/cursors/${id}`, added)),
    ...getPacks().map(({ id, added }) => page(`/packs/${id}`, added)),
    ...EFFECTS.map(({ id, added }) => page(`/effects/${id}`, added)),
    ...getPosts().map(({ slug, date }) => page(`/journal/${slug}`, date)),
  ];
}
