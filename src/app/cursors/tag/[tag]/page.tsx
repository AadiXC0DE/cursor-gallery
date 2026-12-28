import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Browser } from "@/components/cursors/browser";
import { Breadcrumbs } from "@/components/seo/json-ld";
import { PageTitle } from "@/components/site/page-title";
import { TAGS } from "@/content/tags";
import { getCursors } from "@/lib/art/load";
import { browserEntries } from "@/lib/summary";

export const dynamicParams = false;
export const generateStaticParams = () =>
  Object.keys(TAGS).map((tag) => ({ tag }));

type Props = { params: Promise<{ tag: string }> };

const count = (tag: string) =>
  getCursors().filter(({ tags }) => tags.includes(tag)).length;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { tag } = await params;
  const page = TAGS[tag];
  if (!page) return {};
  return {
    title: `${count(tag)} ${page.title.replace(/^./, (letter) => letter.toLowerCase())}, animated and free`,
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
      <PageTitle title={page.title}>{page.about}</PageTitle>
      <Browser cursors={browserEntries()} tag={tag} />
    </>
  );
}
