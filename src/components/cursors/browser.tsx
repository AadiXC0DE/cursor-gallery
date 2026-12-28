"use client";

import { Shuffle } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Tile, type TileCursor } from "@/components/hand/tile";
import { surprise } from "@/lib/hand";
import { spread } from "@/lib/spread";
import { cn } from "@/lib/utils";

interface Entry extends TileCursor {
  about: string;
  tags: string[];
}

/** Filters that are about how a cursor works rather than what it shows. */
const FIRST = ["pointing", "minimal", "pixel", "hands"];

export function Browser({ cursors }: { cursors: Entry[] }) {
  const [query, setQuery] = useState("");
  const [tag, setTag] = useState<string | null>(null);

  const tags = useMemo(() => {
    const counts = new Map<string, number>();
    for (const cursor of cursors)
      for (const name of cursor.tags)
        counts.set(name, (counts.get(name) ?? 0) + 1);
    return [...counts]
      .filter(([, count]) => count >= 4)
      .sort(
        ([a, x], [b, y]) =>
          Number(FIRST.includes(b)) - Number(FIRST.includes(a)) || y - x
      )
      .map(([name]) => name);
  }, [cursors]);

  // Filters live in the address, so a filtered view can be shared.
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const timer = setTimeout(() => {
      setQuery(params.get("q") ?? "");
      setTag(params.get("tag"));
    });
    return () => clearTimeout(timer);
  }, []);
  const remember = (nextQuery: string, nextTag: string | null) => {
    setQuery(nextQuery);
    setTag(nextTag);
    const params = new URLSearchParams();
    if (nextQuery) params.set("q", nextQuery);
    if (nextTag) params.set("tag", nextTag);
    window.history.replaceState(null, "", params.size ? `?${params}` : "?");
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
            onChange={(event) => remember(event.target.value, tag)}
            aria-label="Filter cursors"
            placeholder="Filter"
            className="h-14 w-28 shrink-0 bg-transparent text-base outline-none placeholder:text-muted-foreground focus-visible:outline-none sm:w-48"
          />
          <div
            role="group"
            aria-label="Tags"
            className="no-scrollbar flex items-center gap-1 overflow-x-auto"
          >
            {[null, ...tags].map((name) => (
              <button
                key={name ?? "all"}
                type="button"
                aria-pressed={tag === name}
                onClick={() => remember(query, name)}
                className={cn(
                  "h-9 shrink-0 px-3.5 text-sm font-semibold first-letter:uppercase",
                  tag === name
                    ? "bg-foreground text-background"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                {name ?? "all"}
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => void surprise()}
            className="ml-auto hidden shrink-0 items-center gap-2 text-sm font-semibold hover:underline hover:underline-offset-4 pointer-fine:flex"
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
          <button
            type="button"
            className="btn-line"
            onClick={() => remember("", null)}
          >
            Show all {cursors.length}
          </button>
        </div>
      )}
    </>
  );
}
