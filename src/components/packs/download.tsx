"use client";

import { useState } from "react";
import type { Role } from "@/lib/art/roles";
import { cn } from "@/lib/utils";

/** Builds the Windows zip in the browser, in whatever colours are chosen. */
export function DownloadPack({
  file,
  name,
  art,
  colors = [],
  className,
}: {
  /** Name of the zip, without the extension. */
  file: string;
  name: string;
  art: Partial<Record<Role, string>>;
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
          const zip = await packZip({ name, art }, colors, (done, total) =>
            setProgress(Math.round((done / total) * 100))
          );
          save(`${file}.zip`, zip, "application/zip");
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
