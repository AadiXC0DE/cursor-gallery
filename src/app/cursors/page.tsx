import type { Metadata } from "next";
import { Browser } from "@/components/cursors/browser";
import { PageTitle } from "@/components/site/page-title";
import { getCursors } from "@/lib/art/load";
import { summarizeCursor } from "@/lib/summary";

export function generateMetadata(): Metadata {
  return {
    title: "Animated cursors",
    description: `${getCursors().length} animated cursors to try by hovering. Copy the React component or HTML, or download the Windows .ani file.`,
    alternates: { canonical: "/cursors" },
  };
}

export default function CursorsPage() {
  const cursors = getCursors();
  return (
    <>
      <PageTitle title="Cursors">
        {cursors.length} of them, each drawn by hand and each with something to
        do when it meets a link. Hover to pick one up, click to take it.
      </PageTitle>
      <Browser
        cursors={cursors.map((cursor) => ({
          ...summarizeCursor(cursor),
          about: cursor.about,
          tags: cursor.tags,
          added: cursor.added,
        }))}
      />
    </>
  );
}
