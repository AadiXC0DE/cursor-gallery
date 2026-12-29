"use client";

import Link from "next/link";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
  type RefObject,
} from "react";
import { GAMES, type Game } from "@/content/games";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { Scene } from "@/components/site/scene";
import { GameScene } from "@/components/play/scenes";
import { endingFor, type Ending } from "@/components/play/endings";
import {
  coarse,
  play,
  readDaily,
  saveDaily,
  seeded,
  today,
  toggleSound,
  useSound,
  type Daily,
} from "@/components/play/feel";
import { savePicture } from "@/components/play/share";
import { hold, letGo } from "@/lib/hand";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

export interface Finish {
  /** Something to look at next to the ending. */
  extra?: ReactNode;
  /** There is no score to speak of. */
  lost?: boolean;
  /** One more sentence about this round. */
  note?: string;
}

export interface Round {
  /** The playing field. */
  field: RefObject<HTMLDivElement | null>;
  /** Chance. The same for everyone in the daily round. */
  random: () => number;
  /** Text for the top of the screen: progress, time. */
  setStatus: (status: string) => void;
  /** Ends the game with a score in the game's unit (ms for seconds). */
  finish: (score: number, more?: Finish) => void;
}

type Phase =
  | { name: "ready" }
  | { name: "count" | "playing"; day: string | null; random: () => number }
  | ({
      name: "done";
      day: string | null;
      score: number;
      best: number | null;
      record: boolean;
      daily: Daily | null;
      ending: Ending;
    } & Finish);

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

const never = () => () => {};

