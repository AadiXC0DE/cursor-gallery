import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Code, Command } from "@/components/code/code";
import { CodeTabs } from "@/components/code/tabs";
import { EffectCard } from "@/components/effects/card";
import { Playground } from "@/components/effects/playground";
import { Breadcrumbs } from "@/components/seo/json-ld";
import { effectHtml, effectSource, getEffect } from "@/lib/effects";
import { SITE } from "@/lib/site";
import { EFFECTS } from "@/registry/effects";

export const dynamicParams = false;
export const generateStaticParams = () => EFFECTS.map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const effect = getEffect((await params).id);
  if (!effect) return {};
  const title = `${effect.name} cursor effect`;
  const description = `${effect.about} Tune it live and copy the React component or plain HTML.`;
  const url = `/effects/${effect.id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE.name },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function EffectPage({ params }: Props) {
  const effect = getEffect((await params).id);
  if (!effect) notFound();
  const html = await effectHtml(effect);
  const others = EFFECTS.filter(({ id }) => id !== effect.id)
    .sort(
      (a, b) => Number(b.kind === effect.kind) - Number(a.kind === effect.kind)
    )
    .slice(0, 3);

  return (
    <>
      <Breadcrumbs
        trail={[
          ["Effects", "/effects"],
          [effect.name, `/effects/${effect.id}`],
        ]}
      />
      <Playground key={effect.id} effect={effect} html={html} />
      <section aria-label="Code" className="shell pt-14 md:pt-20">
        <CodeTabs
          tabs={[
            {
              id: "react",
              label: "React",
              content: (
                <>
                  <Command>{`npx shadcn@latest add ${SITE.url}/registry/effect-${effect.id}`}</Command>
                  <Code
                    title="app/layout.tsx"
                    code={`import { CursorEffect } from "@/components/cursor/cursor-effect";
import { ${effect.fn} } from "@/components/cursor/effects/${effect.id}";

// Covers the page. Pass within={ref} to keep it inside one element.
<CursorEffect effect={${effect.fn}} />`}
                  />
                </>
              ),
            },
            {
              id: "html",
              label: "HTML",
              content: (
                <Code title={`${effect.id}.html`} language="html" code={html} />
              ),
            },
            {
              id: "source",
              label: "Source",
              content: (
                <Code
                  title={`effects/${effect.id}.ts`}
                  code={effectSource(effect.id)}
                />
              ),
            },
          ]}
        />
      </section>
      {!!others.length && (
        <section aria-label="More effects" className="pt-24 md:pt-36">
          <div className="grid md:grid-cols-3">
            {others.map((other) => (
              <EffectCard key={other.id} effect={other} className="h-80" />
            ))}
          </div>
        </section>
      )}
    </>
  );
}
