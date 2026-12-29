"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { burst, coarse, play, shake } from "./feel";
import { GameFrame, type Round } from "./frame";

const TOTAL = 24;
const MISSES = 10;
const EDGE = 74;
const DART = 54;

interface Shot {
  /** Fitts's index of difficulty, in bits. */
  difficulty: number;
  time: number;
}

/** From 52 pixels for the first one down to 11 for the last, or 22 for a finger. */
const radiusOf = (shot: number, smallest: number) =>
  Math.round(52 * (smallest / 52) ** (shot / (TOTAL - 1)));

/** Shares of the field, each far enough from the last to be a real movement. */
function course(random: () => number) {
  const spots = [{ u: 0.5, v: 0.5 }];
  while (spots.length < TOTAL) {
    const next = { u: random(), v: random() };
    const last = spots[spots.length - 1];
    if (Math.hypot(next.u - last.u, next.v - last.v) > 0.36) spots.push(next);
  }
  return spots;
}

export function Quick() {
  return (
    <GameFrame id="quick">{(round) => <Targets round={round} />}</GameFrame>
  );
}

function Targets({
  round: { field, random, setStatus, finish },
}: {
  round: Round;
}) {
  const [spots] = useState(() => course(random));
  const [smallest] = useState(() => (coarse() ? 22 : 11));
  const [n, setN] = useState(0);
  const [size, setSize] = useState<{ w: number; h: number }>();
  const [darts, setDarts] = useState<{ x: number; y: number }[]>([]);
  const shots = useRef<Shot[]>([]);
  const misses = useRef(0);
  const last = useRef({ x: 0, y: 0, at: 0 });

  useEffect(() => {
    const box = field.current!;
    const measure = () => setSize({ w: box.clientWidth, h: box.clientHeight });
    const watch = new ResizeObserver(measure);
    watch.observe(box);
    setStatus(`0 of ${TOTAL}`);
    return () => watch.disconnect();
  }, [field, setStatus]);

  if (!size) return null;
  const target = {
    x: EDGE + spots[n].u * (size.w - EDGE * 2),
    y: EDGE + spots[n].v * (size.h - EDGE * 2),
  };
  const radius = radiusOf(n, smallest);
  const count = (hits: number) =>
    setStatus(
      `${hits} of ${TOTAL}${misses.current ? `, ${misses.current} missed` : ""}`
    );

  const shoot = (event: PointerEvent<HTMLDivElement>) => {
    const box = field.current!.getBoundingClientRect();
    const point = { x: event.clientX - box.left, y: event.clientY - box.top };
    if (Math.hypot(point.x - target.x, point.y - target.y) > radius) {
      // Nobody is keeping score before the first one.
      if (!n) return;
      misses.current++;
      play("miss");
      burst(field.current, point.x, point.y, ["dart"], 1, 40);
      shake(event.currentTarget, 5);
      count(n);
      if (misses.current === MISSES)
        finish(0, { lost: true, note: `You hit ${n} of ${TOTAL} first.` });
      return;
    }
    const now = performance.now();
    // The first one only starts the clock.
    if (n > 0) {
      const distance = Math.hypot(
        target.x - last.current.x,
        target.y - last.current.y
      );
      shots.current.push({
        difficulty: Math.log2(distance / (radius * 2) + 1),
        time: now - last.current.at,
      });
    }
    last.current = { ...point, at: now };
    play("hit");
    burst(field.current, target.x, target.y, ["extras~target"], 4, radius);
    setDarts([...darts, point]);
    count(n + 1);
    if (n + 1 < TOTAL) return setN(n + 1);

    const mean =
      shots.current.reduce((sum, { time }) => sum + time, 0) /
      shots.current.length;
    // Missing costs about what another careful try would have.
    finish(mean * (1 + misses.current / TOTAL), {
      extra: <Law shots={shots.current} misses={misses.current} />,
    });
  };

  return (
    <div className="absolute inset-0 cursor-crosshair" onPointerDown={shoot}>
      {darts.map(({ x, y }, i) => (
        // They stay where you threw them.
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={i}
          src="/art/dart.svg"
          alt=""
          draggable={false}
          width={DART}
          height={DART}
          className="pointer-events-none absolute origin-top-left motion-safe:animate-[pop_0.12s_ease-out]"
          style={{ left: x - DART * 0.08, top: y - DART * 0.08 }}
        />
      ))}
      <span
        key={n}
        data-target
        className="absolute rounded-full bg-black motion-safe:animate-[pop_0.18s_ease-out]"
        style={{
          left: target.x - radius,
          top: target.y - radius,
          width: radius * 2,
          height: radius * 2,
        }}
      >
        <span className="absolute inset-[14%] rounded-full bg-white" />
        <span className="absolute inset-[32%] rounded-full bg-black" />
        <span className="absolute inset-[40%] rounded-full bg-[#ff5436]" />
      </span>
      {n === 0 && (
        <p
          className="display pointer-events-none absolute w-full text-center text-4xl md:text-7xl"
          style={{ top: target.y + radius + 28 }}
        >
          Hit this to start
        </p>
      )}
    </div>
  );
}

