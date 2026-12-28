"use client";

import { useState } from "react";
import type { PackSummary } from "@/components/packs/specimen";
import { cn } from "@/lib/utils";

/** Builds the Windows zip in the browser, in whatever colours are chosen. */
export function DownloadPack({
  pack,
  colors = [],
  className,
}: {
  pack: PackSummary;
  colors?: [string, string][];
  className?: string;
}) {
  const [progress, setProgress] = useState<number | null>(null);
  const [failed, setFailed] = useState(false);
  return (
    <button
      type="button"
      disabled={progress !== null}
      className={cn("btn min-w-52", className)}
      onClick={async () => {
        setFailed(false);
        setProgress(0);
        try {
          const { packZip, save } = await import("@/lib/download");
          const zip = await packZip(pack, colors, (done, total) =>
            setProgress(Math.round((done / total) * 100))
          );
          save(`${pack.id}-cursors.zip`, zip, "application/zip");
        } catch {
          setFailed(true);
        }
        setProgress(null);
      }}
    >
      <span aria-live="polite">
        {failed
          ? "Try again"
          : progress === null
            ? "Get it for Windows"
            : `Drawing ${progress}%`}
      </span>
    </button>
  );
}
