import Link from "next/link";
import { SITE } from "@/lib/site";

const COLUMNS = [
  {
    title: "Take",
    links: [
      ["Cursors", "/cursors"],
      ["Collections", "/collections"],
      ["Pointer packs", "/packs"],
      ["Effects", "/effects"],
    ],
  },
  {
    title: "Make",
    links: [
      ["Studio", "/studio"],
      ["Pixel editor", "/studio/pixels"],
      ["Mix a pack", "/mix"],
      ["Draw one", `${SITE.repo}/blob/main/docs/drawing.md`],
    ],
  },
  {
    title: "Look around",
    links: [
      ["Play", "/play"],
      ["Museum", "/museum"],
      ["Journal", "/journal"],
      ["Resources", "/resources"],
    ],
  },
  {
    title: "Look up",
    links: [
      ["Guides", "/use"],
      ["Docs", "/docs"],
      ["CSS cursors", "/css-cursors"],
      ["GitHub", SITE.repo],
      ["Sponsor", "/sponsor"],
    ],
  },
] as const;

export function Footer() {
  return (
    <footer className="mt-24 border-t border-border md:mt-36">
      <div className="shell grid gap-12 py-16 md:grid-cols-[1.4fr_2fr] md:py-20">
        <div className="flex flex-col gap-4">
          <p className="display text-4xl md:text-5xl">
            Go on,
            <br />
            point at something
          </p>
          <p className="max-w-xs text-sm leading-relaxed text-muted-foreground">
            Drawn and maintained by{" "}
            <Link href={SITE.authorUrl} className="link text-foreground">
              {SITE.author}
            </Link>
            . Everything here is free under the MIT license.
          </p>
        </div>
        <div className="grid grid-cols-2 gap-8 sm:grid-cols-4">
          {COLUMNS.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <p className="mb-4 text-sm font-bold">{title}</p>
              <ul className="flex flex-col gap-2.5 text-sm text-muted-foreground">
                {links.map(([label, href]) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="transition-colors hover:text-foreground"
                    >
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
    </footer>
  );
}
