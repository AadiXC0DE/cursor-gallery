import type { Metadata } from "next";
import Link from "next/link";
import { Filter } from "@/components/resources/filter";
import {
  host,
  KINDS,
  PICKS,
  PLATFORMS,
  script,
  terms,
  type Resource,
} from "@/components/resources/kinds";
import { JsonLd } from "@/components/seo/json-ld";
import { giant } from "@/components/site/arrange";
import { Scene } from "@/components/site/scene";
import { SceneHeader } from "@/components/site/scene-header";
import data from "@/content/resources.json";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { getPacks } from "@/lib/art/load";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Cursor resources: libraries, themes, tools and reading",
  description: `${data.length} hand-checked links for custom cursors: web libraries, desktop themes, .cur and .ani editors, effects, articles and sites worth pointing at.`,
  alternates: { canonical: "/resources" },
};

const jsonLd = {
  "@type": "CollectionPage",
  name: "Cursor resources",
  url: `${SITE.url}/resources`,
  mainEntity: {
    "@type": "ItemList",
    numberOfItems: data.length,
    itemListElement: data.map(({ name, url }, i) => ({
      "@type": "ListItem",
      position: i + 1,
      name,
      url,
    })),
  },
};

function Entry({ entry }: { entry: Resource }) {
  const { name, url, author, license, platforms, note } = entry;
  const where = platforms.map((platform) => PLATFORMS[platform]);
  return (
    <li
      data-find={[name, host(url), author, license, note, ...where]
        .join(" ")
        .toLowerCase()}
      data-licence={terms(entry)}
      data-script={script(entry)}
      data-platforms={platforms.join(" ")}
      className="group relative flex flex-col gap-1.5 border-b border-border px-4 py-5 transition-colors hover:bg-muted md:px-8"
    >
      <h3 className="text-lg font-bold leading-snug">
        <a
          href={url}
          target="_blank"
          rel="noopener"
          className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4"
        >
          {name}
        </a>
      </h3>
      <p className="text-[15px] leading-relaxed text-muted-foreground">
        {note}
      </p>
      <p className="mt-auto flex flex-wrap gap-x-4 gap-y-1 pt-1 text-sm">
        <span className="font-semibold">{host(url)}</span>
        <span className="text-muted-foreground">
          {/^not stated/i.test(license) ? "No licence stated" : license}
        </span>
        <span className="text-muted-foreground">{where.join(", ")}</span>
      </p>
    </li>
  );
}

export default function ResourcesPage() {
  const checked = data.map(({ verified }) => verified).sort()[0];
  const arrows = getPacks().map(({ id }) => `${id}~arrow`);
  return (
    <>
      <JsonLd data={jsonLd} />
      <SceneHeader
        ground="grass"
        actors={giant([
          "message-bottle",
          "paper-plane",
          "hot-air-balloon",
          "pigeon",
          "compass",
          "packet",
        ])}
      >
        <h1 className="display text-[clamp(2.75rem,14.5vw,3.75rem)] md:text-8xl">
          Elsewhere
        </h1>
        <p className="max-w-md text-lg leading-relaxed">
          The rest of the internet’s good cursor work. Every link was opened and
          read before it went on this page, most recently on{" "}
          {new Date(checked).toLocaleDateString("en-GB", {
            day: "numeric",
            month: "long",
            year: "numeric",
            timeZone: "UTC",
          })}
          .
        </p>
        <nav aria-label="Kinds">
          <ul className="flex max-w-lg flex-wrap gap-x-6 gap-y-1 text-lg font-bold">
            {KINDS.map(({ id, title }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-block py-1.5 underline decoration-current/40 decoration-2 underline-offset-4 hover:decoration-current"
                >
                  {title}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </SceneHeader>

      <section aria-labelledby="picks">
        <h2 id="picks" className="display shell py-12 text-4xl md:text-6xl">
          Open these first
        </h2>
        <div className="grid md:grid-cols-2">
          {PICKS.map(({ url, why, ground, actors }) => {
            const entry = data.find((other) => other.url === url)!;
            return (
              <a
                key={url}
                href={url}
                target="_blank"
                rel="noopener"
                className={cn(
                  "group relative flex min-h-[30rem] flex-col gap-3 overflow-hidden p-6 -outline-offset-8 md:min-h-[34rem] md:p-10",
                  DARK_GROUNDS.includes(ground) ? "text-white" : "text-black"
                )}
                style={{ background: GROUNDS[ground] }}
              >
                <h3 className="display relative z-10 max-w-lg text-3xl text-balance group-hover:underline group-hover:decoration-4 group-hover:underline-offset-4 md:text-5xl">
                  {entry.name}
                </h3>
                <p className="relative z-10 max-w-md text-lg leading-relaxed">
                  {why}
                </p>
                <Scene actors={actors} className="top-52 md:top-56" />
              </a>
            );
          })}
        </div>
      </section>

      <div className="pt-20">
        <Filter total={data.length}>
          {KINDS.map(({ id, title, about, ground, actors }) => {
            const entries = data.filter((entry) => entry.kind === id);
            return (
              <section
                key={id}
                id={id}
                data-kind={id}
                aria-labelledby={`${id}-title`}
                className="-scroll-mt-8 md:scroll-mt-12 lg:grid lg:grid-cols-[minmax(20rem,32%)_1fr] [&[hidden]]:hidden"
              >
                <div
                  className={cn(
                    "relative flex h-80 flex-col overflow-hidden p-6 group-data-[filtered]/list:h-56 md:p-8 lg:sticky lg:top-36 lg:h-[min(calc(100dvh-9rem),44rem)] lg:self-start lg:group-data-[filtered]/list:h-72",
                    DARK_GROUNDS.includes(ground) ? "text-white" : "text-black"
                  )}
                  style={{ background: GROUNDS[ground] }}
                >
                  <h2
                    id={`${id}-title`}
                    className="display relative z-10 text-4xl md:text-5xl"
                  >
                    {title}
                  </h2>
                  <p className="relative z-10 max-w-xs pt-3 leading-relaxed">
                    {about}
                  </p>
                  <Scene
                    actors={actors(arrows)}
                    className="relative inset-auto -mx-6 -mb-6 mt-6 min-h-0 flex-1 md:-mx-8 md:-mb-8"
                  />
                </div>
                <ul className="grid content-start xl:grid-cols-2">
                  {entries.map((entry) => (
                    <Entry key={entry.url} entry={entry} />
                  ))}
                </ul>
              </section>
            );
          })}
        </Filter>
      </div>

      <div className="shell pt-20">
        <p className="max-w-lg leading-relaxed text-muted-foreground">
          Made something that belongs here, or found a dead link?{" "}
          <Link
            href={`${SITE.repo}/issues/new`}
            className="link text-foreground"
          >
            Open an issue
          </Link>{" "}
          or edit <code className="font-mono">src/content/resources.json</code>.
        </p>
      </div>
    </>
  );
}
