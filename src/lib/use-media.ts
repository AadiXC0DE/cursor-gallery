import { useCallback, useSyncExternalStore } from "react";

/** Whether a media query matches. Always false until the page is running. */
export function useMedia(query: string) {
  const subscribe = useCallback(
    (tell: () => void) => {
      const list = window.matchMedia(query);
      list.addEventListener("change", tell);
      return () => list.removeEventListener("change", tell);
    },
    [query]
  );
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false
  );
}

/** Something that can wear a cursor. */
export const FINE_POINTER = "(any-hover: hover) and (any-pointer: fine)";
