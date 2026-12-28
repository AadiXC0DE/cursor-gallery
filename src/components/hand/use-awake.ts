import { useEffect, useState, type RefObject } from "react";

type Listener = (awake: boolean) => void;
const listeners = new WeakMap<Element, Listener>();
let observer: IntersectionObserver | undefined;

/**
 * On a phone there is nothing to hover, so drawings move by themselves. Only
 * the ones crossing the middle of the screen do, because forty at once would
 * keep the whole phone busy.
 */
export function useAwake(element: RefObject<Element | null>) {
  const [awake, setAwake] = useState(false);

  useEffect(() => {
    const target = element.current;
    if (!target || !window.matchMedia("(hover: none)").matches) return;
    observer ??= new IntersectionObserver(
      (entries) => {
        for (const { target: seen, isIntersecting } of entries)
          listeners.get(seen)?.(isIntersecting);
      },
      { rootMargin: "-40% 0px -40% 0px" }
    );
    listeners.set(target, setAwake);
    observer.observe(target);
    return () => {
      observer?.unobserve(target);
      listeners.delete(target);
    };
  }, [element]);

  return awake;
}
