import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/site/page-title";
import { GameScene } from "@/components/play/scenes";
import { GAMES } from "@/content/games";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Mouse games",
  description:
    "Seven small games you play with nothing but your pointer: find yourself in a crowd of cursors, herd ducklings, carry a full cup of coffee, tease a cat.",
  alternates: { canonical: "/play" },
};

export default function PlayPage() {
  return (
    <>
      <PageTitle title="Play">
        Seven small games with no buttons to learn. You have been practising
        with this thing for years.
      </PageTitle>
      <div className="grid md:grid-cols-2">
        {GAMES.map((game) => (
          <Link
            key={game.id}
            href={`/play/${game.id}`}
            className={cn(
              "relative flex min-h-[27rem] flex-col justify-end overflow-hidden p-6 md:min-h-[36rem] md:p-10 md:last:odd:col-span-2",
              DARK_GROUNDS.includes(game.ground) ? "text-white" : "text-black"
            )}
            style={{ background: GROUNDS[game.ground] }}
          >
            <GameScene id={game.id} className="bottom-36 md:bottom-40" />
            <span className="relative z-10 flex flex-col gap-3">
              <span className="display text-5xl md:text-6xl">{game.name}</span>
              <span className="text-lg">{game.about}</span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
