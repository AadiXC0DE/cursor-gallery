"use client";

import { useEffect, useRef, useState } from "react";
import { burst, onReshape, play, shake, squash } from "./feel";
import { GameFrame, type Round } from "./frame";

const CUPS = 3;
/** How long a cup stays worth drinking. */
const COLD = 7000;
const SIZE = 104;
const DOG = 88;

export function Spill() {
  return (
    <GameFrame id="spill">{(round) => <Office round={round} />}</GameFrame>
  );
}

function Office({ round: { field, setStatus, finish } }: { round: Round }) {
  const [cup, setCup] = useState(0);
  const [marks, setMarks] = useState<{ from: number[]; to: number[] }>();
  const results = useRef<number[]>([]);
  const end = useRef(finish);
  const floor = useRef<HTMLDivElement>(null);
  const mug = useRef<HTMLDivElement>(null);
  const liquid = useRef<SVGGElement>(null);
  const pack = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
  const [verdict, setVerdict] = useState("");
  /** Dogs to walk around. None for the first cup. */
  const dogs = cup;

  useEffect(() => {
    end.current = finish;
  }, [finish]);

  // The machine and the desk swap sides, and move up and down.
  useEffect(() => {
    const box = field.current!;
    const furnish = () => {
      const { clientWidth: w, clientHeight: h } = box;
      const inset = Math.max(74, w * 0.09);
      const left = [inset, h * [0.7, 0.3, 0.76][cup]];
      const right = [w - inset, h * [0.34, 0.74, 0.3][cup]];
      setVerdict("");
      setMarks(cup % 2 ? { from: right, to: left } : { from: left, to: right });
    };
    const timer = setTimeout(furnish);
    // Another shape of room, so this cup starts over.
    const stop = onReshape(box, furnish);
    return () => {
      clearTimeout(timer);
      stop();
    };
  }, [cup, field]);

  useEffect(() => {
    if (!marks) return;
    const box = field.current!;
    const { clientWidth: w, clientHeight: h } = box;
    const [fx, fy] = marks.from;
    const [tx, ty] = marks.to;
    const pointer = { x: -999, y: -999 };
    const me = { x: fx, y: fy, vx: 0, vy: 0 };
    const slosh = { x: 0, y: 0, vx: 0, vy: 0 };
    const runners = [...pack.current!.children] as HTMLElement[];
    let full = 100;
    let picked = 0;
    let bumped = 0;
    let dripped = 0;
    let done = 0;
    let frame = 0;
    /** The world stops for a moment when something hits. */
    let frozen = 0;
    let last = performance.now();

    const drip = (now: number, size: number) => {
      if (now - dripped < 45) return;
      dripped = now;
      const blot = document.createElement("span");
      const side = size * (0.7 + Math.random() * 0.8);
      const angle = Math.random() * 6.28;
      blot.className = "absolute rounded-full bg-[#6b3216]";
      blot.style.cssText = `width:${side}px;height:${side}px;left:${me.x + Math.cos(angle) * SIZE * 0.42}px;top:${me.y + Math.sin(angle) * SIZE * 0.42}px`;
      floor.current?.append(blot);
    };

    const step = (now: number) => {
      if (!mug.current) return;
      frame = requestAnimationFrame(step);
      const dt = Math.min((now - last) / 1000, 1 / 30);
      last = now;
      if (done || now < frozen) return;
      if (!picked && Math.hypot(pointer.x - fx, pointer.y - fy) < SIZE * 0.6) {
        picked = now;
        play("tick");
        squash(mug.current?.firstElementChild, 0.12);
      }

      if (picked) {
        // The cup has some weight, so it comes along on a soft spring.
        const ax = (pointer.x - me.x) * 170 - me.vx * 24;
        const ay = (pointer.y - me.y) * 170 - me.vy * 24;
        me.vx += ax * dt;
        me.vy += ay * dt;
        me.x += me.vx * dt;
        me.y += me.vy * dt;
        // Coffee stays where it was while the cup leaves.
        slosh.vx += (-ax * 0.9 - slosh.x * 95 - slosh.vx * 5) * dt;
        slosh.vy += (-ay * 0.9 - slosh.y * 95 - slosh.vy * 5) * dt;
        slosh.x += slosh.vx * dt;
        slosh.y += slosh.vy * dt;
        const swing = Math.hypot(slosh.x, slosh.y);
        // A full cup spills sooner than a half empty one.
        const brim = 15 + (100 - full) * 0.32;
        if (swing > brim) {
          full = Math.max(0, full - Math.min(swing - brim, 40) * 2.6 * dt);
          drip(now, 9);
        }
      }

      runners.forEach((dog, i) => {
        const speed = (0.62 + cup * 0.14) * (i ? -1 : 1);
        const t = (now / 1000) * speed + i * 2;
        const x = w * (0.4 + i * 0.2) + Math.sin(t * 0.6) * w * 0.05;
        const y = h * 0.52 + Math.sin(t * 1.5) * h * 0.36;
        dog.style.transform = `translate(${x - DOG / 2}px, ${y - DOG / 2}px) rotate(${Math.sin(t * 9) * 5}deg)`;
        const gap = Math.hypot(x - me.x, y - me.y);
        if (!picked || gap > (DOG + SIZE) * 0.4 || now - bumped < 900) return;
        bumped = now;
        full = Math.max(0, full - 14);
        frozen = now + 90;
        play("crash");
        shake(room.current);
        squash(dog.firstElementChild, 0.3);
        burst(box, me.x, me.y, ["paperclip", "pencil", "donut"], 5, 40);
        slosh.vx += ((me.x - x) / (gap || 1)) * 420;
        slosh.vy += ((me.y - y) / (gap || 1)) * 420;
        for (let n = 0; n < 5; n++) {
          dripped = 0;
          drip(now, 15);
        }
      });

      const swing = Math.hypot(slosh.x, slosh.y) || 1;
      const shift = Math.min(swing, 26) / swing;
      mug.current!.style.transform = `translate(${me.x - SIZE / 2}px, ${me.y - SIZE / 2}px)`;
      liquid.current!.setAttribute(
        "transform",
        `translate(${50 + slosh.x * shift * 0.5} ${50 + slosh.y * shift * 0.5}) scale(${0.42 + full * 0.0058})`
      );

      const age = picked ? now - picked : 0;
      const left = Math.max(0, Math.ceil((COLD - age) / 1000));
      setStatus(
        picked
          ? `Cup ${cup + 1} of ${CUPS}, ${Math.round(full)}% left, cold in ${left} s`
          : `Cup ${cup + 1} of ${CUPS}`
      );
      const there = Math.hypot(me.x - tx, me.y - ty) < 62;
      if (!picked || (!there && age < COLD && full > 0)) return;
      results.current[cup] = there ? full : 0;
      if (there) {
        play("pop");
        squash(mug.current?.firstElementChild, 0.25);
        burst(
          box,
          tx,
          ty,
          full > 70 ? ["donut", "coffee"] : ["paperclip"],
          6,
          40
        );
      } else play("miss");
      setVerdict(
        !there
          ? full > 0
            ? "Cold"
            : "Empty"
          : full > 90
            ? "Perfect"
            : `${Math.round(full)}% there`
      );
      done = window.setTimeout(() => {
        if (cup + 1 < CUPS) {
          setVerdict("");
          setMarks(undefined);
          setCup(cup + 1);
        } else
          end.current(
            results.current.reduce((sum, item) => sum + item, 0) / CUPS,
            {
              note: `Cup by cup: ${results.current.map((item) => `${Math.round(item)}%`).join(", ")}.`,
            }
          );
      }, 900);
    };
    frame = requestAnimationFrame(step);

    const move = (event: globalThis.PointerEvent) => {
      const rect = box.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
    };
    box.addEventListener("pointermove", move);
    box.addEventListener("pointerdown", move);
    return () => {
      cancelAnimationFrame(frame);
      clearTimeout(done);
      box.removeEventListener("pointermove", move);
      box.removeEventListener("pointerdown", move);
    };
  }, [marks, cup, field, setStatus]);

  return (
    <div ref={room} className="absolute inset-0">
      <Furniture />
      {verdict && (
        <p className="display pointer-events-none absolute inset-x-0 top-[40%] z-20 text-center text-6xl motion-safe:animate-[pop_0.15s_ease-out] md:text-[8rem]">
          {verdict}
        </p>
      )}
      {marks && (
        <>
          <Spot at={marks.from} art="extras~machine" label="Pick up here" />
          <Spot at={marks.to} art="typewriter" label="Put it here" />
        </>
      )}
      <div ref={floor} />
      <div ref={pack} key={cup}>
        {Array.from({ length: dogs }, (_, i) => (
          <div
            key={i}
            className="pointer-events-none absolute left-0 top-0 will-change-transform"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/art/dog.svg"
              alt=""
              width={DOG}
              height={DOG}
              draggable={false}
            />
          </div>
        ))}
      </div>
      {marks && (
        <div
          ref={mug}
          className="pointer-events-none absolute left-0 top-0 will-change-transform"
          style={{
            transform: `translate(${marks.from[0] - SIZE / 2}px, ${marks.from[1] - SIZE / 2}px)`,
          }}
        >
          {/* From above, because that is where the trouble shows. */}
          <svg
            width={SIZE}
            height={SIZE}
            viewBox="0 0 100 100"
            aria-hidden="true"
          >
            <path
              d="M76 34 C98 26 104 58 78 62"
              fill="none"
              stroke="#111"
              strokeWidth="13"
              strokeLinecap="round"
            />
            <path
              d="M76 34 C98 26 104 58 78 62"
              fill="none"
              stroke="#fff"
              strokeWidth="7"
              strokeLinecap="round"
            />
            <circle
              cx="50"
              cy="50"
              r="37"
              fill="#fff"
              stroke="#111"
              strokeWidth="4"
            />
            <circle cx="50" cy="50" r="30" fill="#d8cbb8" />
            <g ref={liquid} transform="translate(50 50)">
              <circle r="29" fill="#6b3216" />
              <path
                d="M-17 -11 A20 20 0 0 1 -3 -20"
                fill="none"
                stroke="#b87444"
                strokeWidth="4"
                strokeLinecap="round"
              />
            </g>
          </svg>
        </div>
      )}
    </div>
  );
}

