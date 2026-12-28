"use client";

import { useEffect, useRef, useState, type ComponentType } from "react";

type CursorProps = {
  size?: number;
  x: number;
  y: number;
  isHovering?: boolean;
};

// Anything that would normally show the pointing hand.
const CLICKABLE =
  'a, button, input, select, textarea, label, summary, [role="button"], .cursor-pointer';

// Touch screens and pens keep their native behavior.
const FINE_POINTER = "(hover: hover) and (pointer: fine)";

/**
 * Follows the pointer and shows `cursor` in place of the system one.
 * Mount it once, inside <body> of your root layout.
 *
 * Moving the mouse never re-renders React: the wrapper is moved directly, and
 * `data-over` / `data-down` attributes on it drive the hover and press states.
 */
export function CustomCursor({
  cursor: Cursor,
  size = 34,
  track = false,
}: {
  cursor: ComponentType<CursorProps>;
  /** Width and height in pixels. */
  size?: number;
  /** For cursors that need live coordinates, such as trails. */
  track?: boolean;
}) {
  const wrapper = useRef<HTMLDivElement>(null);
  const [point, setPoint] = useState({ x: 0, y: 0 });
  const [isHovering, setIsHovering] = useState(false);

  useEffect(() => {
    const element = wrapper.current;
    const query = window.matchMedia(FINE_POINTER);
    if (!element) return;

    // Hides the system cursor, but only once ours has somewhere to be.
    const style = document.createElement("style");
    style.textContent = "html, html * { cursor: none !important; }";

    const hide = () => {
      element.hidden = true;
      style.remove();
    };
    const onMove = (event: PointerEvent) => {
      if (event.pointerType === "touch" || !query.matches) return hide();
      if (element.hidden) {
        element.hidden = false;
        document.head.appendChild(style);
      }
      if (track) setPoint({ x: event.clientX, y: event.clientY });
      else
        element.style.transform = `translate(${event.clientX}px, ${event.clientY}px)`;
      const over =
        event.target instanceof Element &&
        event.target.closest(CLICKABLE) !== null;
      element.toggleAttribute("data-over", over);
      setIsHovering(over);
    };
    const onDown = () => element.setAttribute("data-down", "");
    const onUp = () => element.removeAttribute("data-down");

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown);
    window.addEventListener("pointerup", onUp);
    document.documentElement.addEventListener("pointerleave", hide);
    return () => {
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.documentElement.removeEventListener("pointerleave", hide);
      style.remove();
    };
  }, [track]);

  return (
    <div
      ref={wrapper}
      aria-hidden="true"
      hidden
      style={{
        position: "fixed",
        left: 0,
        top: 0,
        zIndex: 2147483647,
        pointerEvents: "none",
      }}
    >
      <Cursor x={point.x} y={point.y} size={size} isHovering={isHovering} />
    </div>
  );
}
