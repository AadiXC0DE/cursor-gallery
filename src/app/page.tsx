import type { Metadata } from "next";
import Link from "next/link";
import { Code, Command } from "@/components/code/code";
import { CodeTabs } from "@/components/code/tabs";
import { EffectCard } from "@/components/effects/card";
import { Pickup } from "@/components/hand/pickup";
import { Tile } from "@/components/hand/tile";
import { PostCard } from "@/components/journal/post-card";
import { Pile } from "@/components/hero/pile";
import { GameScene } from "@/components/play/scenes";
import { MiniFrames, MiniMouse, MiniPixels } from "@/components/tools/minis";
import { PackShowcase } from "@/components/packs/showcase";
import { Recolor } from "@/components/packs/recolor";
import { EXHIBITS } from "@/content/museum";
import { GAMES } from "@/content/games";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { getCursor, getCursors, getPack, getPacks } from "@/lib/art/load";
import { htmlSource } from "@/lib/art/html";
import {
  HOME_EFFECTS,
  HOME_GAMES,
  HOME_PACKS,
  PILE,
  WALL,
} from "@/lib/featured";
import { getPosts } from "@/lib/journal";
import { SITE } from "@/lib/site";
import { spread } from "@/lib/spread";
import { summarizePack, tilesFor } from "@/lib/summary";
import { cn } from "@/lib/utils";
import { EFFECTS } from "@/registry/effects";

export const metadata: Metadata = { alternates: { canonical: "/" } };

/** Left out of the short version of the timeline. */
const SKIPPED_YEARS = ["1997", "2015", "2025", "1973"];

const TOOLS = [
  {
    href: "/tools/convert",
    name: "Convert",
    about: "PNG, GIF and SVG to .cur and .ani, and back again.",
    tone: "bg-[#ff5436]",
    Drawing: MiniFrames,
  },
  {
    href: "/tools/mouse-test",
    name: "Mouse test",
    about: "Every button, sneaky double clicks and the polling rate.",
    tone: "bg-[#9bd6ff]",
    Drawing: MiniMouse,
  },
  {
    href: "/studio/pixels",
    name: "Pixel editor",
    about: "Sixteen by sixteen, with frames.",
    tone: "bg-[#8be3b4]",
    Drawing: MiniPixels,
  },
];

const JSON_LD = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE.url}/#website`,
      name: SITE.name,
      url: SITE.url,
      publisher: { "@id": `${SITE.url}/#author` },
    },
    {
      "@type": "SoftwareSourceCode",
      name: SITE.name,
      url: SITE.url,
      codeRepository: SITE.repo,
      programmingLanguage: ["TypeScript", "React", "HTML", "CSS"],
      license: "https://opensource.org/licenses/MIT",
      author: { "@id": `${SITE.url}/#author` },
    },
    {
      "@type": "Person",
      "@id": `${SITE.url}/#author`,
      name: SITE.author,
      url: SITE.authorUrl,
      sameAs: ["https://github.com/AadiXC0DE", SITE.x],
    },
  ],
};

