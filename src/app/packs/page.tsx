import type { Metadata } from "next";
import Link from "next/link";
import { Faq } from "@/components/seo/faq";
import { arrange } from "@/components/site/arrange";
import { PageTitle } from "@/components/site/page-title";
import { Scene } from "@/components/site/scene";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { getPacks } from "@/lib/art/load";
import type { Role } from "@/lib/art/roles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pointer packs for Windows and the web",
  description:
    "Complete cursor sets with every pointer redrawn: arrow, link, text, busy, resize and more. Install on Windows or use on a site with one CSS file.",
  alternates: { canonical: "/packs" },
};

/** The best looking first, because arrangements feature the first one. */
const FACES: Role[] = [
  "arrow",
  "hand",
  "grab",
  "help",
  "move",
  "pen",
  "wait",
  "not-allowed",
  "crosshair",
  "up",
];

export default function PacksPage() {
  return (
    <>
      <PageTitle title="Pointer packs">
        Seventeen pointers per set, drawn to match. Install one on Windows, or
        add a single CSS file and your whole site changes hands.
      </PageTitle>
      <div className="grid md:grid-cols-2">
        {getPacks().map((pack, i) => (
          <Link
            key={pack.id}
            href={`/packs/${pack.id}`}
            className={cn(
              "relative min-h-[24rem] overflow-hidden p-6 md:min-h-[30rem] md:p-10",
              DARK_GROUNDS.includes(pack.ground) ? "text-white" : "text-black"
            )}
            style={{ background: GROUNDS[pack.ground] }}
          >
            <span className="display relative z-10 block text-4xl md:text-5xl">
              {pack.name}
            </span>
            <Scene
              actors={arrange(
                FACES.filter((role) => role in pack.roles).map(
                  (role) => `${pack.id}~${role}`
                ),
                i
              )}
              className="top-20 md:top-28"
            />
          </Link>
        ))}
      </div>
      <Faq page="packs" />
    </>
  );
}
