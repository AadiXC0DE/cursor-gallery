import { COLLECTIONS } from "@/content/collections";
import { GAMES } from "@/content/games";
import { PLATFORMS } from "@/content/platforms";
import { getCursors, getPacks } from "@/lib/art/load";
import { getPosts } from "@/lib/journal";
import { EFFECTS } from "@/registry/effects";

export const dynamic = "force-static";

export interface SearchEntry {
  group:
    | "Cursors"
    | "Collections"
    | "Packs"
    | "Effects"
    | "Guides"
    | "Journal"
    | "Pages";
  name: string;
  href: string;
  image?: string;
  words: string;
}

export function GET() {
  const entries: SearchEntry[] = [
    ...getCursors().map((cursor) => ({
      group: "Cursors" as const,
      name: cursor.name,
      href: `/cursors/${cursor.id}`,
      image: `/art/${cursor.id}.svg`,
      words: `${cursor.about} ${cursor.tags.join(" ")}`,
    })),
    ...getPacks().map((pack) => ({
      group: "Packs" as const,
      name: pack.name,
      href: `/packs/${pack.id}`,
      image: `/art/${pack.id}~arrow.svg`,
      words: `${pack.about} ${pack.tags.join(" ")} pointer pack windows mac linux css`,
    })),
    ...EFFECTS.map((effect) => ({
      group: "Effects" as const,
      name: effect.name,
      href: `/effects/${effect.id}`,
      words: `${effect.about} ${effect.kind} ${effect.tags.join(" ")}`,
    })),
    ...COLLECTIONS.map((collection) => ({
      group: "Collections" as const,
      name: collection.name,
      href: `/collections/${collection.id}`,
      image: `/art/${collection.cursors[0]}.svg`,
      words: `${collection.id} ${collection.about}`,
    })),
    ...PLATFORMS.map((platform) => ({
      group: "Guides" as const,
      name: platform.title,
      href: `/use/${platform.id}`,
      words: `${platform.name} install add change how to custom cursor`,
    })),
    ...getPosts().map((post) => ({
      group: "Journal" as const,
      name: post.title,
      href: `/journal/${post.slug}`,
      words: post.summary,
    })),
    ...GAMES.map((game) => ({
      group: "Pages" as const,
      name: game.name,
      href: `/play/${game.id}`,
      image: `/art/${game.art[0]}.svg`,
      words: `${game.about} game play`,
    })),
    ...[
      ["Studio", "/studio", "make your own custom editor cur svg upload"],
      ["Pixel editor", "/studio/pixels", "draw sprite animated ani frames"],
      ["Mix a pack", "/mix", "combine custom set windows build your own"],
      ["Tools", "/tools", "all utilities free browser"],
      [
        "Cursor converter",
        "/tools/convert",
        "tool png svg jpg webp gif ico to cur ani open extract hotspot",
      ],
      [
        "Mouse test",
        "/tools/mouse-test",
        "tool button double click checker polling rate hz scroll wheel tester",
      ],
      [
        "Cursor CSS checker",
        "/tools/css",
        "tool validate url fallback not working fix debug",
      ],
      ["Play", "/play", "games aim fitts steady herd ducklings"],
      ["Museum", "/museum", "history timeline hourglass beach ball engelbart"],
      ["CSS cursors", "/css-cursors", "keywords reference property values"],
      ["Resources", "/resources", "links libraries tools themes"],
      ["Docs", "/docs", "install react html windows mac linux shadcn api"],
      ["Sponsor", "/sponsor", "support donate coffee"],
    ].map(([name, href, words]) => ({
      group: "Pages" as const,
      name,
      href,
      words,
    })),
  ];
  return Response.json(entries);
}
