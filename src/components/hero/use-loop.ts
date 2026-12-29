import { useEffect, type RefObject } from "react";

/**
 * Calls `step` every frame while the element is on screen and the tab is
 * visible. `setup` returns the step function and what to clean up.
 */
export function useLoop(
  root: RefObject<HTMLElement | null>,
  setup: (
    element: HTMLElement,
    still: boolean
  ) => { step: (time: number, dt: number) => void; stop?: () => void }
) {
  useEffect(() => {
    const element = root.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const { step, stop } = setup(element, still);
    let frame = 0;
    let last = 0;
    const tick = (time: number) => {
      frame = requestAnimationFrame(tick);
      step(time, Math.min((time - last) / 1000, 1 / 30));
      last = time;
    };
    const observer = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame);
      if (entry.isIntersecting) frame = requestAnimationFrame(tick);
    });
    observer.observe(element);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      stop?.();
    };
    // The scene is built once and reads everything else live.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
