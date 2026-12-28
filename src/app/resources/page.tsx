import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/site/page-title";
import data from "@/content/resources.json";
import { SITE } from "@/lib/site";

export const metadata: Metadata = {
  title: "Cursor resources: libraries, themes, tools and reading",
  description: `${data.length} hand-checked links for custom cursors: web libraries, desktop themes, .cur and .ani editors, effects, articles and sites worth pointing at.`,
  alternates: { canonical: "/resources" },
};

const KINDS = [
  ["library", "Libraries", "Cursors and trails you can add to a site today."],
  ["effect", "Effects", "Single demos worth taking apart."],
  ["theme", "Desktop themes", "Full sets for Windows, macOS and Linux."],
  ["tool", "Tools", "Draw, convert and install cursor files."],
  ["read", "Reading", "Specs, bug reports, history and good arguments."],
  ["inspiration", "Sites", "Places that did something with the pointer."],
] as const;

const host = (url: string) => new URL(url).hostname.replace(/^www\./, "");
const known = (license: string) =>
  !/^(not stated|proprietary)/i.test(license) && license;

export default function ResourcesPage() {
  const checked = data.map(({ verified }) => verified).sort()[0];
  return (
    <>
      <PageTitle title="Elsewhere">
        The rest of the internet’s good cursor work. Every link was opened and
        read before it went on this page, most recently on{" "}
        {new Date(checked).toLocaleDateString("en-GB", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "UTC",
        })}
        .
      </PageTitle>
      <nav
        aria-label="Kinds"
        className="sticky top-16 z-30 border-y border-border bg-background"
      >
        <ul className="shell no-scrollbar flex gap-7 overflow-x-auto text-sm font-semibold">
          {KINDS.map(([kind, title]) => (
            <li key={kind} className="shrink-0">
              <a
                href={`#${kind}`}
                className="flex h-14 items-center text-muted-foreground transition-colors hover:text-foreground"
              >
                {title}
              </a>
            </li>
          ))}
        </ul>
      </nav>
      {KINDS.map(([kind, title, about]) => (
        <section
          key={kind}
          id={kind}
          className="shell grid scroll-mt-20 gap-8 pt-20 lg:grid-cols-[18rem_1fr] lg:gap-16"
        >
          <div className="flex flex-col gap-4 self-start lg:sticky lg:top-40">
            <h2 className="display text-4xl md:text-5xl">{title}</h2>
            <p className="max-w-xs leading-relaxed text-muted-foreground">
              {about}
            </p>
          </div>
          <ul className="grid gap-x-10 sm:grid-cols-2">
            {data
              .filter((entry) => entry.kind === kind)
              .map((entry) => (
                <li
                  key={entry.url}
                  className="group relative flex flex-col gap-2 border-t border-border py-6"
                >
                  <h3 className="text-lg font-bold leading-snug">
                    <a
                      href={entry.url}
                      target="_blank"
                      rel="noopener"
                      className="after:absolute after:inset-0 group-hover:underline group-hover:decoration-2 group-hover:underline-offset-4"
                    >
                      {entry.name}
                    </a>
                  </h3>
                  <p className="text-[15px] leading-relaxed text-muted-foreground">
                    {entry.note}
                  </p>
                  <p className="mt-auto flex flex-wrap gap-x-4 pt-1 text-sm">
                    <span>{host(entry.url)}</span>
                    {known(entry.license) && (
                      <span className="text-muted-foreground">
                        {entry.license}
                      </span>
                    )}
                  </p>
                </li>
              ))}
          </ul>
        </section>
      ))}
      <div className="shell pt-20">
        <p className="max-w-lg leading-relaxed text-muted-foreground">
          Made something that belongs here, or found a dead link?{" "}
          <Link
            href={`${SITE.repo}/issues/new`}
            className="link text-foreground"
          >
            Open an issue
          </Link>{" "}
          or edit <code className="font-mono">src/content/resources.json</code>.
        </p>
      </div>
    </>
  );
}
