"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { CopyButton } from "@/components/code/copy-button";
import type { TileCursor } from "@/components/hand/tile";
import { GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";

/** Choose a cursor and copy its code without leaving the guide. */
export function SnippetPicker({ cursors }: { cursors: TileCursor[] }) {
  const [id, setId] = useState(cursors[0].id);
  const [code, setCode] = useState("");
  const current = cursors.find((cursor) => cursor.id === id)!;

  useEffect(() => {
    let live = true;
    fetch(`/snippet/${id}.txt`)
      .then((response) => response.text())
      .then((text) => live && setCode(text))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [id]);

  return (
    <div className="flex flex-col">
      <div
        role="group"
        aria-label="Cursor"
        className="grid grid-cols-6 sm:grid-cols-12"
      >
        {cursors.map((cursor) => (
          <button
            key={cursor.id}
            type="button"
            title={cursor.name}
            aria-label={cursor.name}
            aria-pressed={cursor.id === id}
            onClick={() => setId(cursor.id)}
            className={cn(
              "flex aspect-square items-center justify-center",
              cursor.id === id &&
                "relative z-10 outline-4 -outline-offset-4 outline-black"
            )}
            style={{ background: GROUNDS[cursor.ground] }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/art/${cursor.id}.svg`} alt="" className="w-3/5" />
          </button>
        ))}
      </div>
      <div className="flex items-center justify-between bg-[#101010] pl-5 text-white">
        <span className="font-mono text-xs text-white/60">{id}.html</span>
        <CopyButton text={code} label={`Copy ${current.name}`} />
      </div>
      <pre
        tabIndex={0}
        aria-label="Code"
        className="h-56 overflow-auto border-t border-white/10 bg-[#101010] p-5 font-mono text-[13px] leading-relaxed text-white/80"
      >
        {code}
      </pre>
      <p className="pt-4 text-sm text-muted-foreground">
        These are twelve of them.{" "}
        <Link href="/cursors" className="link text-foreground">
          See the rest
        </Link>
        , and use the HTML tab on any page.
      </p>
    </div>
  );
}
