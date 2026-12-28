import type { Metadata } from "next";
import Link from "next/link";
import { Exhibit } from "@/components/museum/exhibit";
import { PageTitle } from "@/components/site/page-title";
import { EXHIBITS } from "@/content/museum";

export const metadata: Metadata = {
  title: "Museum of the mouse pointer",
  description:
    "The history of the cursor from 1968 to now, and you can use every one: the first arrow, the Mac wristwatch, the hourglass, the beach ball, the iPad circle.",
  alternates: { canonical: "/museum" },
};

export default function MuseumPage() {
  return (
    <>
      <PageTitle title="Museum">
        Nearly sixty years of pointing at things. Move into a year and your
        pointer goes with it. The drawings are ours, made after the originals.
      </PageTitle>
      <nav
        aria-label="Years"
        className="sticky top-16 z-30 border-y border-border bg-background"
      >
        <ul className="shell no-scrollbar flex justify-between gap-5 overflow-x-auto text-sm font-semibold tabular-nums">
          {EXHIBITS.map(({ year }) => (
            <li key={year}>
              <a
                href={`#${year}`}
                className="flex h-14 items-center text-muted-foreground transition-colors hover:text-foreground"
              >
                {year}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {EXHIBITS.map((exhibit) => (
        <Exhibit
          key={exhibit.year}
          exhibit={exhibit}
          name={`y${exhibit.year}`}
        />
      ))}
      <div className="shell flex flex-col items-start gap-6 pt-20">
        <p className="display text-4xl md:text-6xl">What comes next is yours</p>
        <div className="flex flex-wrap gap-3">
          <Link href="/studio" className="btn">
            Draw one
          </Link>
          <Link href="/journal/why-the-pointer-leans" className="btn-line">
            Why it leans
          </Link>
        </div>
      </div>
    </>
  );
}