/** Start screen, playing field and results, shared by every game. */
export function GameFrame({
  id,
  pointer,
  countdown = false,
  children,
}: {
  id: Game["id"];
  /** The cursor to play with. Leave it out to keep whatever they have on. */
  pointer?: string;
  /** For games where the clock starts without you. */
  countdown?: boolean;
  children: (round: Round) => ReactNode;
}) {
  const game = GAMES.find((item) => item.id === id)!;
  const next = GAMES[(GAMES.indexOf(game) + 1) % GAMES.length];
  const [phase, setPhase] = useState<Phase>({ name: "ready" });
  const [status, setStatus] = useState("");
  const field = useRef<HTMLDivElement>(null);
  const first = useRef<HTMLButtonElement>(null);
  const day = useRef<string | null>(null);
  /** A round ends once, though a game may say so again before it is gone. */
  const open = useRef(false);
  const dark = DARK_GROUNDS.includes(game.ground);
  const playing = phase.name === "playing" || phase.name === "count";

  const start = (daily: boolean) => {
    const date = daily ? today() : null;
    day.current = date;
    open.current = true;
    setStatus("");
    window.scrollTo({ top: 0, behavior: "instant" });
    setPhase({
      name: countdown ? "count" : "playing",
      day: date,
      random: date ? seeded(`${id} ${date}`) : Math.random,
    });
  };

  const finish = useCallback(
    (score: number, more: Finish = {}) => {
      if (!open.current) return;
      open.current = false;
      const { higherWins } = GAMES.find((item) => item.id === id)!;
      const before = readBest(id);
      const record =
        !more.lost &&
        (before === null || (higherWins ? score > before : score < before));
      if (record) saveBest(id, score);
      const ending = endingFor(id, score, !!more.lost);
      play(more.lost || ending.title ? "lose" : "win");
      setPhase({
        name: "done",
        day: day.current,
        score,
        best: record ? score : before,
        record,
        daily: day.current
          ? saveDaily(id, day.current, more.lost ? null : score)
          : null,
        ending,
        ...more,
      });
    },
    [id]
  );

  useEffect(() => {
    if (!playing) return;
    const box = field.current!;
    box.focus({ preventScroll: true });
    const quit = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPhase({ name: "ready" });
    };
    // The field is the whole screen, so nothing should slide it away.
    const stay = (event: Event) => event.preventDefault();
    window.addEventListener("keydown", quit);
    box.addEventListener("wheel", stay, { passive: false });
    box.addEventListener("touchmove", stay, { passive: false });
    return () => {
      window.removeEventListener("keydown", quit);
      box.removeEventListener("wheel", stay);
      box.removeEventListener("touchmove", stay);
    };
  }, [playing]);

  // Back to a button when a round ends, but not when the page opens.
  const opened = useRef(false);
  useEffect(() => {
    if (playing) opened.current = true;
    else if (opened.current) first.current?.focus({ preventScroll: true });
  }, [playing, phase.name]);

  // Leaving the page mid-game must not leave the dog in someone's hand.
  useEffect(() => letGo, []);

  const button = dark ? "btn-paper" : "btn-ink";
  const amount = (score: number) =>
    game.unit === "s"
      ? (score / 1000).toFixed(1)
      : game.unit === "px"
        ? score.toFixed(1)
        : String(Math.round(score));
  const withUnit = (score: number) =>
    `${amount(score)}${game.unit === "%" ? "" : " "}${game.unit}`;

  return (
    <div
      ref={field}
      tabIndex={-1}
      onPointerEnter={(event) => {
        if (pointer && event.pointerType === "mouse")
          hold({ id: pointer, element: null });
      }}
      onPointerLeave={letGo}
      className={cn(
        "relative mt-16 h-[calc(100svh-4rem)] min-h-[34rem] select-none overflow-hidden outline-none",
        playing && "touch-none overscroll-none",
        dark ? "text-white" : "text-black"
      )}
      style={{ background: GROUNDS[game.ground] }}
    >
      {phase.name === "count" && (
        <Countdown
          onDone={() => setPhase({ ...phase, name: "playing" })}
          line={game.goal}
        />
      )}
      {phase.name === "playing" && (
        <>
          {children({ field, random: phase.random, setStatus, finish })}
          <p className="pointer-events-none absolute left-5 top-4 z-[999] max-w-[52%] font-bold tabular-nums md:left-8 md:top-6 md:text-lg">
            {status}
          </p>
        </>
      )}
      <div
        className="absolute right-3 top-3 z-[999] flex gap-5 px-2 py-1 font-bold md:right-6 md:top-5 md:text-lg"
        style={{ background: GROUNDS[game.ground] }}
        onPointerDown={(event) => event.stopPropagation()}
      >
        {playing && (
          <button
            type="button"
            className="cursor-pointer underline decoration-2 underline-offset-4"
            onClick={() => setPhase({ name: "ready" })}
          >
            Quit
          </button>
        )}
        <SoundToggle />
      </div>

      {phase.name === "ready" && (
        <div className="relative flex h-full flex-col items-start justify-end gap-5 p-5 pb-10 md:gap-7 md:p-12 [&>:not(:first-child)]:relative [&>:not(:first-child)]:z-10">
          <GameScene id={id} className="bottom-[23rem] md:bottom-[24rem]" />
          <h1 className="display text-6xl md:text-[8.5rem]">{game.name}</h1>
          <p
            className={cn(
              "max-w-lg text-lg leading-relaxed",
              game.touch && "pointer-coarse:hidden"
            )}
          >
            {game.rules}
          </p>
          {game.touch && (
            <p className="hidden max-w-lg text-lg leading-relaxed pointer-coarse:block">
              {game.touch}
            </p>
          )}
          <div className="flex flex-wrap items-center gap-x-3 gap-y-4">
            <button
              ref={first}
              type="button"
              className={button}
              onClick={() => start(false)}
            >
              Start
            </button>
            {game.daily && (
              <button
                type="button"
                className={button}
                onClick={() => start(true)}
              >
                Today’s round
              </button>
            )}
          </div>
          {game.daily && (
            <DailyNote id={id} print={withUnit} what={game.daily} />
          )}
        </div>
      )}

      {phase.name === "done" && (
        <div className="relative flex h-full flex-col overflow-x-hidden overflow-y-auto md:flex-row">
          <div className="relative z-10 flex shrink-0 flex-col items-start justify-center gap-4 p-5 pt-14 md:w-[47%] md:gap-6 md:p-12">
            <h1
              className={cn(
                "display whitespace-nowrap",
                phase.ending.title
                  ? "text-6xl lg:text-[7rem]"
                  : "text-7xl lg:text-[9rem]"
              )}
            >
              {phase.ending.title ?? (
                <>
                  {amount(phase.score)}
                  <span className="text-[0.5em] normal-case"> {game.unit}</span>
                </>
              )}
            </h1>
            <div role="status" className="flex max-w-md flex-col gap-2">
              <p className="text-xl font-bold leading-snug md:text-2xl">
                {phase.ending.line}
              </p>
              <p className="leading-relaxed">
                {phase.note && `${phase.note} `}
                {phase.record
                  ? "That is your best so far."
                  : phase.best !== null &&
                    `Your best is ${withUnit(phase.best)}.`}
              </p>
              {phase.daily && (
                <p className="leading-relaxed">
                  {phase.daily.score === null
                    ? "Your first go today counts, and you lost it. The streak starts again tomorrow."
                    : `Your first go today counts, and it was ${withUnit(phase.daily.score)}. ${days(phase.daily.streak)}`}
                </p>
              )}
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                ref={first}
                type="button"
                className={button}
                onClick={() => start(!!phase.day)}
              >
                Again
              </button>
              <Link href={`/play/${next.id}`} className={button}>
                {next.name}
              </Link>
            </div>
            <Share
              game={game}
              score={phase.ending.title?.toUpperCase() ?? withUnit(phase.score)}
              ending={phase.ending}
              line={`${phase.day ? `${game.name}, ${phase.day}. ` : ""}${phase.ending.share.replace("{score}", withUnit(phase.score))}`}
            />
          </div>
          <div className="relative flex min-h-[19rem] flex-1 flex-col md:min-h-0">
            <div className="relative min-h-[15rem] flex-1 overflow-x-visible overflow-y-clip">
              <Scene auto actors={phase.ending.actors} />
            </div>
            {phase.extra}
          </div>
        </div>
      )}
    </div>
  );
}

