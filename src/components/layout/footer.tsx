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
      ["Tools", "/tools"],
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
    <footer className="mt-24 md:mt-36">
      <Link
        href="https://chatcn.dev"
        target="_blank"
        className="group block overflow-hidden bg-[#cbb8ff] text-black"
      >
        <div className="shell grid items-center gap-10 py-14 md:grid-cols-[1fr_1.1fr] md:py-20">
          <div className="flex flex-col items-start gap-5">
            <p className="font-bold">Also by Aadi</p>
            <p className="display text-6xl !normal-case md:text-8xl">chatcn</p>
            <p className="max-w-md text-lg leading-relaxed">
              More than 750 shadcn components for AI chat, agents and voice,
              with every state designed. Same person, fewer ducks.
            </p>
            <span className="btn-ink group-hover:bg-black/80">
              See chatcn.dev
            </span>
          </div>
          <Chat />
        </div>
      </Link>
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
              <ul className="flex flex-col gap-2.5 text-sm text-muted-foreground pointer-coarse:gap-0">
                {links.map(([label, href]) => (
                  <li key={href}>
                    <Link
                      href={href}
                      className="transition-colors hover:text-foreground pointer-coarse:flex pointer-coarse:min-h-11 pointer-coarse:items-center"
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

/** A small conversation between two pointers. */
function Chat() {
  return (
    <div aria-hidden="true" className="flex flex-col gap-4 font-semibold">
      <p className="mr-8 self-end bg-black px-5 py-4 text-white transition-transform duration-300 group-hover:-translate-x-2 md:text-lg">
        Can you make my app talk back?
      </p>
      <div className="flex items-end gap-4">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/robot.svg" alt="" loading="lazy" className="size-20" />
        <p className="bg-white px-5 py-4 transition-transform duration-300 group-hover:translate-x-2 md:text-lg">
          Yes. It has opinions about your spacing already.
        </p>
      </div>
      <p className="ml-24 flex w-fit gap-1.5 bg-white px-5 py-5">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="typing size-2.5 bg-black"
            style={{ animationDelay: `${i * 0.16}s` }}
          />
        ))}
      </p>
    </div>
  );
}
