"use client";

import { useState } from "react";

export function CopyKeyword({ name, use }: { name: string; use: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      style={{ cursor: name }}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(`cursor: ${name};`);
          setCopied(true);
          setTimeout(() => setCopied(false), 1500);
        } catch {
          // The clipboard can be blocked; the name is right there to type.
        }
      }}
      className="flex min-h-32 flex-col items-start gap-2 bg-background p-5 text-left transition-colors hover:bg-foreground hover:text-background"
    >
      <span className="font-mono text-base font-semibold" aria-live="polite">
        {copied ? "Copied" : name}
      </span>
      <span className="text-sm leading-relaxed opacity-75">{use}</span>
    </button>
  );
}
