"use client";

import { useEffect, useRef, type RefObject } from "react";

/**
 * Runs a Cursor Gallery effect for as long as it is mounted.
 *
 *   <CursorEffect effect={silk} options={{ width: 20 }} />
 *
 * It covers the page by default. Pass `within` to keep it inside one element.
 */
export function CursorEffect<Options extends object>({
  effect,
  options,
  within,
}: {
  effect: (options?: Options & { target?: HTMLElement }) => () => void;
  options?: Options;
  within?: RefObject<HTMLElement | null>;
}) {
  // Restart only when a value changes, not when a new object is passed.
  const key = JSON.stringify(options ?? {});
  const latest = useRef(options);

  useEffect(() => {
    latest.current = options;
  });
  useEffect(
    () =>
      effect({
        ...(latest.current as Options),
        target: within?.current ?? undefined,
      }),
    [effect, key, within]
  );
  return null;
}
