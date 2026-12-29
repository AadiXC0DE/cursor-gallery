import type { Metadata } from "next";
import Link from "next/link";
import { Code } from "@/components/code/code";
import { CopyKeyword } from "@/components/site/copy-keyword";
import { wall } from "@/components/site/arrange";
import { PageTitle } from "@/components/site/page-title";
import { Scene } from "@/components/site/scene";
import { GROUNDS } from "@/lib/art/grounds";
import { ROLE_IDS } from "@/lib/art/roles";
import { KEYWORDS } from "@/lib/css-keywords";

const COUNT = KEYWORDS.reduce((sum, { items }) => sum + items.length, 0);

export const metadata: Metadata = {
  title: "CSS cursor property: every value, live",
  description: `All ${COUNT} CSS cursor keywords. Hover each one to see it on your own system, click to copy, plus how to use an image as a cursor.`,
  alternates: { canonical: "/css-cursors" },
};

export default function CssCursorsPage() {
  return (
    <>
      <PageTitle title="CSS cursors">
        All {COUNT} keywords the browser already knows. Hover one to see how
        your own system draws it, click to copy the line.
      </PageTitle>
      {/* The same keywords as one of our packs draws them. */}
      <div
        className="relative mb-6 h-56 overflow-hidden md:h-80"
        style={{ background: GROUNDS.lemon }}
      >
        <Scene
          actors={wall(
            ROLE_IDS.map((role) => `gallery~${role}`),
            { cols: 10, rows: 3, size: 11, does: "hop" }
          )}
        />
      </div>
      <div className="shell">
        {KEYWORDS.map(({ group, items }) => (
          <section
            key={group}
            aria-label={group}
            className="grid gap-6 border-t border-border py-12 lg:grid-cols-[18rem_1fr] lg:gap-16"
          >
            <h2 className="display text-3xl md:text-4xl">{group}</h2>
            <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
              {items.map((item) => (
                <CopyKeyword key={item.name} {...item} />
              ))}
              {/* Fill the last row, so the grid lines end where they should. */}
              {Array.from({ length: (6 - (items.length % 6)) % 6 }, (_, i) => (
                <span
                  key={i}
                  className={`hidden bg-background ${i < (2 - (items.length % 2)) % 2 ? "sm:block" : ""} ${i < (3 - (items.length % 3)) % 3 ? "xl:block" : "xl:hidden"}`}
                />
              ))}
            </div>
          </section>
        ))}

        <section
          aria-labelledby="image"
          className="grid gap-8 border-t border-border py-12 lg:grid-cols-[18rem_1fr] lg:gap-16"
        >
          <h2 id="image" className="display text-3xl md:text-4xl">
            Your own image
          </h2>
          <div className="flex min-w-0 flex-col gap-6">
            <Code
              title="styles.css"
              language="css"
              code={`.canvas {
  /* image, then the pixel that clicks, then a fallback you can't leave out */
  cursor: url("/brush.png") 4 28, crosshair;
}

/* Sharp on dense screens: two sizes, one cursor */
.canvas {
  cursor: image-set(url("/brush.png") 1x, url("/brush@2x.png") 2x) 4 28, crosshair;
}`}
            />
            <ul className="flex max-w-2xl list-disc flex-col gap-3 pl-5 leading-relaxed text-muted-foreground marker:text-foreground">
              <li>
                Keep it to 32 by 32. Chrome and Firefox refuse anything over
                128, and Chrome hides cursors over 32 when they would overlap
                its own interface.
              </li>
              <li>
                Without the two numbers, the top left corner of the image is
                what clicks. That is the usual reason a custom cursor feels off.
              </li>
              <li>
                Animated images don’t play. For movement you need an element
                that follows the pointer, which is what the{" "}
                <Link href="/cursors" className="link text-foreground">
                  cursors here
                </Link>{" "}
                are.
              </li>
              <li>
                A finished set for every keyword is one file. See the{" "}
                <Link href="/packs" className="link text-foreground">
                  pointer packs
                </Link>
                .
              </li>
            </ul>
          </div>
        </section>
      </div>
    </>
  );
}
