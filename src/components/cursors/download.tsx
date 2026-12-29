"use client";

import { SystemDownload } from "@/components/packs/download";

/** Makes the cursor for someone's desktop in the browser and saves it. */
export function DownloadCursor({
  id,
  animated,
  className,
}: {
  id: string;
  animated: boolean;
  className?: string;
}) {
  const labels = {
    windows: `Windows .${animated ? "ani" : "cur"}`,
    linux: "Linux theme",
    mac: "Mac .cape",
  };
  return (
    <SystemDownload
      tone={className}
      className="w-60 max-w-full"
      label={(system) => labels[system]}
      run={async (system) => {
        const { saveCursor } = await import("@/lib/download");
        await saveCursor(system, id);
      }}
    />
  );
}
