"use client";

import { useEffect, useRef, useState } from "react";
import { burst, onReshape, play } from "./feel";
import { GameFrame, useCoarse, type Round } from "./frame";

const FLOCKS = [5, 9, 14];
const SIZE = 46;
/** How close the dog gets before a duckling runs. */
const FEAR = 150;
/** Shares of the field's short side. Every pond is a tighter fit. */
const PONDS = [0.21, 0.185, 0.165];
/** When the light starts to go, and when it is gone. */
const DUSK = 130_000;
const NIGHT = 180_000;
const DOG = 84;

/** Grass here and there, as shares of the field. */
const TUFTS = [
  [6, 82],
  [14, 30],
  [23, 64],
  [31, 14],
  [38, 88],
  [46, 38],
  [55, 74],
  [63, 20],
  [70, 90],
  [77, 44],
  [86, 12],
  [93, 70],
  [4, 52],
  [96, 34],
];

interface Duck {
  x: number;
  y: number;
  vx: number;
  vy: number;
  home: boolean;
  facing: number;
  phase: number;
}

export function Herd() {
  return (
    <GameFrame id="herd" pointer="dog" countdown>
      {(round) => <Meadow round={round} />}
    </GameFrame>
  );
}

function Meadow({ round: { field, setStatus, finish } }: { round: Round }) {
  const [level, setLevel] = useState(0);
  const [pond, setPond] = useState<{ x: number; y: number; r: number }>();
  const flock = useRef<HTMLDivElement>(null);
  const started = useRef(0);
  const dark = useRef<HTMLDivElement>(null);
  const paw = useRef<HTMLImageElement>(null);
  const water = useRef<SVGSVGElement>(null);
  const finger = useCoarse();
  const count = FLOCKS[level];

  // The pond moves: right, left, then the middle.
  useEffect(() => {
    const box = field.current!;
    const dig = () => {
      const { clientWidth: w, clientHeight: h } = box;
      setPond({
        x: [w * 0.8, w * 0.2, w * 0.5][level],
        y: [h * 0.58, h * 0.4, h * 0.54][level],
        r: Math.max(Math.min(w, h) * PONDS[level], 74),
      });
    };
    const timer = setTimeout(dig);
    // A turned phone would leave the pond off the screen.
    const stop = onReshape(box, dig);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [level, field]);

  useEffect(() => {
    const box = field.current!;
    if (!pond) return;
    const { clientWidth: w, clientHeight: h } = box;
    const elements = [...flock.current!.children] as HTMLElement[];
    const ducks: Duck[] = elements.map(() => {
      let x = 0;
      let y = 0;
      do {
        x = SIZE + Math.random() * (w - SIZE * 2);
        y = 100 + Math.random() * (h - 100 - SIZE);
      } while (Math.hypot(x - pond.x, y - pond.y) < pond.r * 1.8);
      const phase = Math.random() * 6;
      return { x, y, vx: 0, vy: 0, home: false, facing: 1, phase };
    });
    const dog = { x: -999, y: -999 };
    let frame = 0;
    let nextLevel = 0;
    let last = performance.now();
    if (!started.current) started.current = last;

    const steer = (duck: Duck, time: number) => {
      const t = time / 1000;
      const px = pond.x - duck.x;
      const py = pond.y - duck.y;
      const toPond = Math.hypot(px, py) || 1;
      let ax = 0;
      let ay = 0;
      if (duck.home) {
        // Paddle about, and never leave.
        ax = Math.cos(t * 1.1 + duck.phase) * 40;
        ay = Math.sin(t * 0.9 + duck.phase) * 40;
        if (toPond > pond.r * 0.6) {
          ax += (px / toPond) * 180;
          ay += (py / toPond) * 180;
        }
      } else {
        const dx = duck.x - dog.x;
        const dy = duck.y - dog.y;
        const away = Math.hypot(dx, dy) || 1;
        if (away < FEAR) {
          const push = (1 - away / FEAR) * 1500;
          ax = (dx / away) * push;
          ay = (dy / away) * push;
        } else {
          ax = Math.cos(t * 0.8 + duck.phase * 3) * 26;
          ay = Math.sin(t * 0.7 + duck.phase * 2) * 26;
        }
        // Turn back before the edge of the field.
        const edge = 60;
        ax += Math.max(0, edge - duck.x) * 16;
        ax -= Math.max(0, duck.x - w + edge) * 16;
        ay += Math.max(0, edge + 40 - duck.y) * 16;
        ay -= Math.max(0, duck.y - h + edge) * 16;
        if (toPond < pond.r * 0.84) {
          duck.home = true;
          play("splash");
          burst(box, duck.x, duck.y, ["extras~drop"], 5, 18);
          water.current?.animate(
            [{ transform: "scale(1.05)" }, { transform: "scale(1)" }],
            { duration: 220, easing: "ease-out" }
          );
        }
      }
      for (const other of ducks) {
        if (other === duck || other.home !== duck.home) continue;
        const dx = duck.x - other.x;
        const dy = duck.y - other.y;
        const gap = Math.hypot(dx, dy) || 1;
        // Don't stand on each other, but do stay together.
        const force = gap < 36 ? (36 - gap) * 14 : gap < 170 ? -34 : 0;
        if (duck.home && force < 0) continue;
        ax += (dx / gap) * force;
        ay += (dy / gap) * force;
      }
      return [ax, ay];
    };

    const step = (time: number) => {
      if (!dark.current) return;
      frame = requestAnimationFrame(step);
      const dt = Math.min((time - last) / 1000, 1 / 30);
      last = time;
      ducks.forEach((duck, i) => {
        const [ax, ay] = steer(duck, time);
        const drag = Math.exp(-(duck.home ? 2.4 : 3.2) * dt);
        duck.vx = (duck.vx + ax * dt) * drag;
        duck.vy = (duck.vy + ay * dt) * drag;
        duck.x += duck.vx * dt;
        duck.y += duck.vy * dt;
        // The drawing looks right, so it only flips for left.
        if (Math.abs(duck.vx) > 8) duck.facing = Math.sign(duck.vx);
        const speed = Math.hypot(duck.vx, duck.vy);
        const waddle =
          Math.sin(time / 70 + duck.phase) * Math.min(speed / 14, 9);
        const { style } = elements[i];
        style.transform = `translate(${duck.x - SIZE / 2}px, ${duck.y - SIZE / 2}px) scaleX(${duck.facing}) rotate(${waddle}deg)`;
        style.zIndex = String(Math.round(duck.y));
      });

      if (nextLevel) return;
      const left = ducks.filter(({ home }) => !home).length;
      const age = time - started.current;
      const night = Math.ceil((NIGHT - age) / 1000);
      dark.current!.style.opacity = String(
        Math.max(0, Math.min(1, (age - DUSK) / (NIGHT - DUSK))) * 0.72
      );
      if (left && age > NIGHT) {
        nextLevel = window.setTimeout(
          () =>
            finish(0, {
              lost: true,
              note: `${left} still dry at pond ${level + 1} of ${FLOCKS.length}.`,
            }),
          700
        );
        return;
      }
      setStatus(
        `Pond ${level + 1} of ${FLOCKS.length}, ${left} to go, ${age > DUSK ? `dark in ${night} s` : `${Math.floor(age / 1000)} s`}`
      );
      if (left) return;
      if (level + 1 === FLOCKS.length) finish(time - started.current);
      // A moment to enjoy it before the next lot.
      else {
        play("pop");
        burst(box, pond.x, pond.y, ["extras~drop", "extras~duckling"], 10, 40);
        nextLevel = window.setTimeout(() => setLevel(level + 1), 900);
      }
    };
    frame = requestAnimationFrame(step);

    const move = (event: globalThis.PointerEvent) => {
      const rect = box.getBoundingClientRect();
      dog.x = event.clientX - rect.left;
      dog.y = event.clientY - rect.top;
      if (event.pointerType !== "mouse" && paw.current)
        paw.current.style.transform = `translate(${dog.x - DOG / 2}px, ${dog.y - DOG / 2}px)`;
    };
    const leave = () => {
      dog.x = dog.y = -999;
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerdown", move);
    box.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(nextLevel);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerdown", move);
      box.removeEventListener("pointerleave", leave);
    };
  }, [pond, level, field, finish, setStatus]);

  return (
    <div className="absolute inset-0">
      {TUFTS.map(([x, y]) => (
        <svg
          key={`${x}-${y}`}
          viewBox="0 0 24 16"
          className="absolute w-7"
          style={{ left: `${x}%`, top: `${y}%` }}
          aria-hidden="true"
        >
          <path
            d="M4 15 C4 9 3 6 1 4 M11 15 C11 8 11 4 12 1 M18 15 C18 9 20 6 23 5"
            fill="none"
            stroke="#155c36"
            strokeWidth="2.4"
            strokeLinecap="round"
          />
        </svg>
      ))}
      {pond && (
        <svg
          ref={water}
          className="absolute overflow-visible"
          style={{
            left: pond.x - pond.r,
            top: pond.y - pond.r,
            width: pond.r * 2,
            height: pond.r * 2,
          }}
          viewBox="0 0 200 200"
          aria-hidden="true"
        >
          <path
            d="M100 6 C150 2 196 40 194 96 C193 152 150 196 98 194 C44 193 4 154 6 98 C8 44 48 9 100 6 Z"
            fill="#9bd6ff"
            stroke="#0f4a2b"
            strokeWidth="7"
          />
          <path
            d="M44 78 h34 M118 58 h26 M66 142 h30 M126 130 h34"
            stroke="#fff"
            strokeWidth="5"
            strokeLinecap="round"
          />
        </svg>
      )}
      <div ref={flock} key={level}>
        {Array.from({ length: count }, (_, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src="/art/extras~duckling.svg"
            alt=""
            draggable={false}
            width={SIZE}
            height={SIZE}
            className="pointer-events-none absolute left-0 top-0 will-change-transform"
          />
        ))}
      </div>
      {finger && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          ref={paw}
          src="/art/dog.svg"
          alt=""
          width={DOG}
          height={DOG}
          draggable={false}
          className="pointer-events-none absolute left-0 top-0 z-[998]"
          style={{ transform: "translate(-200px, 0)" }}
        />
      )}
      <div
        ref={dark}
        className="pointer-events-none absolute inset-0 z-[997] bg-[#07122e] opacity-0"
      />
    </div>
  );
}
