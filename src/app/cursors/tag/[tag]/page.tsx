import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Browser } from "@/components/cursors/browser";
import { Breadcrumbs } from "@/components/seo/json-ld";
import { SceneHeader } from "@/components/site/scene-header";
import { TAGS } from "@/content/tags";
import { getCursors } from "@/lib/art/load";
import { browserEntries } from "@/lib/summary";
import { tagScene } from "./scenes";

export const dynamicParams = false;
export const generateStaticParams = () =>
  Object.keys(TAGS).map((tag) => ({ tag }));

type Props = { params: Promise<{ tag: string }> };

const tagged = (tag: string) =>
  getCursors().filter(({ tags }) => tags.includes(tag));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  const page = TAGS[tag];
  if (!page) return {};
  return {
    title: `${tagged(tag).length} ${page.title.replace(/^./, (letter) => letter.toLowerCase())}, animated and free`,
    description: `${page.about} Free for React, HTML and Windows.`.slice(
      0,
      200
    ),
    alternates: { canonical: `/cursors/tag/${tag}` },
  };
}

export default async function TagPage({ params }: Props) {
  const { tag } = await params;
  const page = TAGS[tag];
  if (!page) notFound();
  return (
    <>
      <Breadcrumbs
        trail={[
          ["Cursors", "/cursors"],
          [page.title, `/cursors/tag/${tag}`],
        ]}
      />
      <SceneHeader {...tagScene(tag, tagged(tag))}>
        <h1 className="display text-5xl text-balance md:text-7xl">
          {page.title}
        </h1>
        <p className="max-w-md text-lg leading-relaxed">{page.about}</p>
      </SceneHeader>
      <Browser cursors={browserEntries()} tag={tag} />
    </>
  );
}
