"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { GameFrame, type Round } from "./frame";

const TOTAL = 24;

interface Shot {
  /** Fitts's index of difficulty, in bits. */
  difficulty: number;
  time: number;
}

/** From 52 pixels for the first one down to 11 for the last. */
const radiusOf = (shot: number) =>
  Math.round(52 * (11 / 52) ** (shot / (TOTAL - 1)));

/** Somewhere on the field, far enough away to be a real movement. */
function spot(field: HTMLElement, from: { x: number; y: number }) {
  const { clientWidth: w, clientHeight: h } = field;
  const edge = 70;
  let x = 0;
  let y = 0;
  do {
    x = edge + Math.random() * (w - edge * 2);
    y = edge + Math.random() * (h - edge * 2);
  } while (Math.hypot(x - from.x, y - from.y) < Math.min(w, h) * 0.28);
  return { x, y };
}

export function Quick() {
  return (
    <GameFrame id="quick">{(round) => <Targets round={round} />}</GameFrame>
  );
}

function Targets({ round: { field, setStatus, finish } }: { round: Round }) {
  const [target, setTarget] = useState<{ x: number; y: number; n: number }>();
  const shots = useRef<Shot[]>([]);
  const misses = useRef(0);
  const last = useRef({ x: 0, y: 0, at: 0 });

  useEffect(() => {
    const box = field.current!;
    const timer = setTimeout(() => {
      setStatus(`0 of ${TOTAL}`);
      const middle = { x: box.clientWidth / 2, y: box.clientHeight / 2 };
      setTarget({ ...spot(box, middle), n: 0 });
    });
    return () => clearTimeout(timer);
  }, [field, setStatus]);

  if (!target) return null;
  const { n } = target;
  const radius = radiusOf(n);

  const shoot = (event: PointerEvent) => {
    const box = field.current!.getBoundingClientRect();
    const point = { x: event.clientX - box.left, y: event.clientY - box.top };
    if (Math.hypot(point.x - target.x, point.y - target.y) > radius) {
      misses.current++;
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
    setStatus(`${n + 1} of ${TOTAL}`);
    if (n + 1 < TOTAL)
      return setTarget({ ...spot(field.current!, point), n: n + 1 });

    const mean =
      shots.current.reduce((sum, { time }) => sum + time, 0) /
      shots.current.length;
    // Missing costs about what another careful try would have.
    finish(
      mean * (1 + misses.current / TOTAL),
      <Law shots={shots.current} misses={misses.current} />
    );
  };

  return (
    <div className="absolute inset-0" onPointerDown={shoot}>
      <span
        key={n}
        className="absolute rounded-full bg-black motion-safe:animate-[pop_0.18s_ease-out]"
        style={{
          left: target.x - radius,
          top: target.y - radius,
          width: radius * 2,
          height: radius * 2,
        }}
      >
        <span className="absolute inset-[30%] rounded-full bg-[#ff5436]" />
      </span>
    </div>
  );
}

/** Time against difficulty. It comes out as a line for nearly everyone. */
function Law({ shots, misses }: { shots: Shot[]; misses: number }) {
  const w = 460;
  const h = 300;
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
    <figure className="w-full max-w-[29rem] shrink-0">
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
