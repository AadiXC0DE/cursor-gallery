"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { burst, coarse, play, shake } from "./feel";
import { GameFrame, type Round } from "./frame";

/** Lines on a 1000 by 560 board, and how wide each one is. */
const LINES = [
  { width: 74, d: "M80 440 C260 440 240 130 440 130 S640 420 920 300" },
  {
    width: 56,
    d: "M80 110 H740 A85 85 0 0 1 740 280 H260 A85 85 0 0 0 260 450 H920",
  },
  {
    width: 42,
    d: "M70 470 L210 120 L350 450 L490 120 L630 450 L770 120 L920 460",
  },
  {
    width: 32,
    d: "M400 280 A30 30 0 0 1 460 280 A80 80 0 0 1 300 280 A130 130 0 0 1 560 280 C560 480 720 500 740 330 S820 90 930 120",
  },
  {
    width: 22,
    d: "M70 100 H300 V300 H140 V480 H430 V170 H560 V420 H700 V100 H860 V330 H780 V490 H930",
  },
];
const PENCILS = 8;

export function Steady() {
  return (
    <GameFrame id="steady" pointer="pencil">
      {(round) => <Line round={round} />}
    </GameFrame>
  );
}

function Line({ round: { field, setStatus, finish } }: { round: Round }) {
  const [level, setLevel] = useState(0);
  const [running, setRunning] = useState(false);
  const [snapped, setSnapped] = useState(0);
  const [ends, setEnds] = useState<[DOMPoint, DOMPoint]>();
  // A phone held upright gets the board on its side, and wider lines.
  const [tall] = useState(() => window.innerWidth < window.innerHeight);
  const [finger] = useState(coarse);
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const trace = useRef<SVGPolylineElement>(null);
  const last = useRef<DOMPoint>(null);
  const lifted = useRef(false);
  const started = useRef(0);
  const frozen = useRef(0);
  const { d } = LINES[level];
  const width = LINES[level].width * (finger ? 1.5 : 1);
  const cap = Math.max(width / 2, 20);

  useEffect(() => {
    const left = PENCILS - snapped;
    setStatus(
      `Line ${level + 1} of ${LINES.length}, ${left} ${left === 1 ? "pencil" : "pencils"}`
    );
  }, [level, snapped, setStatus]);

  useEffect(() => {
    const line = path.current!;
    const timer = setTimeout(() =>
      setEnds([
        line.getPointAtLength(0),
        line.getPointAtLength(line.getTotalLength()),
      ])
    );
    return () => clearTimeout(timer);
  }, [level]);

  const near = (point: DOMPoint, end: DOMPoint) =>
    Math.hypot(point.x - end.x, point.y - end.y) < cap;

  const move = (event: PointerEvent) => {
    const now = performance.now();
    if (!ends || now < frozen.current) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      path.current!.getScreenCTM()!.inverse()
    );
    if (!running) {
      if (!near(point, ends[0])) return;
      if (!started.current) started.current = now;
      last.current = point;
      lifted.current = false;
      trace.current!.setAttribute("points", `${point.x},${point.y}`);
      play("tick");
      setRunning(true);
      return;
    }

    const from = last.current!;
    if (lifted.current) {
      // Fingers get tired. Carry on from where it left the page.
      if (Math.hypot(point.x - from.x, point.y - from.y) > cap * 1.6) return;
      lifted.current = false;
    }
    // A fast mouse reports points far apart, so check the way between them.
    const steps = Math.ceil(Math.hypot(point.x - from.x, point.y - from.y) / 5);
    for (let i = 1; i <= steps; i++) {
      const between = new DOMPoint(
        from.x + ((point.x - from.x) * i) / steps,
        from.y + ((point.y - from.y) * i) / steps
      );
      // The dots at both ends are wider than a thin line, and safe.
      if (
        !path.current!.isPointInStroke(between) &&
        !near(between, ends[0]) &&
        !near(between, ends[1])
      ) {
        const box = field.current!.getBoundingClientRect();
        burst(
          field.current,
          event.clientX - box.left,
          event.clientY - box.top,
          ["extras~pencil-stub", "pencil"],
          3,
          44
        );
        shake(svg.current);
        play("crash");
        frozen.current = now + 260;
        setSnapped(snapped + 1);
        setRunning(false);
        if (snapped + 1 === PENCILS)
          finish(0, {
            lost: true,
            note: `You got to line ${level + 1} of ${LINES.length}.`,
          });
        return;
      }
    }
    last.current = point;
    trace.current!.setAttribute(
      "points",
      `${trace.current!.getAttribute("points")} ${point.x.toFixed(1)},${point.y.toFixed(1)}`
    );
    if (!near(point, ends[1])) return;
    setRunning(false);
    const box = field.current!.getBoundingClientRect();
    burst(
      field.current,
      event.clientX - box.left,
      event.clientY - box.top,
      ["pencil", "quiet-tick"],
      6,
      30
    );
    if (level + 1 === LINES.length)
      return finish(now - started.current, {
        note: snapped
          ? `It cost ${snapped} ${snapped === 1 ? "pencil" : "pencils"}.`
          : "All eight pencils came home.",
      });
    play("pop");
    trace.current!.setAttribute("points", "");
    setEnds(undefined);
    setLevel(level + 1);
  };

  // Words stay upright when the board does not.
  const label = ends && {
    x: tall ? 560 - ends[0].y : ends[0].x,
    y: (tall ? ends[0].x : ends[0].y) - cap - 12,
  };

  return (
    <>
      <svg
        ref={svg}
        viewBox={tall ? "0 0 560 1000" : "0 0 1000 560"}
        className="absolute inset-0 size-full"
        onPointerMove={move}
        onPointerDown={move}
        onPointerUp={() => {
          lifted.current = finger;
        }}
      >
        <defs>
          <pattern
            id="squared"
            width="40"
            height="40"
            patternUnits="userSpaceOnUse"
          >
            <path
              d="M40 0 H0 V40"
              fill="none"
              stroke="#4260ff"
              strokeWidth="2"
            />
          </pattern>
        </defs>
        <rect
          x="-2000"
          y="-2000"
          width="5000"
          height="5000"
          fill="url(#squared)"
        />
        <g transform={tall ? "matrix(0 1 -1 0 560 0)" : undefined}>
          <path
            ref={path}
            d={d}
            fill="none"
            strokeWidth={width}
            strokeLinecap="round"
            strokeLinejoin="round"
            className={cn(
              "transition-[stroke] duration-150",
              running ? "stroke-white" : "stroke-[#9bd6ff]"
            )}
          />
          <polyline
            ref={trace}
            fill="none"
            stroke="#ff5436"
            strokeWidth="5"
            strokeLinecap="round"
            strokeLinejoin="round"
            opacity={running ? 1 : 0.6}
          />
          {ends && (
            <>
              <circle
                cx={ends[0].x}
                cy={ends[0].y}
                r={cap}
                fill={running ? "#111" : "#ff5436"}
              />
              <circle cx={ends[1].x} cy={ends[1].y} r={cap} fill="#111" />
              <circle
                cx={ends[1].x}
                cy={ends[1].y}
                r={cap * 0.45}
                fill="#8be3b4"
              />
            </>
          )}
        </g>
        {label && !running && (
          <text
            x={Math.max(70, Math.min(label.x, tall ? 490 : 930))}
            y={label.y}
            textAnchor="middle"
            fontSize={tall ? 26 : 19}
            fontWeight="700"
            fill="#fff"
          >
            {snapped ? "From here again" : "Start here"}
          </text>
        )}
      </svg>
      <div
        className="pointer-events-none absolute bottom-3 left-5 flex gap-1 md:bottom-5 md:left-8 md:gap-3"
        aria-hidden="true"
      >
        {Array.from({ length: PENCILS }, (_, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={i}
            src={`/art/${i < PENCILS - snapped ? "pencil" : "extras~pencil-stub"}.svg`}
            alt=""
            className={cn(
              "size-8 md:size-11",
              i >= PENCILS - snapped && "rotate-45 opacity-60"
            )}
          />
        ))}
      </div>
    </>
  );
}
