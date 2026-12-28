"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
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

export function Steady() {
  return (
    <GameFrame id="steady" pointer="pencil">
      {(round) => <Line round={round} />}
    </GameFrame>
  );
}

function Line({ round: { setStatus, finish } }: { round: Round }) {
  const [level, setLevel] = useState(0);
  const [running, setRunning] = useState(false);
  const [bumps, setBumps] = useState(0);
  const [ends, setEnds] = useState<[DOMPoint, DOMPoint]>();
  const svg = useRef<SVGSVGElement>(null);
  const path = useRef<SVGPathElement>(null);
  const trace = useRef<SVGPolylineElement>(null);
  const last = useRef(new DOMPoint());
  const started = useRef(0);
  const { d, width } = LINES[level];
  const cap = Math.max(width / 2, 20);

  useEffect(() => {
    setStatus(
      `Line ${level + 1} of ${LINES.length}${bumps ? `, ${bumps} ${bumps === 1 ? "bump" : "bumps"}` : ""}`
    );
  }, [level, bumps, setStatus]);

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
    if (!ends) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(
      svg.current!.getScreenCTM()!.inverse()
    );
    if (!running) {
      if (!near(point, ends[0])) return;
      if (!started.current) started.current = performance.now();
      last.current = point;
      trace.current!.setAttribute("points", `${point.x},${point.y}`);
      setRunning(true);
      return;
    }

    // A fast mouse reports points far apart, so check the way between them.
    const from = last.current;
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
        setBumps(bumps + 1);
        setRunning(false);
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
    if (level + 1 === LINES.length)
      return finish(performance.now() - started.current);
    trace.current!.setAttribute("points", "");
    setEnds(undefined);
    setLevel(level + 1);
  };

  return (
    <svg
      ref={svg}
      viewBox="0 0 1000 560"
      className="absolute inset-0 size-full"
      onPointerMove={move}
    >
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
        strokeWidth="4"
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
          {!running && (
            <text
              x={ends[0].x}
              y={ends[0].y - cap - 12}
              textAnchor="middle"
              fontSize="17"
              fontWeight="700"
              fill="#fff"
            >
              {bumps ? "From here again" : "Start here"}
            </text>
          )}
          <circle cx={ends[1].x} cy={ends[1].y} r={cap} fill="#111" />
          <circle cx={ends[1].x} cy={ends[1].y} r={cap * 0.45} fill="#8be3b4" />
        </>
      )}
    </svg>
  );
}
