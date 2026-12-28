"use client";

import { useEffect, useRef, useState } from "react";
import { loadArt, useHand, type LiveArt } from "@/lib/hand";
import { packRules } from "@/lib/art/pack-rules";
import { decodeMix } from "@/lib/mix";

const CLICKABLE =
  "a, button, input, select, textarea, label, summary, [role=button]";
const SIZE = 40;

/**
 * The visitor's pointer. Hovering a tile lifts its drawing off the page and
 * into the hand; wearing something keeps it there from page to page. The
 * system pointer comes back whenever neither is happening.
 */
export function Hand() {
  const { held, worn } = useHand();
  const wornCursor = worn?.kind === "cursor" ? worn.id : null;
  const id = held?.id ?? wornCursor;
  const [art, setArt] = useState<LiveArt | null>(null);
  const wrapper = useRef<HTMLDivElement>(null);
  const tile = held?.element ?? null;
  const pointer = useRef({ x: -200, y: -200, seen: false });

  useEffect(() => {
    let current = true;
    if (!id) return;
    loadArt(id)
      .then((loaded) => current && setArt(loaded))
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [id]);

  const ready = art && art.id === id ? art : null;

  // Always know where the pointer is, so a cursor can appear under it.
  useEffect(() => {
    const track = (event: PointerEvent) => {
      pointer.current = { x: event.clientX, y: event.clientY, seen: true };
    };
    window.addEventListener("pointermove", track, { passive: true });
    return () => window.removeEventListener("pointermove", track);
  }, []);

  useEffect(() => {
    const element = wrapper.current;
    if (!element || !ready) return;
    if (!window.matchMedia("(hover: hover) and (pointer: fine)").matches)
      return;

    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const [hx, hy] = ready.hotspot;
    // 0 is lying in its tile, 1 is in the hand.
    let grip = tile && !still ? 0 : 1;
    let speed = 0;
    let frame = 0;
    let last = performance.now();

    const place = () => {
      const { x, y } = pointer.current;
      let left = x;
      let top = y;
      let scale = 1;
      if (grip < 1 && tile) {
        const box = tile.getBoundingClientRect();
        const from = box.width / SIZE;
        scale = from + (1 - from) * grip;
        const startX = box.left + (hx / ready.box) * box.width;
        const startY = box.top + (hy / ready.box) * box.height;
        left = startX + (x - startX) * grip;
        top = startY + (y - startY) * grip;
      }
      element.style.transform = `translate(${left}px, ${top}px) scale(${scale})`;
    };
    const step = (time: number) => {
      const dt = Math.min((time - last) / 1000, 1 / 30);
      last = time;
      speed += ((1 - grip) * 420 - speed * 34) * dt;
      grip += speed * dt;
      if (grip > 0.995) grip = 1;
      place();
      frame = grip < 1 ? requestAnimationFrame(step) : 0;
    };

    const show = () => {
      if (!element.hidden || !pointer.current.seen) return;
      element.hidden = false;
      document.documentElement.classList.add("has-hand");
      tile?.setAttribute("data-held", "");
    };
    const hide = () => {
      element.hidden = true;
      document.documentElement.classList.remove("has-hand");
    };
    const move = (event: PointerEvent) => {
      if (event.pointerType === "touch") return hide();
      pointer.current = { x: event.clientX, y: event.clientY, seen: true };
      show();
      element.toggleAttribute(
        "data-over",
        event.target instanceof Element && !!event.target.closest(CLICKABLE)
      );
      if (!frame) place();
    };
    const down = () => element.setAttribute("data-down", "");
    const up = () => element.removeAttribute("data-down");

    element.toggleAttribute("data-over", !!tile);
    show();
    place();
    if (grip < 1) frame = requestAnimationFrame(step);
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", down);
    window.addEventListener("pointerup", up);
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", down);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", hide);
      tile?.removeAttribute("data-held");
      hide();
    };
  }, [ready, tile]);

  return (
    <>
      <div
        ref={wrapper}
        aria-hidden="true"
        hidden
        className="pointer-events-none fixed left-0 top-0 z-[2147483647] will-change-transform"
      >
        {ready && (
          <svg
            width={SIZE}
            height={SIZE}
            viewBox={`0 0 ${ready.box} ${ready.box}`}
            fill="none"
            className="absolute overflow-visible"
            style={{
              left: (-ready.hotspot[0] / ready.box) * SIZE,
              top: (-ready.hotspot[1] / ready.box) * SIZE,
            }}
            dangerouslySetInnerHTML={{
              __html: `<style>${ready.css}</style>${ready.inner}`,
            }}
          />
        )}
      </div>
      {worn?.kind === "pack" && (
        <link rel="stylesheet" href={`/packs/${worn.id}/cursors.css`} />
      )}
      {worn?.kind === "mix" && <WornMix id={worn.id} />}
      {worn?.kind === "effect" && <WornEffect key={worn.id} id={worn.id} />}
    </>
  );
}

/** A mixed set borrows each pack's variables and writes its own rules. */
function WornMix({ id }: { id: string }) {
  const mix = decodeMix(id);
  return (
    <>
      {[...new Set(Object.values(mix))].map((pack) => (
        <link key={pack} rel="stylesheet" href={`/packs/${pack}/vars.css`} />
      ))}
      <style>{packRules((role) => `var(--${mix[role]}-${role})`)}</style>
    </>
  );
}

function WornEffect({ id }: { id: string }) {
  useEffect(() => {
    let stop: (() => void) | undefined;
    let current = true;
    import(`@/registry/effects/${id}`)
      .then((module) => {
        // Each file exports one function, and its name doesn't matter here.
        const start = Object.values(module).find(
          (value) => typeof value === "function"
        ) as (() => () => void) | undefined;
        if (current) stop = start?.();
      })
      .catch(() => {});
    return () => {
      current = false;
      stop?.();
    };
  }, [id]);
  return null;
}