export default function Home() {
  const cursors = getCursors();
  const packs = [...getPacks()].sort(
    (a, b) =>
      (HOME_PACKS.indexOf(a.id) + 1 || 99) -
      (HOME_PACKS.indexOf(b.id) + 1 || 99)
  );
  const effects = HOME_EFFECTS.flatMap(
    (id) => EFFECTS.find((effect) => effect.id === id) ?? []
  );
  const penguin = getCursor("penguin")!;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <Pile
        cursors={cursors.length}
        packs={packs.length}
        effects={EFFECTS.length}
        things={tilesFor(PILE).map(({ id }) => `/art/${id}.svg`)}
      />

      <section aria-labelledby="wall" className="pt-20 md:pt-28">
        <div className="shell flex flex-col items-start justify-between gap-6 pb-10 md:flex-row md:items-end">
          <h2 id="wall" className="display text-5xl md:text-7xl">
            Pick one up
          </h2>
          <p className="max-w-sm leading-relaxed text-muted-foreground pointer-coarse:hidden">
            Hover a square and the drawing comes with you. Move over something
            clickable to see what it does.
          </p>
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-4 lg:grid-cols-8 max-sm:[&>:nth-last-child(-n+2)]:hidden">
          {spread(tilesFor(WALL)).map((cursor) => (
            <Tile key={cursor.id} cursor={cursor} />
          ))}
        </div>
        <div className="shell flex flex-wrap gap-3 pt-8">
          <Link href="/cursors" className="btn">
            See all {cursors.length}
          </Link>
          <Link href="/collections" className="btn-line">
            Collections
          </Link>
        </div>
      </section>

      <section aria-labelledby="packs" className="shell pt-28 md:pt-44">
        <div className="grid gap-6 pb-12 md:grid-cols-2 md:items-end md:pb-16">
          <h2 id="packs" className="display text-5xl md:text-7xl">
            Whole sets, not just an arrow
          </h2>
          <p className="max-w-md leading-relaxed text-muted-foreground md:justify-self-end">
            Each pack redraws every pointer your computer has: links, text,
            busy, resize, all of it. Use one on a site with a single CSS file,
            or install it on Windows, Mac or Linux and keep it all day.
          </p>
        </div>
        <PackShowcase packs={packs.map(summarizePack)} />
        <div className="mt-16 flex flex-col items-start justify-between gap-6 border-t-2 border-border pt-8 md:flex-row md:items-center">
          <p className="max-w-lg text-lg leading-relaxed">
            Can’t choose? Take the sword from one and the paw from another.
          </p>
          <Link href="/mix" className="btn">
            Mix your own
          </Link>
        </div>
      </section>

      {!!effects.length && (
        <section aria-labelledby="effects" className="pt-28 md:pt-44">
          <div className="shell flex flex-col items-start justify-between gap-6 pb-12 md:flex-row md:items-end">
            <h2 id="effects" className="display text-5xl md:text-7xl">
              Leave a trail
            </h2>
            <Link href="/effects" className="btn-line">
              All {EFFECTS.length} effects
            </Link>
          </div>
          <div className="grid lg:grid-cols-[2fr_1fr]">
            {effects.map((effect, i) => (
              <EffectCard
                key={effect.id}
                effect={effect}
                className={i ? "h-80" : "h-[26rem] lg:row-span-2 lg:h-[40rem]"}
              />
            ))}
          </div>
        </section>
      )}

      <section aria-labelledby="studio" className="shell pt-28 md:pt-44">
        <div className="grid gap-10 lg:grid-cols-2 lg:gap-16">
          <div className="flex flex-col items-start gap-6">
            <h2 id="studio" className="display text-5xl md:text-7xl">
              Make it yours
            </h2>
            <p className="max-w-md leading-relaxed text-muted-foreground">
              Change the colours and every pointer in the pack follows, right
              down to the download. In the studio you can start from a shape or
              your own image, set the exact pixel that clicks, and take away a
              PNG, an SVG, the CSS or a Windows cursor.
            </p>
            <Link href="/studio" className="btn">
              Open the studio
            </Link>
          </div>
          <Recolor pack={summarizePack(getPack("gallery")!)} compact />
        </div>
      </section>

      <section aria-labelledby="tools" className="pt-28 md:pt-44">
        <div className="shell flex flex-col items-start justify-between gap-6 pb-12 md:flex-row md:items-end">
          <h2 id="tools" className="display text-5xl md:text-7xl">
            Fix the one you have
          </h2>
          <Link href="/tools" className="btn-line">
            All the tools
          </Link>
        </div>
        <div className="grid lg:grid-cols-3">
          {TOOLS.map(({ href, name, about, tone, Drawing }) => (
            <Link
              key={href}
              href={href}
              className={cn(
                "group flex min-h-[27rem] flex-col justify-between gap-8 overflow-hidden p-5 text-black md:p-8",
                tone
              )}
            >
              <span className="flex flex-1 items-center justify-center">
                <Drawing className="flex h-72 w-full items-center justify-center gap-2" />
              </span>
              <span className="flex flex-col gap-2">
                <span className="display text-4xl md:text-5xl">{name}</span>
                <span className="leading-snug">{about}</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="play" className="pt-28 md:pt-44">
        <div className="shell flex flex-col items-start justify-between gap-6 pb-12 md:flex-row md:items-end">
          <h2 id="play" className="display text-5xl md:text-7xl">
            Waste some time
          </h2>
          <p className="max-w-sm leading-relaxed text-muted-foreground">
            Small games, played with nothing but the pointer you came in with.
          </p>
        </div>
        <div className="grid md:grid-cols-2">
          {HOME_GAMES.flatMap(
            (id) => GAMES.find((game) => game.id === id) ?? []
          ).map((game) => (
            <Link
              key={game.id}
              href={`/play/${game.id}`}
              className={cn(
                "relative flex min-h-[25rem] flex-col justify-end overflow-hidden p-5 md:min-h-[31rem] md:p-8",
                DARK_GROUNDS.includes(game.ground) ? "text-white" : "text-black"
              )}
              style={{ background: GROUNDS[game.ground] }}
            >
              <GameScene id={game.id} className="bottom-32 md:bottom-36" />
              <span className="relative z-10 flex flex-col gap-2">
                <span className="display text-4xl md:text-6xl">
                  {game.name}
                </span>
                <span className="leading-snug">{game.about}</span>
              </span>
            </Link>
          ))}
        </div>
        <div className="shell pt-8">
          <Link href="/play" className="btn">
            All {GAMES.length} games
          </Link>
        </div>
      </section>

      <section
        aria-labelledby="museum"
        className="mt-28 bg-[#efe8da] text-black md:mt-44"
      >
        <div className="shell flex flex-col gap-14 py-16 md:py-24">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
            <h2 id="museum" className="display text-5xl md:text-7xl">
              Since 1968
            </h2>
            <Link href="/museum" className="btn-ink">
              Visit the museum
            </Link>
          </div>
          <ol className="grid grid-cols-3 gap-x-4 gap-y-12 sm:grid-cols-4 lg:grid-cols-8">
            {EXHIBITS.filter(({ year }) => !SKIPPED_YEARS.includes(year)).map(
              (exhibit) => (
                <li key={exhibit.year}>
                  <Pickup
                    art={exhibit.art}
                    className="flex flex-col items-start gap-5"
                    imageClassName="!w-16 md:!w-20"
                  >
                    <span className="text-sm font-bold tabular-nums">
                      {exhibit.year}
                    </span>
                  </Pickup>
                </li>
              )
            )}
          </ol>
        </div>
      </section>

      <section aria-labelledby="use" className="shell pt-28 md:pt-44">
        <h2 id="use" className="display pb-12 text-5xl md:text-7xl">
          Use it anywhere
        </h2>
        <CodeTabs
          tabs={[
            {
              id: "react",
              label: "React",
              content: (
                <>
                  <p className="max-w-2xl leading-relaxed text-muted-foreground">
                    One command copies the file into your project. No package to
                    keep updated and nothing else to install.
                  </p>
                  <Command>{`npx shadcn@latest add ${SITE.url}/registry/penguin`}</Command>
                  <Code
                    title="app/layout.tsx"
                    code={`import { CustomCursor } from "@/components/cursor/custom-cursor";
import PenguinCursor from "@/components/cursor/penguin";

// Once, inside <body>
<CustomCursor cursor={PenguinCursor} />`}
                  />
                </>
              ),
            },
            {
              id: "html",
              label: "HTML",
              content: (
                <>
                  <p className="max-w-2xl leading-relaxed text-muted-foreground">
                    Every cursor is also one snippet with no dependencies. Paste
                    it into Webflow, WordPress, Astro or a page you wrote by
                    hand.
                  </p>
                  <Code
                    title="penguin.html"
                    language="html"
                    code={htmlSource(penguin)}
                  />
                </>
              ),
            },
            {
              id: "css",
              label: "CSS",
              content: (
                <>
                  <p className="max-w-2xl leading-relaxed text-muted-foreground">
                    Packs are real CSS cursors. No JavaScript, no lag, and the
                    browser does the drawing.
                  </p>
                  <Code
                    title="styles.css"
                    language="css"
                    code={`@import url("${SITE.url}/packs/gallery/cursors.css");

/* Or pick single pointers */
.handle {
  cursor: var(--gallery-grab);
}`}
                  />
                </>
              ),
            },
            {
              id: "windows",
              label: "Your desktop",
              content: (
                <p className="max-w-2xl leading-relaxed text-muted-foreground">
                  Every cursor page has an animated{" "}
                  <code className="font-mono text-foreground">.ani</code> or{" "}
                  <code className="font-mono text-foreground">.cur</code> file,
                  and every pack downloads as a zip with an installer. Unzip it,
                  right-click{" "}
                  <code className="font-mono text-foreground">install.inf</code>
                  , choose Install, then pick the pack in Mouse settings. The{" "}
                  <Link href="/docs#windows" className="link text-foreground">
                    docs
                  </Link>{" "}
                  have every step. There is a theme for{" "}
                  <Link href="/use/linux" className="link text-foreground">
                    Linux
                  </Link>{" "}
                  and a cape for{" "}
                  <Link href="/use/mac" className="link text-foreground">
                    Mac
                  </Link>{" "}
                  as well.
                </p>
              ),
            },
          ]}
        />
      </section>

      <section aria-labelledby="journal" className="shell pt-28 md:pt-44">
        <div className="flex flex-col items-start justify-between gap-6 pb-12 md:flex-row md:items-end">
          <h2 id="journal" className="display text-5xl md:text-7xl">
            Read up
          </h2>
          <Link href="/journal" className="btn-line">
            The journal
          </Link>
        </div>
        <div className="grid gap-x-6 gap-y-12 md:grid-cols-3">
          {getPosts()
            .slice(0, 3)
            .map((post) => (
              <PostCard key={post.slug} post={post} />
            ))}
        </div>
      </section>
    </>
  );
}
