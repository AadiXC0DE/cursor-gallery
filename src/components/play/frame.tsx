"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from "react";
import { GAMES, type Game } from "@/content/games";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { GameScene } from "@/components/play/scenes";
import { hold, letGo } from "@/lib/hand";
import { cn } from "@/lib/utils";

export interface Round {
  /** The playing field. */
  field: RefObject<HTMLDivElement | null>;
  /** Text for the top of the screen: progress, time. */
  setStatus: (status: string) => void;
  /** Ends the game with a score in the game's unit (ms for seconds), and optionally something to look at. */
  finish: (score: number, extra?: ReactNode) => void;
}

type Phase =
  | { name: "ready" }
  | { name: "playing" }
  | {
      name: "done";
      score: number;
      best: number;
      record: boolean;
      extra: ReactNode;
    };

const key = (id: string) => `cursor-gallery:best:${id}`;

function readBest(id: string) {
  try {
    const saved = localStorage.getItem(key(id));
    return saved && Number.isFinite(Number(saved)) ? Number(saved) : null;
  } catch {
    return null;
  }
}

function saveBest(id: string, score: number) {
  try {
    localStorage.setItem(key(id), String(score));
  } catch {
    // No storage, no record. The game still counts.
  }
}

/** Start screen, playing field and results, shared by every game. */
export function GameFrame({
  id,
  pointer,
  children,
}: {
  id: Game["id"];
  /** The cursor to play with. Leave it out to keep whatever they have on. */
  pointer?: string;
  children: (round: Round) => ReactNode;
}) {
  const game = GAMES.find((item) => item.id === id)!;
  const next = GAMES[(GAMES.indexOf(game) + 1) % GAMES.length];
  const [phase, setPhase] = useState<Phase>({ name: "ready" });
  const [status, setStatus] = useState("");
  const field = useRef<HTMLDivElement>(null);
  const dark = DARK_GROUNDS.includes(game.ground);
  const playing = phase.name === "playing";

  const finish = (score: number, extra: ReactNode = null) => {
    const before = readBest(id);
    const record =
      before === null || (game.higherWins ? score > before : score < before);
    if (record) saveBest(id, score);
    setPhase({
      name: "done",
      score,
      best: record ? score : before,
      record,
      extra,
    });
  };

  useEffect(() => {
    if (!playing) return;
    const quit = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPhase({ name: "ready" });
    };
    window.addEventListener("keydown", quit);
    return () => window.removeEventListener("keydown", quit);
  }, [playing]);

  // Leaving the page mid-game must not leave the dog in someone's hand.
  useEffect(() => letGo, []);

  const button = dark ? "btn-paper" : "btn-ink";
  const amount = (score: number) =>
    game.unit === "s"
      ? (score / 1000).toFixed(1)
      : game.unit === "px"
        ? score.toFixed(1)
        : String(Math.round(score));

  return (
    <div
      ref={field}
      onPointerEnter={(event) => {
        if (pointer && event.pointerType === "mouse")
          hold({ id: pointer, element: null });
      }}
      onPointerLeave={letGo}
      className={cn(
        "relative mt-16 h-[calc(100svh-4rem)] min-h-[34rem] select-none overflow-hidden",
        playing && "touch-none",
        dark ? "text-white" : "text-black"
      )}
      style={{ background: GROUNDS[game.ground] }}
    >
      {playing && (
        <>
          {children({ field, setStatus, finish })}
          <p className="pointer-events-none absolute left-5 top-4 z-[999] text-lg font-bold tabular-nums md:left-8 md:top-6">
            {status}
          </p>
        </>
      )}

      {phase.name === "ready" && (
        <div className="relative flex h-full flex-col items-start justify-end gap-7 p-5 pb-12 md:p-12 [&>:not(:first-child)]:relative [&>:not(:first-child)]:z-10">
          <GameScene id={id} className="bottom-[23rem] md:bottom-[24rem]" />
          <h1 className="display text-6xl md:text-[8.5rem]">{game.name}</h1>
          <p className="max-w-lg text-lg leading-relaxed">{game.rules}</p>
          {game.mouseOnly && (
            <p className="hidden font-bold pointer-coarse:block">
              This one needs a mouse or a trackpad.
            </p>
          )}
          <button
            type="button"
            className={cn(button, game.mouseOnly && "pointer-coarse:hidden")}
            onClick={() => {
              setStatus("");
              setPhase({ name: "playing" });
            }}
          >
            Start
          </button>
        </div>
      )}

      {phase.name === "done" && (
        <div className="relative flex h-full flex-col justify-center gap-10 overflow-y-auto p-5 md:flex-row md:items-center md:justify-between md:p-12">
          <div className="relative z-10 flex flex-col items-start gap-7">
            <h1 className="display text-7xl whitespace-nowrap md:text-[9rem]">
              {amount(phase.score)}
              <span className="text-[0.5em] normal-case"> {game.unit}</span>
            </h1>
            <p className="text-lg" role="status">
              {phase.record
                ? "That is your best so far."
                : `Your best is ${amount(phase.best)} ${game.unit}.`}
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                className={button}
                onClick={() => setPhase({ name: "playing" })}
              >
                Again
              </button>
              <Link href={`/play/${next.id}`} className={button}>
                {next.name}
              </Link>
            </div>
          </div>
          {phase.extra ?? (
            // Nothing to look at? Then watch it play.
            <GameScene id={id} className="left-[58%] max-md:hidden" />
          )}
        </div>
      )}
    </div>
  );
}
