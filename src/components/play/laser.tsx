"use client";

import { useEffect, useRef, useState } from "react";
import { burst, play, shake } from "./feel";
import { GameFrame, type Round } from "./frame";

const CAT = 118;
const PAW = 60;
const MINUTE = 60_000;
const LIVES = 3;

/** Things on the floor, for now: middle in percent, and size against the cat. */
const THINGS: [art: string, x: number, y: number, size: number][] = [
  ["extras~vase", 24, 36, 1],
  ["cactus", 7, 62, 1],
  ["lava-lamp", 92, 40, 1.1],
  ["extras~yarn", 34, 84, 0.66],
  ["snow-globe", 80, 88, 0.8],
  ["rubber-duck", 58, 91, 0.6],
  ["extras~vase", 93, 74, 1],
  ["kettle", 11, 90, 0.85],
  ["alarm-clock", 72, 37, 0.66],
];

export function Laser() {
  return <GameFrame id="laser">{(round) => <Room round={round} />}</GameFrame>;
}

function Room({ round: { field, setStatus, finish } }: { round: Round }) {
  const [catches, setCatches] = useState(0);
  const [awake, setAwake] = useState(false);
  const things = useRef<HTMLDivElement>(null);
  const room = useRef<HTMLDivElement>(null);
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
    const props = [...things.current!.children].map((element, i) => {
      const [art, x, y] = THINGS[i];
      return {
        element: element as HTMLImageElement,
        art,
        x: (x / 100) * box.clientWidth,
        y: (y / 100) * box.clientHeight,
        half: (element as HTMLElement).offsetWidth / 2,
        vx: 0,
        vy: 0,
        turn: 0,
        spin: 0,
        fallen: false,
      };
    });
    let broken = 0;
    let frozen = 0;

    /** Whatever the cat runs into goes where the cat was going. */
    const tidy = (dt: number) => {
      for (const thing of props) {
        const dx = thing.x - me.x;
        const dy = thing.y - me.y;
        const gap = Math.hypot(dx, dy) || 1;
        const speed = Math.hypot(me.vx, me.vy);
        if (gap < CAT * 0.34 + thing.half * 0.6 && speed > 60) {
          const push = Math.max(speed * 1.5, 260);
          thing.vx = me.vx * 0.7 + (dx / gap) * push * 0.6;
          thing.vy = me.vy * 0.7 + (dy / gap) * push * 0.6;
          if (!thing.fallen) {
            thing.fallen = true;
            broken++;
            thing.spin = (dx > 0 ? 1 : -1) * (320 + Math.random() * 260);
            frozen = performance.now() + 45;
            play("crash");
            if (thing.art === "extras~vase") {
              thing.element.src = "/art/extras~vase-broken.svg";
              burst(box, thing.x, thing.y, ["extras~drop"], 5, 22);
            }
          }
        }
        if (!thing.fallen) continue;
        const drag = Math.exp(-3.4 * dt);
        thing.vx *= drag;
        thing.vy *= drag;
        thing.x += thing.vx * dt;
        thing.y += thing.vy * dt;
        // The walls hold.
        const { clientWidth: w, clientHeight: h } = box;
        if (thing.x < thing.half || thing.x > w - thing.half) thing.vx *= -0.6;
        if (thing.y < h * 0.24 || thing.y > h - thing.half) thing.vy *= -0.6;
        thing.x = Math.max(thing.half, Math.min(w - thing.half, thing.x));
        thing.y = Math.max(h * 0.24, Math.min(h - thing.half, thing.y));
        const flat = thing.art === "extras~vase";
        if (flat) thing.spin = 0;
        // It ends up on its side, not back on its feet.
        const rest = thing.spin > 0 ? 100 : -100;
        thing.turn += flat ? 0 : (rest - thing.turn) * Math.min(1, dt * 9);
        thing.element.style.transform = `translate(${thing.x - thing.half}px, ${thing.y - thing.half}px) rotate(${thing.turn}deg)`;
      }
    };
    for (const { element, x, y, half } of props)
      element.style.transform = `translate(${x - half}px, ${y - half}px)`;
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
      if (!cat.current) return;
      frame = requestAnimationFrame(step);
      const dt = Math.min((now - last) / 1000, 1 / 30);
      if (now < frozen) return;
      last = now;
      const { clientWidth: w, clientHeight: h } = box;
      const reach = Math.min(Math.max(Math.min(w, h) * 0.62, 260), 470);

      if (pointer.known && !over) {
        if (!started) setAwake(true);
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
        tidy(dt);

        const bored = gap > reach || pace < 70;
        if (!resting)
          interest = Math.min(100, interest + (bored ? -30 : 24) * dt);
        if (!resting && gap < CAT * 0.42) {
          caught++;
          smug = now + 1300;
          pounce = 0;
          interest = Math.max(interest, 60);
          frozen = now + 130;
          play("miss");
          shake(room.current, 9);
          burst(
            box,
            pointer.x,
            pointer.y,
            ["extras~laser-dot", "extras~paw"],
            6,
            34
          );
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
            () =>
              end.current(Math.min(age, MINUTE), {
                note: `${caught >= LIVES ? "Caught three times. " : interest <= 0 ? "It got bored and left. " : ""}${broken ? `It knocked over ${broken} of your ${THINGS.length} things.` : "It did not touch the furniture, which is worrying."}`,
              }),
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
    <div ref={room} className="nothing-to-point-with absolute inset-0">
      <Furniture />
      <div ref={things}>
        {THINGS.map(([art, , , size], i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={`/art/${art}.svg`}
            alt=""
            draggable={false}
            className="pointer-events-none absolute left-0 top-0 max-w-none will-change-transform"
            style={{ width: `clamp(46px, 9vw, ${Math.round(CAT * size)}px)` }}
          />
        ))}
      </div>
      {!awake && (
        <p className="display absolute inset-x-5 top-[70%] z-20 text-center text-4xl md:text-7xl">
          Move, and it wakes up
        </p>
      )}
      <div className="absolute right-5 top-14 z-20 flex w-48 flex-col items-end gap-1 bg-[#4b2173] px-3 py-2 font-bold md:right-8 md:top-16 md:w-72 md:text-lg">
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

/** A wall to stop at, a rug to slide on, and a sofa it is not allowed on. */
function Furniture() {
  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div className="absolute inset-x-0 top-0 h-[24%] border-b-[10px] border-[#24103c] bg-[#6a35a0]" />
      <svg
        viewBox="0 0 100 100"
        preserveAspectRatio="none"
        className="absolute inset-x-0 bottom-0 h-[76%] w-full"
      >
        <path
          d="M0 14 H100 M0 34 H100 M0 57 H100 M0 82 H100 M22 0 V14 M61 0 V14 M8 14 V34 M47 14 V34 M84 14 V34 M30 34 V57 M70 34 V57 M14 57 V82 M55 57 V82 M91 57 V82 M36 82 V100 M77 82 V100"
          stroke="#3c185f"
          strokeWidth="4"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <svg
        viewBox="0 0 400 200"
        preserveAspectRatio="none"
        className="absolute left-[16%] top-[46%] h-[42%] w-[68%]"
      >
        <path d="M44 6 H356 L396 194 H4 Z" fill="#ff5436" />
        <path d="M62 28 H338 L366 172 H34 Z" fill="#ffb81f" />
        <path d="M80 50 H320 L340 150 H60 Z" fill="#ff5436" />
        <path d="M200 66 L262 100 L200 134 L138 100 Z" fill="#efe8da" />
      </svg>
      <div className="absolute left-[8%] top-[4%] hidden h-[13%] w-[9%] border-[7px] border-[#24103c] bg-[#0f1a4a] md:block">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/art/moon.svg" alt="" className="mx-auto h-full" />
      </div>
      {[
        ["koi", "left-[66%] bg-[#9bd6ff]"],
        ["pigeon", "left-[55%] bg-[#f6e45a]"],
      ].map(([art, look]) => (
        <div
          key={art}
          className={`absolute top-[5%] hidden h-[12%] w-[7%] border-[7px] border-[#24103c] md:block ${look}`}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={`/art/${art}.svg`} alt="" className="mx-auto h-full" />
        </div>
      ))}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src="/art/extras~sofa.svg"
        alt=""
        className="absolute left-[34%] top-[12%] w-[clamp(110px,17vw,250px)] max-md:left-[30%] max-md:top-[13%]"
      />
    </div>
  );
}
