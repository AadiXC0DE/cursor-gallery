import type { Metadata } from "next";
import Link from "next/link";
import { Faq } from "@/components/seo/faq";
import { PageTitle } from "@/components/site/page-title";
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

const FACES: Role[] = ["arrow", "hand", "wait", "grab"];

export default function PacksPage() {
  return (
    <>
      <PageTitle title="Pointer packs">
        Seventeen pointers per set, drawn to match. Install one on Windows, or
        add a single CSS file and your whole site changes hands.
      </PageTitle>
      <div className="grid md:grid-cols-2">
        {getPacks().map((pack) => (
          <Link
            key={pack.id}
            href={`/packs/${pack.id}`}
            className={cn(
              "group flex min-h-80 flex-col justify-between gap-12 p-6 md:p-10",
              DARK_GROUNDS.includes(pack.ground) ? "text-white" : "text-black"
            )}
            style={{ background: GROUNDS[pack.ground] }}
          >
            <span className="display text-4xl md:text-5xl">{pack.name}</span>
            <span className="grid grid-cols-4 items-center gap-6">
              {FACES.map((role) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={role}
                  src={`/art/${pack.id}~${role}.${role === "wait" ? "live." : ""}svg`}
                  alt=""
                  loading="lazy"
                  className="w-full max-w-28 transition-transform duration-300 group-hover:-translate-y-1.5"
                />
              ))}
            </span>
          </Link>
        ))}
      </div>
      <Faq page="packs" />
    </>
  );
}
