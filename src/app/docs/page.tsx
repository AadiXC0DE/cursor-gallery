import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Code } from "@/components/code/code";
import { Contents } from "@/components/docs/contents";
import { Install } from "@/components/docs/install";
import { LiveCursor } from "@/components/docs/live-cursor";
import { RunEffect } from "@/components/effects/run";
import { Specimen } from "@/components/packs/specimen";
import { fan } from "@/components/site/arrange";
import { SceneHeader } from "@/components/site/scene-header";
import { SnippetPicker } from "@/components/site/snippet-picker";
import { getPack } from "@/lib/art/load";
import { getEffect } from "@/lib/effects";
import { SITE } from "@/lib/site";
import { summarizePack, tilesFor } from "@/lib/summary";

export const metadata: Metadata = {
  title: "Docs",
  description:
    "Add Cursor Gallery cursors, packs and effects to React, plain HTML, Windows, macOS and Linux, or let a coding agent do it.",
  alternates: { canonical: "/docs" },
};

function Section({
  id,
  title,
  children,
}: {
  id: string;
  title: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className="flex scroll-mt-28 flex-col gap-7 border-b border-border py-14 first:pt-10 last:border-0 lg:scroll-mt-16 lg:first:pt-0"
    >
      <h2 className="display text-4xl md:text-6xl">{title}</h2>
      <div className="flex min-w-0 flex-col gap-5 [&>p]:max-w-2xl leading-relaxed text-muted-foreground [&_a]:text-foreground [&_p>code]:font-mono [&_p>code]:text-[0.9em] [&_p>code]:text-foreground">
        {children}
      </div>
    </section>
  );
}

/** Code, and next to it the thing the code makes. */
const Pair = ({ children }: { children: ReactNode }) => (
  <div className="grid min-w-0 xl:grid-cols-2 [&>*]:min-w-0">{children}</div>
);

const PARTS = [
  { id: "react", title: "React" },
  { id: "effects", title: "Effects" },
  { id: "packs", title: "Packs in CSS" },
  { id: "html", title: "Without a build" },
  { id: "windows", title: "On your computer" },
  { id: "agents", title: "Coding agents" },
  { id: "manners", title: "Good manners" },
  { id: "one", title: "From version 1" },
];

const PASTE = [
  "penguin",
  "rubber-duck",
  "pencil",
  "cat",
  "rocket",
  "toaster",
  "hand-point",
  "pizza",
  "ghost",
  "sword",
  "paper-plane",
  "snail",
];

