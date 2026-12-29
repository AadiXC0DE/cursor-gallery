"use client";

import { Shuffle } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Tile, type TileCursor } from "@/components/hand/tile";
import { TAGS } from "@/content/tags";
import { surprise } from "@/lib/hand";
import { spread } from "@/lib/spread";
import { cn } from "@/lib/utils";

interface Entry extends TileCursor {
  about: string;
  tags: string[];
}

/** The gallery. Every tag has its own page, so the filters are real links. */
export function Browser({ cursors, tag }: { cursors: Entry[]; tag?: string }) {
  const [query, setQuery] = useState("");

  // The search is in the address, so a result can be shared.
  useEffect(() => {
    const saved = new URLSearchParams(window.location.search).get("q");
    if (!saved) return;
    const timer = setTimeout(() => setQuery(saved));
    return () => clearTimeout(timer);
  }, []);
  const search = (next: string) => {
    setQuery(next);
    window.history.replaceState(
      null,
      "",
      next ? `?q=${encodeURIComponent(next)}` : window.location.pathname
    );
  };

  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean);
    return spread(
      cursors.filter((cursor) => {
        if (tag && !cursor.tags.includes(tag)) return false;
        const text =
          `${cursor.name} ${cursor.about} ${cursor.tags.join(" ")}`.toLowerCase();
        return words.every((word) => text.includes(word));
      })
    );
  }, [cursors, query, tag]);

  return (
    <>
      <div className="sticky top-16 z-30 border-y border-border bg-background">
        <div className="shell flex items-stretch gap-6">
          <input
            type="search"
            value={query}
            onChange={(event) => search(event.target.value)}
            aria-label="Filter cursors"
            placeholder="Filter"
            className="h-14 w-24 shrink-0 bg-transparent text-base outline-none placeholder:text-muted-foreground focus-visible:outline-none sm:w-40"
          />
          <nav
            aria-label="Kinds of cursor"
            className="no-scrollbar flex items-center gap-1 overflow-x-auto"
          >
            {[undefined, ...Object.keys(TAGS)].map((name) => (
              <Link
                key={name ?? "all"}
                href={name ? `/cursors/tag/${name}` : "/cursors"}
                scroll={false}
                aria-current={tag === name ? "page" : undefined}
                className={cn(
                  "flex h-11 shrink-0 items-center px-3.5 text-sm font-semibold capitalize",
                  tag === name
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {name ?? "all"}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => void surprise()}
            className="ml-auto hidden shrink-0 items-center gap-2 text-sm font-semibold hover:underline hover:underline-offset-4 pointer-fine:sm:flex"
          >
            <Shuffle className="size-4" aria-hidden="true" />
            Surprise me
          </button>
        </div>
      </div>
      {shown.length ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
          {shown.map((cursor) => (
            <Tile key={cursor.id} cursor={cursor} />
          ))}
        </div>
      ) : (
        <div className="shell flex flex-col items-start gap-5 py-24">
          <p className="display text-4xl">No such cursor</p>
          <button type="button" className="btn-line" onClick={() => search("")}>
            Clear the filter
          </button>
        </div>
      )}
    </>
  );
}
