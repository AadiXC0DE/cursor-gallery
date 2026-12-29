"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { loadArt, type LiveArt } from "@/lib/hand";
import { burst, play, shuffled } from "./feel";
import { GameFrame, useCoarse, type Round } from "./frame";

const TOTAL = 10;
/** Cursors whose answer takes some thought. */
const POOL =
  "scissors hand-ok witch-hat heron swordfish coffee magnifier key umbrella wand snail foam-finger chili narwhal feather rocket crown cat octopus paper-plane sword compass typewriter fountain-pen".split(
    " "
  );
/** Guesses are measured on the cursor at the size people use it. */
const REAL_SIZE = 32;

interface Guess {
  art: LiveArt;
  /** Shares of the drawing, from the top left. */
  x: number;
  y: number;
  off: number;
}

export function Hotspot() {
  return (
    <GameFrame id="hotspot">{(round) => <Questions round={round} />}</GameFrame>
  );
}

const truth = ({ hotspot: [x, y], box }: LiveArt) => [x / box, y / box];

/** How far it clicks from the top left, where everyone expects it. */
const oddness = (art: LiveArt) => Math.hypot(...truth(art));
/** On a phone the mark sits above the finger, or nobody could see it. */
const LIFT = 64;

function Questions({
  round: { field, random, setStatus, finish },
}: {
  round: Round;
}) {
  const [arts, setArts] = useState<LiveArt[]>([]);
  const [lost, setLost] = useState(false);
  const [guesses, setGuesses] = useState<Guess[]>([]);
  const [shown, setShown] = useState(false);
  const [aim, setAim] = useState<{ x: number; y: number }>();
  const finger = useCoarse();
  const timer = useRef(0);
  const turn = guesses.length - (shown ? 1 : 0);
  const art = arts[turn];
  const last = shown ? guesses[turn] : undefined;

  useEffect(() => {
    let current = true;
    const picks = shuffled(POOL, random);
    void Promise.allSettled(picks.slice(0, TOTAL + 4).map(loadArt)).then(
      (results) => {
        if (!current) return;
        setLost(results.every(({ status }) => status === "rejected"));
        setArts(
          results
            .flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))
            .slice(0, TOTAL)
            .sort((a, b) => oddness(a) - oddness(b))
        );
      }
    );
    return () => {
      current = false;
      clearTimeout(timer.current);
    };
  }, [random]);

  useEffect(() => {
    if (arts.length) setStatus(`Cursor ${turn + 1} of ${arts.length}`);
  }, [turn, arts.length, setStatus]);

  if (!art)
    return (
      <p className="absolute inset-0 flex items-center justify-center text-xl font-bold">
        {lost
          ? "The cursors did not arrive. Quit and try again."
          : "Fetching ten cursors."}
      </p>
    );

  const next = (all: Guess[]) => {
    clearTimeout(timer.current);
    if (all.length === arts.length)
      return finish(all.reduce((sum, { off }) => sum + off, 0) / all.length, {
        extra: <Answers guesses={all} />,
      });
    setShown(false);
  };

  const guess = (clientX: number, clientY: number, stage: HTMLElement) => {
    const rect = stage.querySelector("img")!.getBoundingClientRect();
    const x = (clientX - rect.left) / rect.width;
    const y = (clientY - rect.top) / rect.height;
    const [tx, ty] = truth(art);
    const off = Math.hypot(x - tx, y - ty) * REAL_SIZE;
    const all = [...guesses, { art, x, y, off }];
    setGuesses(all);
    setShown(true);
    const box = field.current!.getBoundingClientRect();
    if (off < 1.5) {
      play("hit");
      burst(
        field.current,
        clientX - box.left,
        clientY - box.top,
        ["quiet-target", art.id],
        8,
        44
      );
    } else play(off > 8 ? "miss" : "pop");
    timer.current = window.setTimeout(() => next(all), 1500);
  };

  const down = (event: PointerEvent<HTMLDivElement>) => {
    if (shown) return next(guesses);
    if (event.pointerType !== "touch")
      return guess(event.clientX, event.clientY, event.currentTarget);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag(event);
  };
  const drag = (event: PointerEvent<HTMLDivElement>) => {
    const box = field.current!.getBoundingClientRect();
    setAim({
      x: event.clientX - box.left,
      y: event.clientY - box.top - LIFT,
    });
  };
  const up = (event: PointerEvent<HTMLDivElement>) => {
    if (!aim) return;
    setAim(undefined);
    guess(event.clientX, event.clientY - LIFT, event.currentTarget);
  };
  return (
    <div
      className="absolute inset-0 flex cursor-crosshair flex-col items-center justify-center gap-8"
      onPointerDown={down}
      onPointerMove={(event) => aim && drag(event)}
      onPointerUp={up}
      onPointerCancel={() => setAim(undefined)}
    >
      {aim && (
        <svg
          viewBox="-20 -20 40 40"
          className="pointer-events-none absolute z-10 size-16"
          style={{ left: aim.x - 32, top: aim.y - 32 }}
          aria-hidden="true"
        >
          <path
            d="M-18 0 H-4 M18 0 H4 M0 -18 V-4 M0 18 V4"
            stroke="#111"
            strokeWidth="3"
          />
          <circle r="1.4" fill="#ff5436" />
        </svg>
      )}
      <div className="relative size-[min(72vw,58svh)]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          key={art.id}
          src={`/art/${art.id}.svg`}
          alt={art.name}
          draggable={false}
          className="size-full motion-safe:animate-[pop_0.2s_ease-out]"
        />
        {last && <Marks guess={last} />}
      </div>
      <p className="min-h-14 px-5 text-center text-xl font-bold" role="status">
        {last
          ? last.off < 1
            ? "Dead on."
            : `${last.off.toFixed(1)} px off.`
          : `Where does the ${art.name.toLowerCase()} click?${finger && !turn ? " Drag to aim, let go to guess." : ""}`}
      </p>
    </div>
  );
}

/** Your guess in black, the answer in red, and the distance between. */
function Marks({ guess: { art, x, y } }: { guess: Guess }) {
  const [tx, ty] = truth(art);
  return (
    <svg
      viewBox="0 0 100 100"
      className="absolute inset-0 size-full overflow-visible"
      aria-hidden="true"
    >
      <line
        x1={x * 100}
        y1={y * 100}
        x2={tx * 100}
        y2={ty * 100}
        stroke="#111"
        strokeWidth="1"
      />
      <circle cx={x * 100} cy={y * 100} r="2.4" fill="#111" stroke="#fff" />
      <circle
        cx={tx * 100}
        cy={ty * 100}
        r="2.8"
        fill="#ff5436"
        stroke="#fff"
      />
    </svg>
  );
}

function Answers({ guesses }: { guesses: Guess[] }) {
  return (
    <figure className="relative z-10 w-full max-w-[40rem] shrink-0 p-5 md:p-10 md:pt-0">
      <div className="grid grid-cols-5 gap-x-5 gap-y-4 p-2">
        {guesses.map((guess) => (
          <span key={guess.art.id} className="flex flex-col gap-2">
            <span className="relative aspect-square">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={`/art/${guess.art.id}.svg`}
                alt={guess.art.name}
                className="size-full"
              />
              <Marks guess={guess} />
            </span>
            <span className="text-center text-sm font-bold tabular-nums">
              {guess.off.toFixed(1)}
            </span>
          </span>
        ))}
      </div>
      <figcaption className="pt-5 leading-relaxed">
        Red is where it really clicks, black is you. With an image cursor in CSS
        this is what the two numbers after the address are for.
      </figcaption>
    </figure>
  );
}
