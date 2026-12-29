import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Code, Command } from "@/components/code/code";
import { CodeTabs } from "@/components/code/tabs";
import { WearButton } from "@/components/hand/wear-button";
import { Breadcrumbs } from "@/components/seo/json-ld";
import { Recolor } from "@/components/packs/recolor";
import { arrange } from "@/components/site/arrange";
import { SceneHeader } from "@/components/site/scene-header";
import { DARK_GROUNDS } from "@/lib/art/grounds";
import { getPack, getPacks } from "@/lib/art/load";
import { ROLES, type Role } from "@/lib/art/roles";
import { SITE } from "@/lib/site";
import { summarizePack } from "@/lib/summary";

export const dynamicParams = false;
export const generateStaticParams = () => getPacks().map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pack = getPack((await params).id);
  if (!pack) return {};
  const title = `${pack.name} pointer pack`;
  const description = `${pack.about.replace(/\.$/, "")}. ${Object.keys(pack.roles).length} matching cursors for Windows, Mac, Linux and CSS, free.`;
  const url = `/packs/${pack.id}`;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE.name },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default async function PackPage({ params }: Props) {
  const pack = getPack((await params).id);
  if (!pack) notFound();
  const roles = Object.keys(pack.roles) as Role[];
  const dark = DARK_GROUNDS.includes(pack.ground);

  return (
    <>
      <Breadcrumbs
        trail={[
          ["Pointer packs", "/packs"],
          [pack.name, `/packs/${pack.id}`],
        ]}
      />
      <SceneHeader
        ground={pack.ground}
        // Not the arrangement it has on the list of packs.
        actors={arrange(
          roles.map((role) => `${pack.id}~${role}`),
          getPacks().findIndex(({ id }) => id === pack.id) + 3
        )}
      >
        <h1 className="display text-6xl md:text-8xl">{pack.name}</h1>
        <p className="max-w-lg text-lg leading-relaxed">{pack.about}</p>
        <WearButton
          item={{ kind: "pack", id: pack.id, name: pack.name }}
          className={dark ? "btn-paper" : "btn-ink"}
        />
      </SceneHeader>
      <section aria-label="Every pointer" className="shell pt-10">
        <Recolor pack={summarizePack(pack)} />
      </section>

      <section aria-label="Use it" className="shell pt-20 md:pt-28">
        <CodeTabs
          tabs={[
            {
              id: "windows",
              label: "Windows",
              content: (
                <ol className="flex max-w-2xl list-decimal flex-col gap-3 pl-5 leading-relaxed text-muted-foreground marker:font-bold marker:text-foreground">
                  <li>
                    Press “Get it for Windows” and unzip the file. It is built
                    in your browser with the colours you picked.
                  </li>
                  <li>
                    Right-click{" "}
                    <code className="font-mono text-foreground">
                      install.inf
                    </code>{" "}
                    and choose Install. On Windows 11 that is under “Show more
                    options”.
                  </li>
                  <li>
                    Open Mouse settings, then Additional mouse settings, then
                    Pointers. Pick “{pack.name}” and press OK.
                  </li>
                </ol>
              ),
            },
            {
              id: "mac",
              label: "Mac",
              content: (
                <p className="max-w-2xl leading-relaxed text-muted-foreground">
                  macOS can’t change the shape of its pointer by itself, so this
                  takes a free app called Mousecape. Choose Mac beside the
                  download button and open the{" "}
                  <code className="font-mono text-foreground">.cape</code> file
                  with it.{" "}
                  <Link href="/use/mac" className="link text-foreground">
                    The Mac guide
                  </Link>{" "}
                  has the steps, and what to know before you install it.
                </p>
              ),
            },
            {
              id: "linux",
              label: "Linux",
              content: (
                <>
                  <p className="max-w-2xl leading-relaxed text-muted-foreground">
                    Choose Linux beside the download button, unpack the theme,
                    then pick “{pack.name}” in GNOME Tweaks or Plasma’s System
                    Settings.{" "}
                    <Link href="/use/linux" className="link text-foreground">
                      The Linux guide
                    </Link>{" "}
                    covers the rest.
                  </p>
                  <Code
                    title="Terminal"
                    language="bash"
                    code={`mkdir -p ~/.icons
tar -xzf ~/Downloads/${pack.id}-cursors.tar.gz -C ~/.icons`}
                  />
                </>
              ),
            },
            {
              id: "css",
              label: "CSS",
              content: (
                <>
                  <p className="max-w-2xl leading-relaxed text-muted-foreground">
                    Link the hosted file, or download it and serve it yourself.
                    It stays out of the way on touch screens and in forced
                    colours mode. Browsers show the busy pointers as stills.
                  </p>
                  <Code
                    title="index.html"
                    language="html"
                    code={`<link rel="stylesheet" href="${SITE.url}/packs/${pack.id}/cursors.css" />`}
                  />
                  <Code
                    title="styles.css"
                    language="css"
                    code={roles
                      .map(
                        (role) =>
                          `.my-${role} { cursor: var(--${pack.id}-${role}); } /* ${ROLES[role].label} */`
                      )
                      .join("\n")}
                  />
                </>
              ),
            },
            {
              id: "react",
              label: "React",
              content: (
                <>
                  <Command>{`npx shadcn@latest add ${SITE.url}/registry/pack-${pack.id}`}</Command>
                  <Code
                    title="app/layout.tsx"
                    code={`import "@/components/cursor/packs/${pack.id}.css";`}
                  />
                </>
              ),
            },
          ]}
        />
      </section>
    </>
  );
}
