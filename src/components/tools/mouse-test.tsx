"use client";

import { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";
import { BUTTONS, DrawnMouse } from "./drawn-mouse";

/** Two presses closer than this are more likely a worn switch than a finger. */
const BOUNCE = 80;
const GAPS = 32;
const RATES = [125, 250, 500, 1000, 2000, 4000, 8000];

interface Press {
  button: number;
  /** Milliseconds since the last press of the same button. */
  gap: number;
}

interface Readings {
  held: number[];
  counts: number[];
  presses: Press[];
  bounces: number;
  turn: number;
  wheel: { up: number; down: number; left: number; right: number };
  back: number;
  last: string;
  rate: number;
  peak: number;
  /** Time between recent reports, in milliseconds. */
  gaps: number[];
}

const BLANK: Readings = {
  held: [],
  counts: [0, 0, 0, 0, 0],
  presses: [],
  bounces: 0,
  turn: 0,
  wheel: { up: 0, down: 0, left: 0, right: 0 },
  back: 0,
  last: "",
  rate: 0,
  peak: 0,
  gaps: [],
};

const nearest = (rate: number) =>
  RATES.reduce((a, b) =>
    Math.abs(Math.log(b / rate)) < Math.abs(Math.log(a / rate)) ? b : a
  );

export function MouseTest() {
  const pad = useRef<HTMLDivElement>(null);
  const [now, setNow] = useState(BLANK);
  const [locked, setLocked] = useState(false);
  const [raw, setRaw] = useState<boolean>();
  const [round, setRound] = useState(0);

  useEffect(() => {
    const element = pad.current!;
    let state = { ...BLANK };
    let frame = 0;
    let focused = false;
    const downAt: number[] = [];
    let stamps: number[] = [];
    let ticked = { at: 0, sign: 0 };

    // The mouse can report thousands of times a second. The screen can't.
    const show = () => {
      frame ||= requestAnimationFrame(() => {
        frame = 0;
        setNow(state);
      });
    };
    const on = <K extends keyof HTMLElementEventMap>(
      type: K,
      run: (event: HTMLElementEventMap[K]) => void
    ) => element.addEventListener(type, run, { signal, passive: false });
    const stop = new AbortController();
    const { signal } = stop;

    on("mousedown", (event) => {
      const { button, timeStamp } = event;
      if (button) event.preventDefault();
      if (button > 4) return;
      focused = true;
      setLocked(true);
      const gap = timeStamp - (downAt[button] ?? -Infinity);
      downAt[button] = timeStamp;
      const counts = [...state.counts];
      counts[button]++;
      state = {
        ...state,
        counts,
        held: [...new Set([...state.held, button])],
        last: `${BUTTONS[button].name} pressed`,
      };
      if (Number.isFinite(gap) && gap < 2000)
        state = {
          ...state,
          presses: [...state.presses, { button, gap }].slice(-GAPS),
          bounces: state.bounces + (gap < BOUNCE ? 1 : 0),
        };
      show();
    });
    // Released anywhere counts, or a button would stay lit after a drag out.
    window.addEventListener(
      "mouseup",
      (event) => {
        if (event.button > 2 && element.contains(event.target as Node))
          event.preventDefault();
        if (!state.held.includes(event.button)) return;
        state = {
          ...state,
          held: state.held.filter((button) => button !== event.button),
        };
        show();
      },
      { signal }
    );
    window.addEventListener(
      "blur",
      () => {
        state = { ...state, held: [] };
        show();
      },
      { signal }
    );
    on("contextmenu", (event) => event.preventDefault());
    on("auxclick", (event) => event.preventDefault());

    on("wheel", (event) => {
      if (event.ctrlKey) return;
      if (focused) event.preventDefault();
      const sideways = Math.abs(event.deltaX) > Math.abs(event.deltaY);
      const delta = sideways ? event.deltaX : event.deltaY;
      if (!delta) return;
      const way = sideways
        ? delta > 0
          ? "right"
          : "left"
        : delta > 0
          ? "down"
          : "up";
      const sign = Math.sign(delta) * (sideways ? 2 : 1);
      const jumped =
        sign === -ticked.sign && event.timeStamp - ticked.at < 60 ? 1 : 0;
      ticked = { at: event.timeStamp, sign };
      state = {
        ...state,
        wheel: { ...state.wheel, [way]: state.wheel[way] + 1 },
        back: state.back + jumped,
        turn: sideways ? state.turn : state.turn - Math.sign(delta) * 9,
        last: `Scrolled ${way}`,
      };
      show();
    });

    const moved = (event: PointerEvent) => {
      if (event.pointerType === "touch") return;
      const group = event.getCoalescedEvents?.() ?? [];
      for (const { timeStamp } of group.length ? group : [event]) {
        const last = stamps.at(-1);
        if (last !== undefined && timeStamp <= last) continue;
        // A pause is the hand stopping, not the mouse reporting slowly.
        if (last !== undefined && timeStamp - last > 40) stamps = [];
        stamps.push(timeStamp);
      }
      const end = stamps.at(-1) ?? 0;
      while (stamps.length && end - stamps[0] > 500) stamps.shift();
      const span = end - (stamps[0] ?? 0);
      const gaps = stamps
        .slice(-97)
        .flatMap((t, i, all) => (i ? [t - all[i - 1]] : []));
      state = { ...state, gaps };
      if (span > 150) {
        const rate = ((stamps.length - 1) / span) * 1000;
        state = { ...state, rate, peak: Math.max(state.peak, rate) };
      }
      show();
    };
    const hasRaw = "onpointerrawupdate" in window;
    element.addEventListener(
      hasRaw ? "pointerrawupdate" : "pointermove",
      moved as EventListener,
      { signal }
    );
    const told = requestAnimationFrame(() => {
      setRaw(hasRaw);
      setNow(BLANK);
    });

    const release = () => {
      focused = false;
      setLocked(false);
    };
    on("mouseleave", release);
    window.addEventListener(
      "keydown",
      (event) => event.key === "Escape" && release(),
      { signal }
    );
    return () => {
      stop.abort();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(told);
    };
  }, [round]);

  const seen = BUTTONS.map(({ id }) => id).filter((id) => now.counts[id]);
  const rolled = Object.values(now.wheel).some(Boolean);

  return (
    <div className="flex flex-col">
      <div
        ref={pad}
        className="relative grid cursor-default select-none overflow-hidden bg-[#2a4bff] text-white lg:grid-cols-[1fr_minmax(22rem,30rem)_1fr]"
      >
        <div className="order-2 flex flex-col justify-between gap-8 p-6 md:p-10 lg:order-1">
          <p className="display text-5xl md:text-6xl">
            {now.held.length
              ? now.held.map((id) => BUTTONS[id].name).join(" + ")
              : seen.length === 5
                ? "All five work"
                : seen.length
                  ? "Next one"
                  : "Press something"}
          </p>
          <ul className="flex flex-col text-lg font-bold">
            {BUTTONS.map(({ id, name }) => (
              <li
                key={id}
                className={cn(
                  "flex justify-between border-t-2 border-white/25 py-2.5",
                  now.held.includes(id) && "bg-[#ff5436] px-3 text-black"
                )}
              >
                {name}
                <span className="tabular-nums">
                  {now.counts[id] || "not yet"}
                </span>
              </li>
            ))}
          </ul>
        </div>
        <DrawnMouse
          held={now.held}
          seen={seen}
          turn={now.turn}
          className="order-1 mx-auto h-[24rem] w-full max-w-md px-6 pb-6 lg:order-2 lg:h-[38rem]"
        />
        <div className="order-3 flex flex-col justify-between gap-8 p-6 md:p-10">
          <div className="grid grid-cols-3 text-center text-lg font-bold">
            {(
              [
                ["up", "col-start-2", "Up"],
                ["left", "col-start-1", "Left"],
                ["right", "col-start-3", "Right"],
                ["down", "col-start-2", "Down"],
              ] as const
            ).map(([way, place, name]) => (
              <span
                key={way}
                className={cn(
                  "flex aspect-square flex-col items-center justify-center",
                  place,
                  now.wheel[way]
                    ? "bg-[#8be3b4] text-black"
                    : "bg-white/15 text-white"
                )}
              >
                <span className="text-3xl font-black tabular-nums">
                  {now.wheel[way]}
                </span>
                {name}
              </span>
            ))}
          </div>
          <p className="font-semibold leading-relaxed">
            {!rolled
              ? "Roll the wheel to see which way your computer thinks it went."
              : now.back
                ? `The wheel jumped backwards ${now.back} ${now.back === 1 ? "time" : "times"} in the middle of a scroll. If you didn’t do that, there is probably dust in it.`
                : "The wheel is keeping its direction. No sudden jumps backwards."}
            <br />
            {locked
              ? "The page won’t scroll while you test. Move away or press Escape to let go."
              : "Click once first, and the page stays still while you scroll."}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-2">
        <section
          aria-labelledby="double"
          className="flex flex-col gap-6 bg-[#ffb81f] p-6 text-black md:p-10"
        >
          <h2 id="double" className="display text-4xl md:text-6xl">
            {now.bounces
              ? `${now.bounces} suspicious ${now.bounces === 1 ? "click" : "clicks"}`
              : "Double clicks"}
          </h2>
          <div
            className="flex h-44 items-end gap-1 border-b-4 border-black"
            role="img"
            aria-label={`Gaps between your last ${now.presses.length} presses. ${now.bounces} were under ${BOUNCE} milliseconds.`}
          >
            {Array.from({ length: GAPS }, (_, i) => {
              const press = now.presses[i];
              return (
                <span
                  key={i}
                  title={press && `${Math.round(press.gap)} ms`}
                  className={cn(
                    "min-w-0 flex-1",
                    !press
                      ? "bg-black/10"
                      : press.gap < BOUNCE
                        ? "bg-[#d62b0c]"
                        : "bg-black"
                  )}
                  style={{
                    height: press
                      ? `${Math.max(4, Math.min(100, Math.sqrt(press.gap / 1000) * 100))}%`
                      : `${20 + ((i * 7) % 16)}%`,
                  }}
                />
              );
            })}
          </div>
          <p className="max-w-lg font-semibold leading-relaxed">
            {now.presses.length
              ? `Last gap: ${Math.round(now.presses.at(-1)!.gap)} ms. Quickest: ${Math.round(Math.min(...now.presses.map(({ gap }) => gap)))} ms.`
              : "Click slowly on the blue pad, one press at a time, twenty times or so."}{" "}
            A red bar is a second press within {BOUNCE} ms. Click once, get two,
            and the switch in your mouse is wearing out.
          </p>
        </section>

        <section
          aria-labelledby="rate"
          className="flex flex-col gap-6 bg-[#18181b] p-6 text-white md:p-10"
        >
          <h2
            id="rate"
            className="display flex flex-wrap items-baseline justify-between gap-x-6 text-4xl md:text-6xl"
          >
            <span>
              {now.rate ? `${Math.round(now.rate)} Hz` : "Polling rate"}
            </span>
            {now.peak > 0 && (
              <span className="text-xl tracking-normal text-white/70 md:text-2xl">
                Best {Math.round(now.peak)}
              </span>
            )}
          </h2>
          <div
            aria-hidden="true"
            className="flex h-44 items-end gap-px border-b-4 border-white"
          >
            {Array.from({ length: 96 }, (_, i) => {
              const gap = now.gaps[i];
              return (
                <span
                  key={i}
                  className={cn(
                    "min-w-0 flex-1",
                    gap ? "bg-[#f6e45a]" : "bg-white/10"
                  )}
                  style={{
                    height: gap
                      ? `${Math.max(3, Math.min(100, (gap / 18) * 100))}%`
                      : `${12 + ((i * 5) % 11)}%`,
                  }}
                />
              );
            })}
          </div>
          <p className="max-w-lg font-semibold leading-relaxed">
            {now.peak
              ? `${now.peak < 100 ? "That is slower than any mouse is set to, so keep moving, and faster." : `Closest usual setting to your best: ${nearest(now.peak)} Hz.`} Each bar is the wait between two reports, so shorter is faster.`
              : "Move fast in circles on the blue pad. Each bar is the wait between two reports."}{" "}
            {raw === false &&
              "This browser has no raw pointer events, so the number can stop at your screen’s refresh rate."}
          </p>
        </section>
      </div>

      <div className="shell flex flex-wrap items-center justify-between gap-4 pt-8">
        <p aria-live="polite" className="font-semibold text-muted-foreground">
          {now.last || "Nothing pressed yet. A finger only counts as Left."}
        </p>
        <button
          type="button"
          className="btn-line"
          onClick={() => setRound(round + 1)}
        >
          Start again
        </button>
      </div>
    </div>
  );
}
