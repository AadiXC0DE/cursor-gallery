import { useEffect, type RefObject } from "react";

/**
 * Calls `step` every frame while the element is on screen and the tab is
 * visible. `setup` returns the step function and what to clean up. A step that
 * returns true has nothing left to do: the loop stops until `wake` is called.
 */
export function useLoop(
  root: RefObject<HTMLElement | null>,
  setup: (
    element: HTMLElement,
    still: boolean,
    wake: () => void
  ) => { step: (time: number, dt: number) => boolean | void; stop?: () => void }
) {
  useEffect(() => {
    const element = root.current!;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let frame = 0;
    let last = 0;
    let seen = false;
    const wake = () => {
      if (frame || !seen || document.hidden) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const rest = () => {
      cancelAnimationFrame(frame);
      frame = 0;
    };
    const { step, stop } = setup(element, still, wake);
    function tick(time: number) {
      const dt = Math.min(Math.max(time - last, 0) / 1000, 1 / 30);
      last = time;
      frame = step(time, dt) ? 0 : requestAnimationFrame(tick);
    }
    const observer = new IntersectionObserver((entries) => {
      // A busy page hands over several at once, and the last one is true.
      seen = entries.at(-1)!.isIntersecting;
      if (seen) wake();
      else rest();
    });
    const turn = () => (document.hidden ? rest() : wake());
    observer.observe(element);
    document.addEventListener("visibilitychange", turn);
    return () => {
      rest();
      observer.disconnect();
      document.removeEventListener("visibilitychange", turn);
      stop?.();
    };
    // The scene is built once and reads everything else live.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
