"use client";

import { useSyncExternalStore } from "react";
import { CopyButton } from "@/components/code/copy-button";
import { cn } from "@/lib/utils";

const RUNNERS = {
  npm: "npx",
  pnpm: "pnpm dlx",
  yarn: "yarn dlx",
  bun: "bunx --bun",
} as const;
type Manager = keyof typeof RUNNERS;

const KEY = "cursor-gallery:manager";
const listeners = new Set<() => void>();
let chosen: Manager | undefined;

function read(): Manager {
  if (!chosen) {
    chosen = "npm";
    try {
      const saved = localStorage.getItem(KEY);
      if (saved && saved in RUNNERS) chosen = saved as Manager;
    } catch {}
  }
  return chosen;
}

function choose(manager: Manager) {
  chosen = manager;
  listeners.forEach((listener) => listener());
  try {
    localStorage.setItem(KEY, manager);
  } catch {
    // Private windows can refuse storage. It holds until they leave.
  }
}

const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** `shadcn add`, for whichever package manager you use. Asked once per site. */
export function Install({ item }: { item: string }) {
  const manager = useSyncExternalStore(subscribe, read, () => "npm" as const);
  const command = `${RUNNERS[manager]} shadcn@latest add ${item}`;
  return (
    <div className="min-w-0 bg-[#101010] text-white">
      <div className="flex items-center justify-between border-b border-white/10 pl-2">
        <div role="group" aria-label="Package manager" className="flex">
          {(Object.keys(RUNNERS) as Manager[]).map((name) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === manager}
              onClick={() => choose(name)}
              className={cn(
                "h-11 border-b-2 px-3 font-mono text-[13px] -outline-offset-4",
                name === manager
                  ? "border-white font-bold"
                  : "border-transparent text-white/60 hover:text-white"
              )}
            >
              {name}
            </button>
          ))}
        </div>
        <CopyButton text={command} className="shrink-0" />
      </div>
      <code
        tabIndex={0}
        aria-label="Command"
        className="no-scrollbar block overflow-x-auto whitespace-nowrap p-5 font-mono text-[13px] -outline-offset-4"
      >
        {command}
      </code>
    </div>
  );
}
