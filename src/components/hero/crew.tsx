"use client";

import { useRef } from "react";
import { HEADLINE, HeroCopy } from "./copy";
import { useLoop } from "./use-loop";

interface Letter {
  element: HTMLElement;
  /** Home, in the hero's own coordinates. */
  hx: number;
  hy: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  turn: number;
  taken: boolean;
}

interface Hand {
  element: HTMLElement;
  open: HTMLElement;
  shut: HTMLElement;
  x: number;
  y: number;
  letter: Letter | null;
  state: "going" | "carrying" | "returning" | "resting";
  until: number;
  tx: number;
  ty: number;
}

/**
 * Pointers from different packs keep pinching letters off the headline, have a
 * look, and put them back. You can too.
 */
export function Crew({
  packs: ids,
  ...facts
}: {
  /** Packs that send a hand. */
  packs: string[];
  cursors: number;
  effects: number;
  count: number;
}) {
  const root = useRef<HTMLElement>(null);
  const crew = useRef<HTMLDivElement>(null);

  useLoop(root, (box, still) => {
    const letters: Letter[] = [
      ...box.querySelectorAll<HTMLElement>("[data-letter]"),
    ].map((element) => ({
      element,
      hx: 0,
      hy: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      turn: 0,
      taken: false,
    }));
    const measure = () => {
      const origin = box.getBoundingClientRect();
      for (const letter of letters) {
        const rect = letter.element.getBoundingClientRect();
        letter.hx = rect.left - origin.left + rect.width / 2 - letter.x;
        letter.hy = rect.top - origin.top + rect.height / 2 - letter.y;
      }
    };
    const hands: Hand[] = ([...crew.current!.children] as HTMLElement[]).map(
      (element, i) => ({
        element,
        open: element.children[0] as HTMLElement,
        shut: element.children[1] as HTMLElement,
        x: i % 2 ? box.clientWidth + 80 : -80,
        y: box.clientHeight * (0.2 + i * 0.2),
        letter: null,
        state: "resting",
        until: 700 + i * 650,
        tx: 0,
        ty: 0,
      })
    );
    setTimeout(measure, 900);
    const resize = new ResizeObserver(measure);
    resize.observe(box);

    const mouse = { x: -999, y: -999 };
    let mine: Letter | null = null;
    const at = (event: PointerEvent) => {
      const rect = box.getBoundingClientRect();
      mouse.x = event.clientX - rect.left;
      mouse.y = event.clientY - rect.top;
    };
    const down = (event: PointerEvent) => {
      at(event);
      const near = letters
        .filter(({ taken }) => !taken)
        .map((letter) => ({
          letter,
          far: Math.hypot(
            letter.hx + letter.x - mouse.x,
            letter.hy + letter.y - mouse.y
          ),
        }))
        .sort((a, b) => a.far - b.far)[0];
      if (!near || near.far > 70) return;
      event.preventDefault();
      mine = near.letter;
      mine.taken = true;
    };
    const up = () => {
      if (mine) mine.taken = false;
      mine = null;
    };
    box.addEventListener("pointermove", at, { passive: true });
    box.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);

    let began = 0;
    return {
      step: (time, dt) => {
        if (still) return;
        began ||= time;
        const now = time - began;
        for (const hand of hands) {
          if (hand.state === "resting" && now > hand.until) {
            const free = letters.filter(({ taken }) => !taken);
            const letter = free[Math.floor(Math.random() * free.length)];
            if (!letter?.hx) continue;
            letter.taken = true;
            hand.letter = letter;
            hand.state = "going";
          }
          const { letter } = hand;
          if (letter && hand.state === "going") {
            hand.tx = letter.hx + letter.x;
            hand.ty = letter.hy + letter.y;
            if (Math.hypot(hand.tx - hand.x, hand.ty - hand.y) < 8) {
              hand.state = "carrying";
              hand.until = now + 1500 + Math.random() * 1200;
              const angle = Math.random() * Math.PI * 2;
              hand.tx = letter.hx + Math.cos(angle) * 170;
              hand.ty = letter.hy + Math.sin(angle) * 110;
            }
          } else if (hand.state === "carrying" && now > hand.until) {
            hand.state = "returning";
            hand.tx = letter!.hx;
            hand.ty = letter!.hy;
          } else if (
            hand.state === "returning" &&
            Math.hypot(hand.tx - hand.x, hand.ty - hand.y) < 5
          ) {
            letter!.taken = false;
            hand.letter = null;
            hand.state = "resting";
            hand.until = now + 500 + Math.random() * 1500;
            // Wander off a little way, like it was nothing to do with them.
            const angle = Math.random() * Math.PI * 2;
            hand.tx = hand.x + Math.cos(angle) * 220;
            hand.ty = hand.y + Math.sin(angle) * 150;
          }
          const ease = 1 - Math.exp(-dt * (hand.state === "going" ? 5 : 4));
          if (hand.tx || hand.ty) {
            hand.x += (hand.tx - hand.x) * ease;
            hand.y += (hand.ty - hand.y) * ease;
          }
          const shut = hand.state === "carrying" || hand.state === "returning";
          hand.open.style.opacity = shut ? "0" : "1";
          hand.shut.style.opacity = shut ? "1" : "0";
          hand.element.style.transform = `translate(${hand.x}px, ${hand.y}px)`;
          if (letter && shut) {
            letter.x = hand.x - letter.hx;
            letter.y = hand.y - letter.hy;
            letter.vx = letter.vy = 0;
            letter.turn +=
              ((hand.tx - hand.x) * 0.16 - letter.turn) * Math.min(1, dt * 8);
          }
        }
        for (const letter of letters) {
          if (letter === mine) {
            letter.x += (mouse.x - letter.hx - letter.x) * 0.3;
            letter.y += (mouse.y - letter.hy - letter.y) * 0.3;
          } else if (!letter.taken) {
            const dx = letter.hx + letter.x - mouse.x;
            const dy = letter.hy + letter.y - mouse.y;
            const far = Math.hypot(dx, dy) || 1;
            const push = Math.max(0, 1 - far / 130) * 2600;
            letter.vx +=
              ((dx / far) * push - letter.x * 190 - letter.vx * 13) * dt;
            letter.vy +=
              ((dy / far) * push - letter.y * 190 - letter.vy * 13) * dt;
            letter.x += letter.vx * dt;
            letter.y += letter.vy * dt;
            letter.turn += (letter.vx * 0.03 - letter.turn) * 0.2;
          }
          letter.element.style.transform = `translate(${letter.x}px, ${letter.y}px) rotate(${letter.turn}deg)`;
        }
      },
      stop: () => {
        resize.disconnect();
        box.removeEventListener("pointermove", at);
        box.removeEventListener("pointerdown", down);
        window.removeEventListener("pointerup", up);
      },
    };
  });

  return (
    <section
      ref={root}
      className="relative flex min-h-[max(100svh,46rem)] items-center justify-center overflow-hidden px-4 pb-14 pt-28"
    >
      <HeroCopy
        cursors={facts.cursors}
        effects={facts.effects}
        packs={facts.count}
        headline={
          <>
            <span className="sr-only">{HEADLINE.join(" ")}</span>
            {HEADLINE.map((line) => (
              <span
                key={line}
                aria-hidden="true"
                className="block whitespace-nowrap"
              >
                {[...line].map((letter, i) =>
                  letter === " " ? (
                    " "
                  ) : (
                    <span
                      key={i}
                      data-letter
                      className="inline-block will-change-transform"
                    >
                      {letter}
                    </span>
                  )
                )}
              </span>
            ))}
          </>
        }
      />
      <div
        ref={crew}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20"
      >
        {ids.map((id) => (
          <span
            key={id}
            className="absolute left-0 top-0 block will-change-transform"
          >
            {["grab", "grabbing"].map((role) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={role}
                src={`/art/${id}~${role}.svg`}
                alt=""
                className="absolute -left-7 -top-7 size-14 md:-left-10 md:-top-10 md:size-20 max-w-none"
              />
            ))}
          </span>
        ))}
      </div>
    </section>
  );
}