const days = (streak: number) =>
  streak === 1
    ? "Day one of a streak, kept in this browser only."
    : `${streak} days in a row, kept in this browser only.`;

function SoundToggle() {
  const on = useSound();
  return (
    <button
      type="button"
      aria-pressed={on}
      className="cursor-pointer underline decoration-2 underline-offset-4"
      onClick={toggleSound}
    >
      <span className="sr-only">Sound </span>
      <span aria-hidden="true">{on ? "Sound on" : "Sound off"}</span>
    </button>
  );
}

function Countdown({ onDone, line }: { onDone: () => void; line?: string }) {
  const [left, setLeft] = useState(3);
  const done = useRef(onDone);
  useEffect(() => {
    done.current = onDone;
  }, [onDone]);
  useEffect(() => {
    play("tick");
    const timer = setTimeout(
      () => (left > 1 ? setLeft(left - 1) : done.current()),
      520
    );
    return () => clearTimeout(timer);
  }, [left]);
  return (
    <div className="absolute inset-0 flex flex-col items-center justify-center gap-6 p-5 text-center">
      <span
        key={left}
        className="display text-[16rem] motion-safe:animate-[pop_0.2s_ease-out] md:text-[26rem]"
        aria-hidden="true"
      >
        {left}
      </span>
      <p className="text-xl font-bold md:text-2xl">{line}</p>
    </div>
  );
}

/** What the daily round is, and how yours went. Only the browser knows. */
function DailyNote({
  id,
  what,
  print,
}: {
  id: string;
  what: string;
  print: (score: number) => string;
}) {
  const saved = useSyncExternalStore(
    never,
    () => JSON.stringify(readDaily(id)),
    () => "null"
  );
  const daily = JSON.parse(saved) as Daily | null;
  const date = useSyncExternalStore(never, today, () => "");
  return (
    <p className="max-w-lg leading-relaxed">
      {daily && daily.day === date
        ? daily.score === null
          ? "You lost today’s round. There is another at midnight UTC."
          : `Today you got ${print(daily.score)}. ${days(daily.streak)}`
        : `Today’s round has ${what} for everyone, and changes at midnight UTC. Your streak is kept in this browser only.`}
    </p>
  );
}

function Share({
  game,
  score,
  ending,
  line,
}: {
  game: Game;
  score: string;
  ending: Ending;
  line: string;
}) {
  const [said, setSaid] = useState("");
  const address = `${SITE.url}/play/${game.id}`;
  const link =
    "cursor-pointer font-bold underline decoration-2 underline-offset-4";
  return (
    <div className="flex flex-wrap items-center gap-x-6 gap-y-2">
      <button
        type="button"
        className={link}
        onClick={() =>
          navigator.clipboard.writeText(`${line} ${address}`).then(
            () => setSaid("Copied. Paste it at someone."),
            () => setSaid("Your browser would not let us copy.")
          )
        }
      >
        Copy result
      </button>
      <button
        type="button"
        className={link}
        onClick={() =>
          savePicture({
            game,
            score,
            line: ending.line,
            // The biggest ones make the picture.
            art: [
              ...new Set(
                [...ending.actors]
                  .sort((a, b) => b.size - a.size)
                  .map(({ art }) => art)
              ),
            ],
            address: address.replace(/^https?:\/\//, ""),
          }).then(
            () => setSaid("Saved."),
            () => setSaid("The picture did not work out.")
          )
        }
      >
        Save picture
      </button>
      <span role="status">{said}</span>
    </div>
  );
}

/** A finger covers what it points at, so games may ask. */
export const useCoarse = () => useSyncExternalStore(never, coarse, () => false);
