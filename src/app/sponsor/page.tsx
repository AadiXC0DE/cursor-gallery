import type { Metadata } from "next";
import Link from "next/link";
import { GitHubMark } from "@/components/brand-marks";
import { PageTitle } from "@/components/site/page-title";
import { crowd, wall } from "@/components/site/arrange";
import { Scene } from "@/components/site/scene";
import { GROUNDS } from "@/lib/art/grounds";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Sponsor",
  description: "Two ways to say thanks for Cursor Gallery, one of them free.",
  alternates: { canonical: "/sponsor" },
};

const WAYS = [
  {
    // A shelf of cups. They jump.
    actors: wall(["coffee"], { cols: 4, rows: 2, size: 34, does: "hop" }),
    ground: "coral",
    title: "Buy a coffee",
    body: "One-off, any amount. It goes straight to the person who draws these.",
    label: "Buy me a coffee",
    href: SITE.coffee,
  },
  {
    // A pile of change. It scatters.
    actors: crowd(["pixel-coin"], { cols: 6, rows: 3, size: 27 }),
    ground: "sky",
    title: "Star the repo",
    body: "Costs nothing, and it is how other people find the project.",
    label: "Star on GitHub",
    href: SITE.repo,
  },
] as const;

export default function SponsorPage() {
  return (
    <>
      <PageTitle title="Keep it free">
        There is no paid tier and no newsletter. If it made your site or your
        desktop a little nicer, here are two ways to say thanks.
      </PageTitle>
      <div className="grid text-black md:grid-cols-2">
        {WAYS.map((way) => (
          <section
            key={way.title}
            className="relative flex min-h-[36rem] flex-col items-start justify-end overflow-hidden p-6 md:min-h-[42rem] md:p-10"
            style={{ background: GROUNDS[way.ground] }}
          >
            <Scene actors={way.actors} className="bottom-72" />
            <div className="relative z-10 flex flex-col items-start gap-5">
              <h2 className="display text-4xl md:text-5xl">{way.title}</h2>
              <p className="max-w-sm text-lg leading-relaxed">{way.body}</p>
              <Link href={way.href} target="_blank" className="btn-ink">
                {way.href === SITE.repo && <GitHubMark className="size-4" />}
                {way.label}
              </Link>
            </div>
          </section>
        ))}
      </div>
      <p className="shell pt-14 leading-relaxed text-muted-foreground">
        <span className="block max-w-xl">
          Cursor Gallery is made by{" "}
          <Link href={SITE.authorUrl} className="link text-foreground">
            {SITE.author}
          </Link>
          , a design engineer. Say hello{" "}
          <Link href={SITE.x} className="link text-foreground">
            on X
          </Link>
          .
        </span>
      </p>
    </>
  );
}
