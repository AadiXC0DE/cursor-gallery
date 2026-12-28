import type { Metadata } from "next";
import { PostCard } from "@/components/journal/post-card";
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

export default function JournalPage() {
  return (
    <>
      <PageTitle title="Journal">
        How pointers work, where they came from, and how to make one that people
        don’t switch off.
      </PageTitle>
      <div className="shell grid gap-x-6 gap-y-14 md:grid-cols-2 lg:grid-cols-3">
        {getPosts().map((post) => (
          <PostCard key={post.slug} post={post} heading="h2" />
        ))}
      </div>
    </>
  );
}