export default function DocsPage() {
  const silk = getEffect("silk")!;
  const pack = summarizePack(getPack("gallery")!);
  return (
    <>
      <SceneHeader
        ground="lemon"
        actors={fan([
          "screwdriver",
          "paperclip",
          "stapler",
          "tape-measure",
          "toaster",
          "penguin",
        ])}
      >
        <h1 className="display text-6xl md:text-9xl">Docs</h1>
        <p className="max-w-md text-lg leading-relaxed">
          Short, because there isn’t much to it. Files land in your project and
          belong to you.
        </p>
      </SceneHeader>
      <div className="shell lg:grid lg:grid-cols-[14rem_1fr] lg:gap-16 lg:pt-20">
        <Contents parts={PARTS} />
        <div className="min-w-0">
          <Section id="react" title="React">
            <p>
              Pick anything in the gallery and run its command. It works in any
              project set up for the{" "}
              <Link href="https://ui.shadcn.com/docs/cli" className="link">
                shadcn CLI
              </Link>
              , and React is the only dependency.
            </p>
            <Install item={`${SITE.url}/registry/penguin`} />
            <p>
              You get two files in <code>components/cursor</code>: the drawing,
              and <code>custom-cursor.tsx</code>, which follows the pointer and
              is shared by every cursor. Mount it once in your root layout.
            </p>
            <Pair>
              <Code
                title="app/layout.tsx"
                code={`import { CustomCursor } from "@/components/cursor/custom-cursor";
import PenguinCursor from "@/components/cursor/penguin";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <CustomCursor cursor={PenguinCursor} size={34} />
      </body>
    </html>
  );
}`}
              />
              <LiveCursor cursor={tilesFor(["penguin"])[0]} />
            </Pair>
            <p>
              Moving the mouse never re-renders React. The host moves one
              element directly, and sets <code>data-over</code> on it over
              anything clickable and <code>data-down</code> while a button is
              held. The drawing’s CSS does the rest.
            </p>
          </Section>

          <Section id="effects" title="Effects">
            <Install item={`${SITE.url}/registry/effect-silk`} />
            <Pair>
              <Code
                code={`import { CursorEffect } from "@/components/cursor/cursor-effect";
import { silk } from "@/components/cursor/effects/silk";

// Over the whole page
<CursorEffect effect={silk} options={{ width: 20 }} />

// Inside one element
<section ref={hero}>
  <CursorEffect effect={silk} within={hero} />
</section>`}
                title="hero.tsx"
              />
              <RunEffect
                id={silk.id}
                fn={silk.fn}
                ground={silk.ground}
                options={{ width: 20 }}
                className="min-h-80"
              />
            </Pair>
            <p>
              Each effect is a plain function that starts when you call it and
              returns a function that stops it, so it works in any framework.
              The loop sleeps when the pointer is still.
            </p>
            <Code
              language="vue"
              title="Trail.vue"
              code={`<script setup>
import { onMounted, onUnmounted } from "vue";
import { silk } from "./effects/silk";

let stop;
onMounted(() => (stop = silk({ width: 20 })));
onUnmounted(() => stop());
</script>`}
            />
            <Code
              language="svelte"
              title="Trail.svelte"
              code={`<script>
  import { silk } from "./effects/silk";
  $effect(() => silk({ width: 20 }));
</script>`}
            />
          </Section>

          <Section id="packs" title="Packs in CSS">
            <p>
              A pack is one stylesheet. Link it and links, text, buttons, fields
              and disabled controls all get their pointer. For anything else,
              use the variables.
            </p>
            <Pair>
              <Code
                className="h-full"
                language="css"
                title="styles.css"
                code={`@import url("${SITE.url}/packs/gallery/cursors.css");

.card { cursor: var(--gallery-grab); }
.card:active { cursor: var(--gallery-grabbing); }
.splitter { cursor: var(--gallery-ew-resize); }`}
              />
              <Specimen pack={pack} />
            </Pair>
          </Section>

          <Section id="html" title="Without a build">
            <p>
              Every cursor and effect page has an HTML tab. Copy it, paste it
              before <code>&lt;/body&gt;</code>, done. In Webflow, Framer,
              WordPress or Squarespace, use the custom code or embed block.
            </p>
            <SnippetPicker cursors={tilesFor(PASTE)} />
          </Section>

          <Section id="windows" title="On your computer">
            <p>
              <strong className="text-foreground">Windows.</strong> Download a
              pack, unzip it, right-click <code>install.inf</code> and choose
              Install (on Windows 11, under “Show more options”). Then open
              Mouse settings, Additional mouse settings, Pointers, and pick it
              from the list. For a single cursor, press Browse on that same tab
              and choose the <code>.ani</code> or <code>.cur</code> file.
            </p>
            <p>
              <strong className="text-foreground">macOS.</strong> Choose Mac
              beside the download button to get a <code>.cape</code> file. macOS
              has no built-in way to change the pointer’s shape, so it opens in
              the free app{" "}
              <Link
                href="https://github.com/sdmj76/Mousecape-swiftUI"
                className="link"
              >
                Mousecape-swiftUI
              </Link>
              , on macOS 14 and later. Read the app’s own notes before you
              install it. The{" "}
              <Link href="/use/mac" className="link">
                Mac guide
              </Link>{" "}
              has the steps.
            </p>
            <p>
              <strong className="text-foreground">Linux.</strong> Choose Linux
              beside the download button to get an Xcursor theme. Unpack it into{" "}
              <code>~/.icons</code> and pick it in GNOME Tweaks or Plasma’s
              System Settings. The{" "}
              <Link href="/use/linux" className="link">
                Linux guide
              </Link>{" "}
              has the commands.
            </p>
            <p>
              The Linux and Mac files are tested against the published formats,
              but not yet on a real Linux desktop or a real Mac.
            </p>
          </Section>

          <Section id="agents" title="Coding agents">
            <p>
              Add the registry once and any agent that speaks to the shadcn CLI
              or its MCP server can search and install by name.
            </p>
            <Code
              language="json"
              title="components.json"
              code={`{
  "registries": {
    "@cursor-gallery": "${SITE.url}/r/{name}.json"
  }
}`}
            />
            <Install item="@cursor-gallery/rubber-duck" />
            <p>
              Cursors go by their id, packs are <code>pack-gallery</code>,
              effects are <code>effect-silk</code>. There is a plain-text index
              at{" "}
              <a href="/llms.txt" className="link">
                /llms.txt
              </a>{" "}
              and a full one at{" "}
              <a href="/llms-full.txt" className="link">
                /llms-full.txt
              </a>
              .
            </p>
          </Section>

          <Section id="manners" title="Good manners">
            <p>
              Some people have made their system pointer large, or bright, or
              both, because they lose it otherwise. A custom cursor takes that
              away from them. Everything here does nothing on touch screens and
              holds still under reduced motion, and packs step aside in forced
              colours mode, but no website can read someone’s pointer size.
            </p>
            <p>
              So use them where they add something: a portfolio, a game, a
              launch page, one section of a longer page. Leave them off forms,
              checkouts and tools people use all day, and if you can, offer a
              way to turn them off. There is{" "}
              <Link
                href="/journal/before-you-replace-the-pointer"
                className="link"
              >
                more about this in the journal
              </Link>
              .
            </p>
          </Section>

          <Section id="one" title="From version 1">
            <p>
              Every old install address still works. New downloads of a cursor
              no longer need framer-motion. The ones that were retired still
              install, but aren’t in the gallery, and need the{" "}
              <code>track</code> prop on <code>CustomCursor</code> so they
              receive live coordinates.
            </p>
          </Section>
        </div>
      </div>
    </>
  );
}
