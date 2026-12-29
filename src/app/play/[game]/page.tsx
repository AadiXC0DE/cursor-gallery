import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Herd } from "@/components/play/herd";
import { Hotspot } from "@/components/play/hotspot";
import { Laser } from "@/components/play/laser";
import { Quick } from "@/components/play/quick";
import { Spill } from "@/components/play/spill";
import { Steady } from "@/components/play/steady";
import { You } from "@/components/play/you";
import { GAMES, type Game } from "@/content/games";

const COMPONENTS: Record<Game["id"], () => React.ReactNode> = {
  quick: Quick,
  steady: Steady,
  you: You,
  herd: Herd,
  spill: Spill,
  hotspot: Hotspot,
  laser: Laser,
};

export const dynamicParams = false;
export const generateStaticParams = () => GAMES.map(({ id }) => ({ game: id }));

type Props = { params: Promise<{ game: string }> };

const find = async (params: Props["params"]) => {
  const { game } = await params;
  return GAMES.find(({ id }) => id === game);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const game = await find(params);
  if (!game) return {};
  return {
    title: `${game.name}${game.name.endsWith("?") ? "" : ","} a game for your mouse`,
    description: `${game.about} A free mouse game that runs in your browser, with nothing to install.`,
    alternates: { canonical: `/play/${game.id}` },
  };
}

export default async function GamePage({ params }: Props) {
  const game = await find(params);
  if (!game) notFound();
  const Play = COMPONENTS[game.id];
  return <Play />;
}