/** An office from above. None of it is in the way, it only looks like it. */
function Furniture() {
  return (
    <>
      <span className="absolute left-[22%] top-[16%] h-[68%] w-[56%] border-[10px] border-double border-[#ff5436]/45 bg-[#ff5436]/20" />
      {[
        ["cactus", 91, 92, 16],
        ["pixel-plant", 19, 93, -8],
        ["lava-lamp", 37, 95, 0],
        ["zen", 63, 9, 0],
        ["paper-plane", 48, 52, 24],
        ["stapler", 30, 27, -30],
        ["pencil", 69, 74, 40],
        ["paperclip", 57, 30, 70],
        ["rubber-stamp", 40, 73, 12],
      ].map(([art, x, y, turn]) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={art}
          src={`/art/${art}.svg`}
          alt=""
          draggable={false}
          className="pointer-events-none absolute w-16 opacity-90 max-sm:w-10 md:w-20"
          style={{
            left: `${x}%`,
            top: `${y}%`,
            transform: `translate(-50%, -50%) rotate(${turn}deg)`,
          }}
        />
      ))}
    </>
  );
}

function Spot({
  at: [x, y],
  art,
  label,
}: {
  at: number[];
  art: string;
  label: string;
}) {
  return (
    <div
      className="pointer-events-none absolute flex w-40 -translate-x-1/2 flex-col items-center"
      style={{ left: x, top: y - 150 }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/art/${art}.svg`}
        alt=""
        className="size-24"
        draggable={false}
      />
      <span className="mt-1 size-28 border-4 border-dashed border-black/50" />
      <span className="pt-2 text-sm font-bold">{label}</span>
    </div>
  );
}