/** Time against difficulty. It comes out as a line for nearly everyone. */
function Law({ shots, misses }: { shots: Shot[]; misses: number }) {
  const w = 460;
  const h = 220;
  const mean = (pick: (shot: Shot) => number) =>
    shots.reduce((sum, shot) => sum + pick(shot), 0) / shots.length;
  const mx = mean((shot) => shot.difficulty);
  const my = mean((shot) => shot.time);
  const slope =
    mean((shot) => (shot.difficulty - mx) * (shot.time - my)) /
    (mean((shot) => (shot.difficulty - mx) ** 2) || 1);
  const maxX = Math.max(...shots.map(({ difficulty }) => difficulty)) * 1.05;
  const maxY = Math.max(...shots.map(({ time }) => time)) * 1.1;
  const clamp = (value: number) => Math.min(maxY, Math.max(0, value));
  const expected = (difficulty: number) =>
    clamp(my + slope * (difficulty - mx));
  const px = (value: number) => 8 + (value / maxX) * (w - 16);
  const py = (value: number) => h - 8 - (value / maxY) * (h - 16);

  return (
    <figure className="relative z-10 w-full max-w-[34rem] shrink-0 p-5 md:p-10 md:pt-0">
      <svg
        viewBox={`0 0 ${w} ${h}`}
        role="img"
        aria-label={`Each extra bit of difficulty cost you about ${Math.round(slope)} milliseconds.`}
        className="w-full overflow-visible"
      >
        <path
          d={`M8 0 V${h - 8} H${w}`}
          fill="none"
          stroke="#000"
          strokeWidth="3"
        />
        <line
          x1={px(0)}
          y1={py(expected(0))}
          x2={px(maxX)}
          y2={py(expected(maxX))}
          stroke="#fff"
          strokeWidth="4"
        />
        {shots.map((shot, i) => (
          <circle
            key={i}
            cx={px(shot.difficulty)}
            cy={py(shot.time)}
            r="6"
            fill="#000"
          />
        ))}
        <text x="18" y="16" fontSize="15" fontWeight="700">
          Slower
        </text>
        <text x={w} y={h - 18} fontSize="15" fontWeight="700" textAnchor="end">
          Smaller and farther
        </text>
      </svg>
      <figcaption className="pt-5 leading-relaxed">
        {misses === 0
          ? "No misses. "
          : `${misses} ${misses === 1 ? "miss" : "misses"}, added to your time. `}
        In 1954 Paul Fitts showed that the time to hit something depends on how
        far away it is for its size. Each extra step of difficulty cost you
        about {Math.max(0, Math.round(slope))} ms.
      </figcaption>
    </figure>
  );
}
