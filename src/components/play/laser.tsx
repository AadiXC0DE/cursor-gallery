"use client";

import { useEffect, useRef, useState } from "react";
import { GameFrame, type Round } from "./frame";

const CAT = 118;
const PAW = 60;
const MINUTE = 60_000;
const LIVES = 3;

export function Laser() {
  return <GameFrame id="laser">{(round) => <Room round={round} />}</GameFrame>;
}

function Room({ round: { field, setStatus, finish } }: { round: Round }) {
  const [catches, setCatches] = useState(0);
  const end = useRef(finish);
  const cat = useRef<HTMLDivElement>(null);
  const dot = useRef<HTMLSpanElement>(null);
  const meter = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    end.current = finish;
  }, [finish]);

  useEffect(() => {
    const box = field.current!;
    const pointer = { x: 0, y: 0, known: false };
    const before = { x: 0, y: 0 };
    const me = {
      x: box.clientWidth / 2,
      y: box.clientHeight * 0.55,
      vx: 0,
      vy: 0,
    };
    const paws = [...cat.current!.children].slice(1) as HTMLElement[];
    let started = 0;
    let interest = 100;
    let caught = 0;
    /** While it is pleased with itself it leaves the dot alone. */
    let smug = 0;
    let pounce = 0;
    let pace = 0;
    let over = 0;
    let frame = 0;
    let last = performance.now();

    const step = (now: number) => {
      frame = requestAnimationFrame(step);
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      const { clientWidth: w, clientHeight: h } = box;
      const reach = Math.min(Math.max(Math.min(w, h) * 0.62, 260), 470);

      if (pointer.known && !over) {
        started ||= now;
        const age = now - started;
        const dx = pointer.x - me.x;
        const dy = pointer.y - me.y;
        const gap = Math.hypot(dx, dy) || 1;
        // How fast the dot moves, smoothed so a short stop is forgiven.
        const speed =
          Math.hypot(pointer.x - before.x, pointer.y - before.y) / (dt || 1);
        pace += (speed - pace) * Math.min(1, dt * 4);
        before.x = pointer.x;
        before.y = pointer.y;

        const resting = now < smug;
        if (!pounce) pounce = now + 1600;
        const wait = pounce - now;
        // It crouches for a moment, then goes for it.
        const crouch = wait < 420 && wait > 0;
        if (wait < -380) pounce = now + 1100 + Math.random() * 1500;
        const top =
          (190 + (age / MINUTE) * 260) *
          (resting ? 0 : crouch ? 0.15 : wait < 0 ? 2.1 : 1);
        const pull = Math.min(1, dt * (wait < 0 ? 9 : 4.5));
        me.vx += ((dx / gap) * top - me.vx) * pull;
        me.vy += ((dy / gap) * top - me.vy) * pull;
        me.x += me.vx * dt;
        me.y += me.vy * dt;

        const bored = gap > reach || pace < 70;
        if (!resting)
          interest = Math.min(100, interest + (bored ? -30 : 24) * dt);
        if (!resting && gap < CAT * 0.42) {
          caught++;
          smug = now + 1300;
          pounce = 0;
          interest = Math.max(interest, 60);
          setCatches(caught);
        }

        const swing =
          Math.sin(now / 75) * Math.min(1, Math.hypot(me.vx, me.vy) / 160);
        const squash = crouch
          ? "scale(1.12, 0.84)"
          : resting
            ? "scale(1.1)"
            : "";
        cat.current!.style.transform = `translate(${me.x - CAT / 2}px, ${me.y - CAT / 2}px) rotate(${(me.vx / 32).toFixed(1)}deg) ${squash}`;
        paws.forEach((paw, i) => {
          const side = i ? 1 : -1;
          const angle = (Math.atan2(dy, dx) * 180) / Math.PI + 90;
          const out = CAT * 0.42 + swing * side * 15 + (wait < 0 ? 16 : 0);
          paw.style.transform = `rotate(${angle - me.vx / 32 + side * 24}deg) translateY(${-out}px)`;
        });
        meter.current!.style.transform = `scaleX(${interest / 100})`;
        setStatus(
          `${Math.floor(age / 1000)} s${interest < 45 ? (gap > reach ? ", too far away" : ", keep it moving") : ""}`
        );
        if (caught >= LIVES || interest <= 0 || age >= MINUTE)
          over = window.setTimeout(
            () => end.current(Math.min(age, MINUTE)),
            650
          );
      }
      dot.current!.style.transform = `translate(${pointer.x - 11}px, ${pointer.y - 11}px)`;
      dot.current!.hidden = !pointer.known;
    };
    frame = requestAnimationFrame(step);

    const move = (event: globalThis.PointerEvent) => {
      const rect = box.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      if (!pointer.known) {
        before.x = pointer.x;
        before.y = pointer.y;
      }
      pointer.known = true;
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerdown", move);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(over);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerdown", move);
    };
  }, [field, setStatus]);

  return (
    <div className="nothing-to-point-with absolute inset-0">
      <Furniture />
      <div className="absolute right-5 top-5 flex w-44 flex-col items-end gap-2 text-lg font-bold md:right-8 md:top-7 md:w-64">
        <span className="flex w-full items-center gap-3">
          Interest
          <span className="h-4 flex-1 bg-white/25">
            <span
              ref={meter}
              className="block h-full origin-left bg-[#f6e45a]"
            />
          </span>
        </span>
        <span className="tabular-nums">
          Caught {catches} of {LIVES}
        </span>
      </div>
      <div
        ref={cat}
        className="pointer-events-none absolute left-0 top-0 will-change-transform"
        style={{
          width: CAT,
          height: CAT,
          transform: "translate(calc(50vw - 50%), 45svh)",
        }}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/art/cat.svg"
          alt=""
          draggable={false}
          className="relative z-10 size-full"
        />
        {[0, 1].map((paw) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={paw}
            src="/art/extras~paw.svg"
            alt=""
            width={PAW}
            height={PAW}
            draggable={false}
            className="absolute"
            style={{ left: (CAT - PAW) / 2, top: (CAT - PAW) / 2 }}
          />
        ))}
      </div>
      <span
        ref={dot}
        hidden
        className="pointer-events-none absolute left-0 top-0 z-20 size-[22px] rounded-full border-[6px] border-[#ff2a1f] bg-[#ffd9d2]"
      />
    </div>
  );
}

/** A rug and some things it will probably knock over later. */
function Furniture() {
  return (
    <>
      <svg
        viewBox="0 0 400 200"
        preserveAspectRatio="none"
        className="absolute left-[14%] top-[26%] h-[58%] w-[72%]"
        aria-hidden="true"
      >
        <ellipse cx="200" cy="100" rx="196" ry="96" fill="#5f3190" />
        <ellipse
          cx="200"
          cy="100"
          rx="150"
          ry="71"
          fill="none"
          stroke="#7d4bb4"
          strokeWidth="7"
        />
        <ellipse cx="200" cy="100" rx="86" ry="39" fill="#7d4bb4" />
      </svg>
      {[
        ["cactus", "left-[3%] bottom-[5%]"],
        ["lava-lamp", "right-[3%] bottom-[6%]"],
        ["yoyo", "left-[5%] top-[20%]"],
      ].map(([art, spot]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={art}
          src={`/art/${art}.svg`}
          alt=""
          draggable={false}
          className={`absolute w-20 md:w-36 ${spot}`}
        />
      ))}
    </>
  );
}
