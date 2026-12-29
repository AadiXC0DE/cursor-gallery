import type { Metadata } from "next";
import { Browser } from "@/components/cursors/browser";
import { Faq } from "@/components/seo/faq";
import { PageTitle } from "@/components/site/page-title";
import { getCursors } from "@/lib/art/load";
import { browserEntries } from "@/lib/summary";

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
        do when it meets a link.{" "}
        <span className="pointer-coarse:hidden">
          Hover to pick one up, click to take it.
        </span>
        <span className="hidden pointer-coarse:inline">
          They stir as they pass the middle of the screen. Tap one to take it.
        </span>
      </PageTitle>
      <Browser cursors={browserEntries()} />
      <Faq page="cursors" />
    </>
  );
}
