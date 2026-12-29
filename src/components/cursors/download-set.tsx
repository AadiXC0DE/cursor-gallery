"use client";

import { SystemDownload, SYSTEMS } from "@/components/packs/download";

/** Packs several cursors into one download. */
export function DownloadSet({
  file,
  ids,
  className,
}: {
  file: string;
  ids: string[];
  className?: string;
}) {
  return (
    <SystemDownload
      tone={className}
      className="w-88 max-w-full"
      label={(system) => `Get them all for ${SYSTEMS[system]}`}
      run={async (system, report) => {
        const { saveCursors } = await import("@/lib/download");
        await saveCursors(system, file, ids, (done) =>
          report(`Drawing ${done} of ${ids.length}`)
        );
      }}
    />
  );
}
