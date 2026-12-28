import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Code } from "@/components/code/code";
import { Breadcrumbs, JsonLd } from "@/components/seo/json-ld";
import { SnippetPicker } from "@/components/site/snippet-picker";
import { PLATFORMS } from "@/content/platforms";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { SITE } from "@/lib/site";
import { tilesFor } from "@/lib/summary";
import { cn } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () =>
  PLATFORMS.map(({ id }) => ({ platform: id }));

/** A mix of moods, so one of them suits most sites. */
const PICKS =
  "quiet-arrow pencil quiet-petals pixel-arrow penguin hand-point quiet-stack rocket cat pixel-ghost match rubber-duck".split(
    " "
  );

type Props = { params: Promise<{ platform: string }> };

const find = async (params: Props["params"]) => {
  const { platform } = await params;
  return PLATFORMS.find(({ id }) => id === platform);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const platform = await find(params);
  if (!platform) return {};
  const { title } = platform;
  const sentences = platform.answer.match(/[^.]+\.(?=\s|$)/g) ?? [];
  const description = sentences.reduce(
    (text, next) => ((text + next).length > 165 ? text : text + next),
    ""
  );
  const url = `/use/${platform.id}`;
  return {
    title,
    description: description.trim() || platform.answer.slice(0, 160),
    alternates: { canonical: url },
    openGraph: { title, url, siteName: SITE.name },
  };
}

export default async function PlatformPage({ params }: Props) {
  const platform = await find(params);
  if (!platform) notFound();
  const dark = DARK_GROUNDS.includes(platform.ground);
  const desktop = platform.id === "windows" || platform.id === "mac";

  return (
    <>
      <Breadcrumbs
        trail={[
          ["Guides", "/use"],
          [platform.name, `/use/${platform.id}`],
        ]}
      />
      <JsonLd
        data={{
          "@type": "HowTo",
          name: platform.title,
          description: platform.answer,
          step: platform.steps.map(({ title, text }, i) => ({
            "@type": "HowToStep",
            position: i + 1,
            name: title,
            text,
          })),
        }}
      />
      <header
        className={cn("pt-16", dark ? "text-white" : "text-black")}
        style={{ background: GROUNDS[platform.ground] }}
      >
        <div className="shell grid gap-10 py-14 md:py-20 lg:grid-cols-[1.6fr_1fr] lg:items-center">
          <div className="flex flex-col gap-6">
            <h1 className="display text-5xl md:text-7xl">{platform.title}</h1>
            <p className="max-w-2xl text-lg leading-relaxed">
              {platform.answer}
            </p>
          </div>
          <div
            className="flex items-center gap-[6%] lg:justify-end"
            aria-hidden="true"
          >
            {platform.art.map((art) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={art}
                src={`/art/${art}.svg`}
                alt=""
                className="w-24 md:w-28"
              />
            ))}
          </div>
        </div>
      </header>

      <div className="shell grid gap-14 pt-14 md:pt-20 lg:grid-cols-[1fr_1.25fr] lg:gap-20">
        <section aria-labelledby="steps" className="flex flex-col gap-8">
          <h2 id="steps" className="display text-3xl md:text-4xl">
            Steps
          </h2>
          <ol className="flex flex-col gap-8">
            {platform.steps.map(({ title, text }, i) => (
              <li key={title} className="grid grid-cols-[2.75rem_1fr] gap-x-3">
                <span className="display text-3xl" aria-hidden="true">
                  {i + 1}
                </span>
                <div className="flex flex-col gap-1.5">
                  <h3 className="text-lg font-bold leading-snug">{title}</h3>
                  <p className="leading-relaxed text-muted-foreground">
                    {text}
                  </p>
                </div>
              </li>
            ))}
          </ol>
          {platform.notes && (
            <div className="flex flex-col gap-3 border-t-2 border-border pt-7">
              <h2 className="text-lg font-bold">Good to know</h2>
              <ul className="flex list-disc flex-col gap-2.5 pl-5 leading-relaxed text-muted-foreground">
                {platform.notes.map((note) => (
                  <li key={note}>{note}</li>
                ))}
              </ul>
              {platform.source && (
                <p className="pt-2 text-sm">
                  <a
                    href={platform.source.url}
                    className="link"
                    rel="noopener"
                    target="_blank"
                  >
                    {platform.source.label}
                  </a>
                </p>
              )}
            </div>
          )}
        </section>

        <section aria-label="Code" className="flex min-w-0 flex-col gap-6">
          {platform.snippet && <SnippetPicker cursors={tilesFor(PICKS)} />}
          {platform.code?.map((block) => (
            <Code key={block.title} {...block} />
          ))}
          {desktop && (
            <div className="flex flex-col items-start gap-6 bg-muted p-7">
              <p className="text-lg leading-relaxed">
                {platform.id === "windows"
                  ? "Choose a pack, or build one from several."
                  : "The same packs work once they are imported."}
              </p>
              <div className="flex flex-wrap gap-3">
                <Link href="/packs" className="btn">
                  Pointer packs
                </Link>
                <Link href="/mix" className="btn-line">
                  Mix your own
                </Link>
              </div>
            </div>
          )}
        </section>
      </div>

      <nav aria-label="Other guides" className="shell pt-24">
        <h2 className="mb-6 text-lg font-bold">Somewhere else?</h2>
        <ul className="flex flex-wrap gap-x-7 gap-y-3">
          {PLATFORMS.filter(({ id }) => id !== platform.id).map((other) => (
            <li key={other.id}>
              <Link href={`/use/${other.id}`} className="link">
                {other.name}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
    </>
  );
}
