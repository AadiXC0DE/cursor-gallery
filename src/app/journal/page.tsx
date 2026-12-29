import type { Metadata } from "next";
import { Block, Lead } from "@/components/journal/banner";
import { PageTitle } from "@/components/site/page-title";
import { getPosts } from "@/lib/journal";

export const metadata: Metadata = {
  title: "Journal: how cursors work and how to make good ones",
  description:
    "Guides and history about mouse pointers: CSS cursors, hotspots, accessibility, animation, and installing your own on Windows, macOS and Linux.",
  alternates: {
    canonical: "/journal",
    types: { "application/rss+xml": "/journal/feed.xml" },
  },
};

/** Two wide, three narrow, one across, and again. */
const WIDTHS = [
  "md:col-span-3",
  "md:col-span-3",
  "md:col-span-2",
  "md:col-span-2",
  "md:col-span-2",
  "md:col-span-6",
];

export default function JournalPage() {
  const [lead, ...rest] = getPosts();
  return (
    <>
      <PageTitle title="Journal">
        How pointers work, where they came from, and how to make one that people
        don’t switch off.
      </PageTitle>
      <Lead post={lead} />
      <div className="grid md:grid-cols-6">
        {rest.map((post, i) => (
          <Block
            key={post.slug}
            post={post}
            className={WIDTHS[i % WIDTHS.length]}
          />
        ))}
      </div>
    </>
  );
}
