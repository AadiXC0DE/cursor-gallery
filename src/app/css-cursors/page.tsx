import type { Metadata } from "next";
import Link from "next/link";
import { Code } from "@/components/code/code";
import { CopyKeyword } from "@/components/site/copy-keyword";
import { crowd, giant, lanes, ring, wall } from "@/components/site/arrange";
import { PageTitle } from "@/components/site/page-title";
import { Scene, type Actor } from "@/components/site/scene";
import { PenPad } from "./pen-pad";
import { DARK_GROUNDS, GROUNDS, type Ground } from "@/lib/art/grounds";
import { ROLE_IDS, type Role } from "@/lib/art/roles";
import { KEYWORDS } from "@/lib/css-keywords";
import { cn } from "@/lib/utils";

const COUNT = KEYWORDS.reduce((sum, { items }) => sum + items.length, 0);

const art = (...roles: Role[]) => roles.map((role) => `gallery~${role}`);

/** A ground for each group, and its own pointers acting on it. */
const ROOMS: Record<string, [Ground, Actor[]]> = {
  General: ["sky", giant(art("arrow", "arrow"))],
  "Links and status": [
    "tomato",
    crowd(art("hand", "help", "wait", "progress"), {
      cols: 3,
      rows: 3,
      size: 36,
      does: "hop",
    }),
  ],
  Selection: ["mint", lanes(art("text", "crosshair"), 34)],
  "Drag and drop": [
    "lilac",
    ring(art("grab", "move", "not-allowed", "grabbing"), 8).map((actor) => ({
      ...actor,
      size: actor.size * 1.3,
    })),
  ],
  "Resize and scroll": [
    "marigold",
    wall(art("ew-resize", "nwse-resize", "ns-resize", "nesw-resize"), {
      cols: 3,
      rows: 5,
      size: 30,
      does: "orbit",
      by: 0.5,
    }),
  ],
  // The nearer you get, the bigger it is.
  Zoom: [
    "blush",
    [
      { art: "magnifier", x: 66, y: 58, size: 92, does: "follow", by: 0.06 },
      { art: "magnifier", x: 22, y: 46, size: 42, does: "follow", by: 0.12 },
      { art: "magnifier", x: 10, y: 86, size: 22, does: "follow", by: 0.2 },
    ],
  ],
};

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
      <div>
        {KEYWORDS.map(({ group, items }) => {
          const [ground, actors] = ROOMS[group] ?? ["bone", wall(art("arrow"))];
          return (
            <section
              key={group}
              aria-label={group}
              className="border-b border-border lg:grid lg:grid-cols-[minmax(20rem,32%)_1fr]"
            >
              <div
                className={cn(
                  "relative flex h-72 flex-col overflow-hidden p-6 md:p-8 lg:h-auto lg:min-h-80",
                  DARK_GROUNDS.includes(ground) ? "text-white" : "text-black"
                )}
                style={{ background: GROUNDS[ground] }}
              >
                <h2 className="display relative z-10 text-4xl md:text-5xl">
                  {group}
                </h2>
                <Scene
                  actors={actors}
                  className="relative inset-auto -mx-6 -mb-6 mt-6 min-h-0 flex-1 md:-mx-8 md:-mb-8"
                />
              </div>
              <div className="grid gap-px bg-border sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => (
                  <CopyKeyword key={item.name} {...item} />
                ))}
                {/* Fill the last row, so the grid lines end where they should. */}
                {Array.from(
                  { length: (6 - (items.length % 6)) % 6 },
                  (_, i) => (
                    <span
                      key={i}
                      className={`hidden bg-background ${i < (2 - (items.length % 2)) % 2 ? "sm:block" : ""} ${i < (3 - (items.length % 3)) % 3 ? "xl:block" : "xl:hidden"}`}
                    />
                  )
                )}
              </div>
            </section>
          );
        })}

        <section
          aria-labelledby="image"
          className="shell grid gap-8 pt-20 lg:grid-cols-2 lg:gap-16"
        >
          <div className="flex flex-col gap-8">
            <h2 id="image" className="display text-5xl md:text-7xl">
              Your own image
            </h2>
            <PenPad />
          </div>
          <div className="flex min-w-0 flex-col gap-6">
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
          </div>
        </section>
      </div>
    </>
  );
}
