import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/site/page-title";
import { GAMES } from "@/content/games";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Mouse games",
  description:
    "Four small games you play with nothing but your pointer: find yourself in a crowd of cursors, herd ducklings, keep a steady hand, test your aim.",
  alternates: { canonical: "/play" },
};

export default function PlayPage() {
  return (
    <>
      <PageTitle title="Play">
        Four small games with no buttons to learn. You have been practising with
        this thing for years.
      </PageTitle>
      <div className="grid md:grid-cols-2">
        {GAMES.map((game) => (
          <Link
            key={game.id}
            href={`/play/${game.id}`}
            className={cn(
              "group flex min-h-[24rem] flex-col justify-between gap-12 p-6 md:p-10",
              DARK_GROUNDS.includes(game.ground) ? "text-white" : "text-black"
            )}
            style={{ background: GROUNDS[game.ground] }}
          >
            <span className="flex items-end gap-5">
              {game.art.map((art, i) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={i}
                  src={`/art/${art}.svg`}
                  alt=""
                  className="w-24 transition-transform duration-300 group-hover:-translate-y-2 md:w-28"
                  style={{
                    transitionDelay: `${i * 50}ms`,
                    rotate: game.id === "you" ? `${i * 90}deg` : undefined,
                  }}
                />
              ))}
            </span>
            <span className="flex flex-col gap-3">
              <span className="display text-5xl md:text-6xl">{game.name}</span>
              <span className="text-lg">{game.about}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
