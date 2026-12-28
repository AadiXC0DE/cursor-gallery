import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Code, Command } from "@/components/code/code";
import { CodeTabs } from "@/components/code/tabs";
import { WearButton } from "@/components/hand/wear-button";
import { Breadcrumbs } from "@/components/seo/json-ld";
import { Recolor } from "@/components/packs/recolor";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { getPack, getPacks } from "@/lib/art/load";
import { ROLES, type Role } from "@/lib/art/roles";
import { SITE } from "@/lib/site";
import { summarizePack } from "@/lib/summary";
import { cn } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => getPacks().map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const pack = getPack((await params).id);
  if (!pack) return {};
  const title = `${pack.name} pointer pack`;
  const description = `${pack.about.replace(/\.$/, "")}. ${Object.keys(pack.roles).length} matching cursors for Windows and CSS, free.`;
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
      <div
        className={cn("pt-16", dark ? "text-white" : "text-black")}
        style={{ background: GROUNDS[pack.ground] }}
      >
        <div className="shell flex flex-col gap-8 pb-12 pt-16 md:flex-row md:items-end md:justify-between md:pt-24">
          <div className="flex flex-col gap-5">
            <h1 className="display text-6xl md:text-8xl">{pack.name}</h1>
            <p className="max-w-lg text-lg leading-relaxed">{pack.about}</p>
          </div>
          <WearButton
            item={{ kind: "pack", id: pack.id, name: pack.name }}
            className={dark ? "btn-paper" : "btn-ink"}
          />
        </div>
      </div>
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
