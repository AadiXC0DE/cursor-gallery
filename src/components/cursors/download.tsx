"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Makes the Windows cursor in the browser and saves it. */
export function DownloadCursor({
  id,
  animated,
  className,
}: {
  id: string;
  animated: boolean;
  className?: string;
}) {
  const [state, setState] = useState<"idle" | "busy" | "failed">("idle");
  return (
    <button
      type="button"
      disabled={state === "busy"}
      className={cn("btn", className)}
      onClick={async () => {
        setState("busy");
        try {
          const { fetchArt, save, windowsCursor } =
            await import("@/lib/download");
          const { type, bytes } = await windowsCursor(await fetchArt(id));
          save(`${id}.${type}`, bytes, "application/octet-stream");
          setState("idle");
        } catch {
          setState("failed");
        }
      }}
    >
      <span aria-live="polite">
        {state === "busy"
          ? "Drawing…"
          : state === "failed"
            ? "Try again"
            : `Windows .${animated ? "ani" : "cur"}`}
      </span>
    </button>
  );
}
