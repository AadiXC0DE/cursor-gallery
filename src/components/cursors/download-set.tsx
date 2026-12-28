"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** Zips several cursors as Windows files. */
export function DownloadSet({
  file,
  ids,
  className,
}: {
  file: string;
  ids: string[];
  className?: string;
}) {
  const [label, setLabel] = useState("Get them all for Windows");
  const [busy, setBusy] = useState(false);
  return (
    <button
      type="button"
      disabled={busy}
      className={cn("btn min-w-72", className)}
      onClick={async () => {
        setBusy(true);
        try {
          const { cursorZip, save } = await import("@/lib/download");
          const zip = await cursorZip(ids, (done) =>
            setLabel(`Drawing ${done} of ${ids.length}`)
          );
          save(`${file}.zip`, zip, "application/zip");
          setLabel("Get them all for Windows");
        } catch {
          setLabel("Try again");
        }
        setBusy(false);
      }}
    >
      <span aria-live="polite">{label}</span>
    </button>
  );
}
