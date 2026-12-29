import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Code, Command } from "@/components/code/code";
import { CodeTabs } from "@/components/code/tabs";
import { Bookmark } from "@/components/cursors/bookmark";
import { DownloadCursor } from "@/components/cursors/download";
import { Bench, Stage } from "@/components/cursors/stage";
import { Tile } from "@/components/hand/tile";
import { Breadcrumbs } from "@/components/seo/json-ld";
import { WearButton } from "@/components/hand/wear-button";
import { TAGS } from "@/content/tags";
import { DARK_GROUNDS } from "@/lib/art/grounds";
import { htmlSource } from "@/lib/art/html";
import { getCursor, getCursors, type Cursor } from "@/lib/art/load";
import { componentName, reactSource } from "@/lib/art/react";
import { motions, svgFile } from "@/lib/art/render";
import { SITE } from "@/lib/site";
import { spread } from "@/lib/spread";
import { summarizeCursor } from "@/lib/summary";

export const dynamicParams = false;
export const generateStaticParams = () =>
  getCursors().map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const cursor = getCursor((await params).id);
  if (!cursor) return {};
  const title = `${cursor.name} cursor`;
  const description = `${cursor.about}. Free animated cursor for React, HTML and your desktop.`;
  const url = `/cursors/${cursor.id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE.name },
    twitter: { card: "summary_large_image", title, description },
  };
}

/** Cursors that share tags. A rare tag in common counts for more. */
function related(cursor: Cursor, count: number) {
  const all = getCursors();
  const uses = (tag: string) =>
    all.filter(({ tags }) => tags.includes(tag)).length;
  const weight = new Map(cursor.tags.map((tag) => [tag, 1 / uses(tag)]));
  return all
    .filter(({ id }) => id !== cursor.id)
    .map((other) => ({
      other,
      score: other.tags.reduce((sum, tag) => sum + (weight.get(tag) ?? 0), 0),
    }))
    .sort((a, b) => b.score - a.score)
    .slice(0, count)
    .map(({ other }) => other);
}

export default async function CursorPage({ params }: Props) {
  const { id } = await params;
  const cursor = getCursor(id);
  if (!cursor) notFound();
  const dark = DARK_GROUNDS.includes(cursor.ground);
  const component = componentName(id);
  const animated = motions(cursor).some(({ loop }) => loop);
  const size = cursor.pixelated ? 32 : 34;

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareSourceCode",
    name: `${cursor.name} cursor`,
    description: cursor.about,
    url: `${SITE.url}/cursors/${id}`,
    codeRepository: SITE.repo,
    programmingLanguage: ["TypeScript", "HTML", "CSS"],
    license: "https://opensource.org/licenses/MIT",
    keywords: cursor.tags.join(", "),
    author: { "@type": "Person", name: SITE.author, url: SITE.authorUrl },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <Breadcrumbs
        trail={[
          ["Cursors", "/cursors"],
          [cursor.name, `/cursors/${id}`],
        ]}
      />
      <Stage
        cursor={summarizeCursor(cursor)}
        points={cursor.hotspot[0] < cursor.box / 3}
      >
        <div className="flex flex-col gap-5">
          <h1 className="display break-words text-6xl sm:text-7xl xl:text-8xl">
            {cursor.name}
          </h1>
          <p className="max-w-md text-lg leading-relaxed">{cursor.about}.</p>
          <p className="flex flex-wrap gap-x-5 gap-y-1 text-sm font-semibold pointer-coarse:gap-y-0">
            {cursor.tags
              .filter((tag) => tag in TAGS)
              .map((tag) => (
                <Link
                  key={tag}
                  href={`/cursors/tag/${tag}`}
                  className="capitalize pointer-coarse:py-3 underline decoration-current/40 decoration-2 underline-offset-4 hover:decoration-current"
                >
                  {tag}
                </Link>
              ))}
          </p>
        </div>
        <Bench dark={dark} />
        <div className="flex flex-wrap gap-3">
          <WearButton
            item={{ kind: "cursor", id, name: cursor.name }}
            className={dark ? "btn-paper" : "btn-ink"}
          />
          <DownloadCursor
            id={id}
            animated={animated}
            className={dark ? "btn-paper" : "btn-ink"}
          />
        </div>
      </Stage>

      <section aria-label="Code" className="shell pt-16 md:pt-24">
        <CodeTabs
          tabs={[
            {
              id: "react",
              label: "React",
              content: (
                <>
                  <Command>{`npx shadcn@latest add ${SITE.url}/registry/${id}`}</Command>
                  <Code
                    title="app/layout.tsx"
                    code={`import { CustomCursor } from "@/components/cursor/custom-cursor";
import ${component} from "@/components/cursor/${id}";

// Once, inside <body>. Size is optional.
<CustomCursor cursor={${component}} size={${size}} />`}
                  />
                  <Code
                    title={`components/cursor/${id}.tsx`}
                    code={reactSource(cursor)}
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
                    Paste it anywhere in the page body. It does nothing on touch
                    screens, and holds still when someone has asked for less
                    motion.
                  </p>
                  <Code
                    title={`${id}.html`}
                    language="html"
                    code={htmlSource(cursor, size)}
                  />
                </>
              ),
            },
            {
              id: "anywhere",
              label: "Any site",
              content: (
                <>
                  <p className="max-w-2xl leading-relaxed text-muted-foreground">
                    Try it on a site that isn’t yours. Drag this button to your
                    bookmarks bar, open any page, and click it there. Click
                    again to take it off. It is a bookmark, so there is nothing
                    to install and it only runs when you press it.
                  </p>
                  <Bookmark id={id} name={cursor.name} />
                </>
              ),
            },
            {
              id: "svg",
              label: "SVG",
              content: (
                <>
                  <p className="max-w-2xl leading-relaxed text-muted-foreground">
                    The drawing on its own, for an icon, a sticker or a loading
                    state. It is also hosted, as a{" "}
                    <a href={`/art/${id}.svg`} className="link text-foreground">
                      still
                    </a>{" "}
                    and{" "}
                    <a
                      href={`/art/${id}.live.svg`}
                      className="link text-foreground"
                    >
                      moving
                    </a>
                    .
                  </p>
                  <Code
                    title={`${id}.svg`}
                    language="xml"
                    code={svgFile(cursor)}
                  />
                </>
              ),
            },
          ]}
        />
      </section>

      <section aria-labelledby="related" className="pt-24 md:pt-36">
        <div className="shell flex items-end justify-between gap-6 pb-8">
          <h2 id="related" className="display text-4xl md:text-5xl">
            Goes well with
          </h2>
          <Link
            href="/cursors"
            className="link shrink-0 pb-1 text-sm font-semibold pointer-coarse:py-3"
          >
            All cursors
          </Link>
        </div>
        <div className="grid grid-cols-3 lg:grid-cols-6">
          {spread(related(cursor, 6).map(summarizeCursor)).map((other) => (
            <Tile key={other.id} cursor={other} />
          ))}
        </div>
      </section>
    </>
  );
}
