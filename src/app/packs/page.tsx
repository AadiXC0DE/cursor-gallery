import type { Metadata } from "next";
import Link from "next/link";
import { Crowd } from "@/components/packs/crowd";
import { Faq } from "@/components/seo/faq";
import { arrange, below } from "@/components/site/arrange";
import { Scene } from "@/components/site/scene";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { getPacks } from "@/lib/art/load";
import type { Role } from "@/lib/art/roles";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Pointer packs for Windows, Mac, Linux and the web",
  description:
    "Complete cursor sets with every pointer redrawn: arrow, link, text, busy, resize and more. Install on Windows, Mac or Linux, or use one on a site with a CSS file.",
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

/** By name, but nobody sits beside or under a pack on the same ground. */
function apart<T extends { ground: string }>(packs: T[]) {
  const left = [...packs];
  const placed: T[] = [];
  while (left.length) {
    const near = placed.slice(-2).map(({ ground }) => ground);
    const next = left.findIndex(({ ground }) => !near.includes(ground));
    placed.push(...left.splice(Math.max(next, 0), 1));
  }
  return placed;
}

export default function PacksPage() {
  const packs = apart(getPacks());
  return (
    <>
      <Crowd
        arrows={packs.map(({ id }) => `/art/${id}~arrow.svg`)}
        stars={["rubber-duck", "penguin", "snail", "cat"].map(
          (id) => `/art/${id}.live.svg`
        )}
      >
        <div className="flex flex-col items-center gap-7 text-center">
          <h1
            data-clear
            className="display text-[clamp(3rem,10vw,9.5rem)] select-none"
          >
            <span className="block">Pointer</span>
            <span className="block">packs</span>
          </h1>
          <p
            data-clear
            className="max-w-xl text-balance text-lg leading-relaxed text-muted-foreground"
          >
            Seventeen pointers per set, drawn to match. Install one on your
            computer, or add a single CSS file and your whole site changes
            hands.
          </p>
        </div>
      </Crowd>
      <div className="grid md:grid-cols-2">
        {packs.map((pack, i) => (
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
              actors={below(
                arrange(
                  FACES.filter((role) => role in pack.roles).map(
                    (role) => `${pack.id}~${role}`
                  ),
                  i
                )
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
