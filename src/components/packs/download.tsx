"use client";

import { ChevronDown } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import type { Role } from "@/lib/art/roles";
import type { System } from "@/lib/download";
import { cn } from "@/lib/utils";

export const SYSTEMS: Record<System, string> = {
  windows: "Windows",
  linux: "Linux",
  mac: "Mac",
};

/** What someone needs to know before the file lands in their downloads. */
const NOTES: Partial<Record<System, { text: string; link: string }>> = {
  linux: { text: "Unpacks into ~/.icons.", link: "Steps" },
  mac: { text: "Opens in Mousecape, a free app.", link: "Steps" },
};

// One choice for the whole page, so every download button agrees.
let chosen: System | undefined;
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};
const choose = (system: System) => {
  chosen = system;
  listeners.forEach((listener) => listener());
};

/** Phones and tablets can't use any of these, so they see the default. */
function detect(): System {
  const { userAgent, maxTouchPoints } = navigator;
  if (/Android|CrOS/.test(userAgent)) return "windows";
  // An iPad says it is a Mac, but no Mac has a touch screen.
  if (/Macintosh/.test(userAgent) && maxTouchPoints < 2) return "mac";
  return /Linux|X11/.test(userAgent) ? "linux" : "windows";
}
const current = () => (chosen ??= detect());

/**
 * A download button with the system it is for alongside. Starts on the
 * visitor's own, and the other two are always one choice away.
 */
export function SystemDownload({
  label,
  run,
  tone,
  className,
}: {
  label: (system: System) => string;
  /** Makes and saves the file, reporting what to show meanwhile. */
  run: (system: System, report: (text: string) => void) => Promise<void>;
  /** Button colours for a coloured ground, such as btn-ink. */
  tone?: string;
  className?: string;
}) {
  const system = useSyncExternalStore<System>(
    subscribe,
    current,
    () => "windows"
  );
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const note = NOTES[system];
  return (
    <div className={cn("flex min-w-0 flex-col gap-2", className)}>
      <div className="flex gap-0.5">
        <button
          type="button"
          disabled={busy !== null}
          className={cn("btn min-w-0 flex-1 px-5 tabular-nums", tone)}
          onClick={async () => {
            setFailed(false);
            setBusy("Drawing…");
            try {
              await run(system, setBusy);
            } catch {
              setFailed(true);
            }
            setBusy(null);
          }}
        >
          <span aria-live="polite">
            {busy ?? (failed ? "Try again" : label(system))}
          </span>
        </button>
        <span
          className={cn(
            "btn relative w-12 px-0 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2",
            tone
          )}
        >
          <ChevronDown className="size-4" aria-hidden="true" />
          <select
            aria-label="Download for"
            title="Windows, Linux or Mac"
            value={system}
            disabled={busy !== null}
            onChange={(event) => {
              setFailed(false);
              choose(event.target.value as System);
            }}
            className="absolute inset-0 size-full cursor-pointer appearance-none bg-white text-base text-black opacity-0"
          >
            {Object.entries(SYSTEMS).map(([id, name]) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </span>
      </div>
      {note && (
        <p className="text-sm leading-snug">
          {note.text}{" "}
          <Link href={`/use/${system}`} className="link">
            {note.link}
          </Link>
        </p>
      )}
    </div>
  );
}

/** Builds a pack in the browser, in whatever colours are chosen. */
export function DownloadPack({
  file,
  name,
  art,
  colors = [],
  className,
}: {
  /** Name of the download, without the extension. */
  file: string;
  name: string;
  art: Partial<Record<Role, string>>;
  colors?: [string, string][];
  className?: string;
}) {
  return (
    <SystemDownload
      className={cn("w-72 max-w-full", className)}
      label={(system) => `Get it for ${SYSTEMS[system]}`}
      run={async (system, report) => {
        const { savePack } = await import("@/lib/download");
        await savePack(system, file, { name, art }, colors, (done, total) =>
          report(`Drawing ${Math.round((done / total) * 100)}%`)
        );
      }}
    />
  );
}
