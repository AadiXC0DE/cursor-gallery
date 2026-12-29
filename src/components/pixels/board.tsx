"use client";

import { useEffect, useRef, useState, type PointerEvent } from "react";
import { cn } from "@/lib/utils";
import { fill, line, rectangle, shade, shift, type Frame } from "./model";
import type { Tool } from "./tools";

const PIXELS = 960;
const KEYS: Record<string, [number, number]> = {
  ArrowLeft: [-1, 0],
  ArrowRight: [1, 0],
  ArrowUp: [0, -1],
  ArrowDown: [0, 1],
};

interface Stroke {
  start: number;
  last: number;
  rub: boolean;
  /** What was there when it began, and what it looks like now. */
  base: Frame;
  frame: Frame;
  /** Cells the shading brush has already been over. */
  done: Set<number>;
  dx: number;
  dy: number;
}

/** The canvas itself. One stroke is one step to undo. */
export function Board({
  frame,
  ghost,
  size,
  grid,
  mirror,
  hotspot,
  tool,
  color,
  onStroke,
  onPick,
  onHotspot,
  onMove,
}: {
  frame: Frame;
  ghost?: Frame;
  size: number;
  grid: boolean;
  mirror: boolean;
  hotspot: [number, number];
  tool: Tool;
  color: string;
  onStroke: (frame: Frame) => void;
  onPick: (color: string) => void;
  onHotspot: (hotspot: [number, number]) => void;
  onMove: (dx: number, dy: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const stroke = useRef<Stroke | null>(null);
  const [draft, setDraft] = useState<Frame | null>(null);
  const [caret, setCaret] = useState<number | null>(null);
  const shown = draft ?? frame;

  useEffect(() => {
    const context = canvas.current!.getContext("2d")!;
    const cell = PIXELS / size;
    const square = (i: number) =>
      [(i % size) * cell, Math.floor(i / size) * cell, cell, cell] as const;
    const paint = (cells: Frame) =>
      cells.forEach((value, i) => {
        if (!value) return;
        context.fillStyle = value;
        context.fillRect(...square(i));
      });
    // Paper with a faint check, so white and nothing look different.
    for (let i = 0; i < size * size; i++) {
      context.fillStyle =
        ((i % size) + Math.floor(i / size)) % 2 ? "#efe8da" : "#e4dbc9";
      context.fillRect(...square(i));
    }
    if (ghost) {
      context.globalAlpha = 0.25;
      paint(ghost);
      context.globalAlpha = 1;
    }
    paint(shown);
    if (grid) {
      context.lineWidth = 1;
      context.strokeStyle = "rgba(0,0,0,0.12)";
      context.beginPath();
      for (let i = 1; i < size; i++) {
        context.moveTo(i * cell, 0);
        context.lineTo(i * cell, PIXELS);
        context.moveTo(0, i * cell);
        context.lineTo(PIXELS, i * cell);
      }
      context.stroke();
    }
    if (mirror) {
      context.fillStyle = "#ff5436";
      context.fillRect(PIXELS / 2 - 2, 0, 4, PIXELS);
    }
    const ring = (i: number, tone: string) => {
      for (const [width, style] of [
        [8, "#ffffff"],
        [4, tone],
      ] as const) {
        context.lineWidth = width;
        context.strokeStyle = style;
        context.strokeRect(...square(i));
      }
    };
    ring(hotspot[1] * size + hotspot[0], "#2a4bff");
    if (caret !== null) ring(Math.min(caret, size * size - 1), "#000000");
  }, [shown, ghost, size, grid, mirror, hotspot, caret]);

  const cellAt = (event: PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    const clamp = (value: number) => Math.min(size - 1, Math.max(0, value));
    const x = Math.floor(((event.clientX - box.left) / box.width) * size);
    const y = Math.floor(((event.clientY - box.top) / box.height) * size);
    return clamp(y) * size + clamp(x);
  };
  /** The cells, and their twins on the other side when mirroring. */
  const paired = (cells: number[]) =>
    mirror
      ? cells.flatMap((i) => [i, i - (i % size) + (size - 1 - (i % size))])
      : cells;

  const apply = (
    base: Frame,
    cells: number[],
    rub: boolean,
    done: Set<number>
  ) => {
    const next = [...base];
    for (const i of paired(cells)) {
      if (rub || tool === "erase") next[i] = null;
      else if (tool === "lighter" || tool === "darker") {
        const under = base[i];
        if (under && !done.has(i)) next[i] = shade(under, tool === "lighter");
        done.add(i);
      } else next[i] = color;
    }
    return next;
  };

  /** Tools that act on one cell and are finished. */
  const once = (cell: number, rub: boolean) => {
    if (tool === "hotspot") onHotspot([cell % size, Math.floor(cell / size)]);
    else if (tool === "pick") {
      if (frame[cell]) onPick(frame[cell]);
    } else if (tool === "fill")
      onStroke(
        paired([cell]).reduce(
          (next, i) => fill(next, size, i, rub ? null : color),
          frame
        )
      );
    else return false;
    return true;
  };

  const finish = (keep: boolean) => {
    const { current } = stroke;
    stroke.current = null;
    setDraft(null);
    // Undo or another frame in the middle of a stroke calls the stroke off, or
    // it would land on a drawing it was never made on.
    if (!current || !keep || current.base !== frame) return;
    if (tool === "move") {
      if (current.dx || current.dy) onMove(current.dx, current.dy);
    } else onStroke(current.frame);
  };

  return (
    <canvas
      ref={canvas}
      width={PIXELS}
      height={PIXELS}
      tabIndex={0}
      role="application"
      aria-label={`Drawing area, ${size} by ${size}. ${
        tool === "move"
          ? "Arrow keys move the drawing."
          : "Arrow keys move around and Space uses the tool."
      }${caret === null ? "" : ` At ${caret % size}, ${Math.floor(caret / size)}.`}`}
      onContextMenu={(event) => event.preventDefault()}
      onBlur={() => setCaret(null)}
      onKeyDown={(event) => {
        if (event.ctrlKey || event.metaKey || event.altKey) return;
        const step = KEYS[event.key];
        const here = Math.min(
          caret ?? hotspot[1] * size + hotspot[0],
          size * size - 1
        );
        if (step) {
          event.preventDefault();
          if (tool === "move") return onMove(step[0], step[1]);
          if (caret === null) return setCaret(here);
          const x = Math.min(size - 1, Math.max(0, (here % size) + step[0]));
          const y = Math.min(
            size - 1,
            Math.max(0, Math.floor(here / size) + step[1])
          );
          setCaret(y * size + x);
        } else if (event.key === " " || event.key === "Enter") {
          event.preventDefault();
          setCaret(here);
          if (tool !== "move" && !once(here, false))
            onStroke(apply(frame, [here], false, new Set()));
        }
      }}
      onPointerDown={(event) => {
        if (stroke.current) return finish(false);
        const cell = cellAt(event);
        // The right button always rubs out, whichever tool is up.
        const rub = event.button === 2;
        setCaret(null);
        if (once(cell, rub)) return;
        event.currentTarget.setPointerCapture(event.pointerId);
        const done = new Set<number>();
        const first = tool === "move" ? frame : apply(frame, [cell], rub, done);
        stroke.current = {
          start: cell,
          last: cell,
          rub,
          base: frame,
          frame: first,
          done,
          dx: 0,
          dy: 0,
        };
        setDraft(first);
      }}
      onPointerMove={(event) => {
        const { current } = stroke;
        if (!current) return;
        const cell = cellAt(event);
        if (cell === current.last) return;
        const { start, last, rub, done } = current;
        current.last = cell;
        if (tool === "move") {
          current.dx = (cell % size) - (start % size);
          current.dy = Math.floor(cell / size) - Math.floor(start / size);
          current.frame = shift(frame, size, current.dx, current.dy);
        } else if (tool === "line")
          current.frame = apply(frame, line(size, start, cell), rub, done);
        else if (tool === "box")
          current.frame = apply(
            frame,
            rectangle(size, start, cell, event.shiftKey),
            rub,
            done
          );
        else
          current.frame = apply(
            current.frame,
            line(size, last, cell),
            rub,
            done
          );
        setDraft(current.frame);
      }}
      onPointerUp={() => finish(true)}
      onPointerCancel={() => finish(false)}
      className={cn(
        "block aspect-square touch-none",
        "size-[min(100cqw-2rem,100cqh-2rem)]",
        tool === "move" ? "cursor-move" : "cursor-crosshair"
      )}
    />
  );
}
