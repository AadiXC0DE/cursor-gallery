"use client";

import { useEffect, useRef, type ReactNode } from "react";
import { GROUNDS, type Ground } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";

export type EffectValues = Record<string, unknown>;

/**
 * Runs an effect inside a box while it is on screen. Until a real pointer
 * arrives, an invisible one wanders around so the effect shows itself.
 */
export function RunEffect({
  id,
  fn,
  ground,
  options,
  wander = true,
  middle = 0.5,
  className,
  children,
}: {
  id: string;
  fn: string;
  ground?: Ground;
  options?: EffectValues;
  wander?: boolean;
  /** Height the invisible pointer keeps to, 0 to 1. Raise it above words. */
  middle?: number;
  className?: string;
  children?: ReactNode;
}) {
  const box = useRef<HTMLDivElement>(null);
  const key = JSON.stringify(options ?? {});

  useEffect(() => {
    const target = box.current;
    if (!target) return;
    let stop: (() => void) | undefined;
    let frame = 0;
    let visible = false;
    let current = true;
    let resumeAt = 0;
    let phase = Math.random() * 10;
    let last = 0;
    let hurry = 0;

    const send = (type: string, x: number, y: number) => {
      const rect = target.getBoundingClientRect();
      // Not bubbling keeps the visitor's own pointer out of it.
      target.dispatchEvent(
        new PointerEvent(type, {
          pointerType: "mouse",
          clientX: rect.left + x,
          clientY: rect.top + y,
        })
      );
    };
    const drift = (time: number) => {
      frame = requestAnimationFrame(drift);
      const dt = Math.min(Math.max(time - last, 0) / 1000, 0.1);
      last = time;
      if (time < resumeAt) return;
      const { clientWidth: w, clientHeight: h } = target;
      const at = (t: number) => ({
        x: w * (0.5 + 0.34 * Math.sin(t * 0.9) + 0.06 * Math.sin(t * 2.7)),
        y:
          h *
          (middle +
            0.56 * middle * Math.sin(t * 1.35 + 1) +
            0.05 * Math.cos(t * 3.1)),
      });
      // Paced in pixels, because half of these feed on speed and go quiet if
      // it dawdles. Off with a dash, so a card fills up at once.
      hurry *= Math.exp(-1.5 * dt);
      const pace =
        (380 + 170 * Math.sin(time / 700) + 700 * hurry) *
        Math.min(Math.sqrt(w / 480), 1.7);
      const from = at(phase);
      const ahead = at(phase + 0.02);
      const stride = Math.hypot(ahead.x - from.x, ahead.y - from.y) / 0.02;
      phase += dt * Math.min(pace / (stride || 1), 4);
      const { x, y } = at(phase);
      send("pointermove", x, y);
    };
    const onReal = (event: PointerEvent) => {
      if (event.isTrusted) resumeAt = performance.now() + 1500;
    };

    const start = async () => {
      const effect = await import(`@/registry/effects/${id}`);
      if (!current || !visible || stop) return;
      stop = effect[fn]({ ...JSON.parse(key), target });
      last = performance.now();
      hurry = 1;
      if (wander) frame = requestAnimationFrame(drift);
    };
    // It starts a little before it is seen, so nobody meets an empty block.
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) void start();
        else {
          cancelAnimationFrame(frame);
          stop?.();
          stop = undefined;
        }
      },
      { rootMargin: "240px 0px" }
    );
    observer.observe(target);
    target.addEventListener("pointermove", onReal, { passive: true });
    return () => {
      current = false;
      observer.disconnect();
      target.removeEventListener("pointermove", onReal);
      cancelAnimationFrame(frame);
      stop?.();
    };
  }, [id, fn, key, wander, middle]);

  return (
    <div
      ref={box}
      className={cn("relative overflow-hidden", className)}
      style={ground && { background: GROUNDS[ground] }}
    >
      {children}
    </div>
  );
}
