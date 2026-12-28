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
  className,
  children,
}: {
  id: string;
  fn: string;
  ground?: Ground;
  options?: EffectValues;
  wander?: boolean;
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
    const phase = Math.random() * 10;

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
      if (time < resumeAt) return;
      const t = time / 1000 + phase;
      const { clientWidth: w, clientHeight: h } = target;
      send(
        "pointermove",
        w * (0.5 + 0.34 * Math.sin(t * 0.9) + 0.06 * Math.sin(t * 2.7)),
        h * (0.5 + 0.28 * Math.sin(t * 1.35 + 1) + 0.05 * Math.cos(t * 3.1))
      );
    };
    const onReal = (event: PointerEvent) => {
      if (event.isTrusted) resumeAt = performance.now() + 1500;
    };

    const start = async () => {
      const effect = await import(`@/registry/effects/${id}`);
      if (!current || !visible || stop) return;
      stop = effect[fn]({ ...JSON.parse(key), target });
      if (wander) frame = requestAnimationFrame(drift);
    };
    const observer = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      if (visible) void start();
      else {
        cancelAnimationFrame(frame);
        stop?.();
        stop = undefined;
      }
    });
    observer.observe(target);
    target.addEventListener("pointermove", onReal, { passive: true });
    return () => {
      current = false;
      observer.disconnect();
      target.removeEventListener("pointermove", onReal);
      cancelAnimationFrame(frame);
      stop?.();
    };
  }, [id, fn, key, wander]);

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
