import { useEffect, useState } from "react";

/** True once the page has loaded and the browser has a moment to spare. */
export function useSettled() {
  const [settled, setSettled] = useState(false);
  useEffect(() => {
    let idle = 0;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const go = () => setSettled(true);
    const wait = () => {
      // Safari has no idle callback.
      if ("requestIdleCallback" in window)
        idle = window.requestIdleCallback(go, { timeout: 1500 });
      else timer = setTimeout(go, 200);
    };
    if (document.readyState === "complete") wait();
    else window.addEventListener("load", wait, { once: true });
    return () => {
      window.removeEventListener("load", wait);
      if (idle) window.cancelIdleCallback(idle);
      clearTimeout(timer);
    };
  }, []);
  return settled;
}
