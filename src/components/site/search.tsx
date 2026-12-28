"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { Search as SearchIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import type { SearchEntry } from "@/app/search.json/route";
import { cn } from "@/lib/utils";

let request: Promise<SearchEntry[]> | undefined;
const loadEntries = () =>
  (request ??= fetch("/search.json").then((response) => response.json()));

const score = (entry: SearchEntry, query: string) => {
  const name = entry.name.toLowerCase();
  if (name.startsWith(query)) return 4;
  if (name.split(/[\s-]/).some((word) => word.startsWith(query))) return 3;
  if (name.includes(query)) return 2;
  const words = entry.words.toLowerCase();
  return query.split(/\s+/).every((part) => (name + " " + words).includes(part))
    ? 1
    : 0;
};

export function Search({ className }: { className?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [entries, setEntries] = useState<SearchEntry[]>([]);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    // The header renders one search for wide screens and one for narrow.
    const onKey = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        // Only the one on screen answers.
        if (!trigger.current?.getClientRects().length) return;
        event.preventDefault();
        setOpen((value) => !value);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  useEffect(() => {
    if (open) loadEntries().then(setEntries);
  }, [open]);

  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle)
      return [
        ...entries.filter(({ group }) => group === "Packs").slice(0, 4),
        ...entries.filter(({ group }) => group === "Pages"),
      ];
    return entries
      .map((entry) => ({ entry, value: score(entry, needle) }))
      .filter(({ value }) => value > 0)
      .sort((a, b) => b.value - a.value)
      .slice(0, 24)
      .map(({ entry }) => entry);
  }, [entries, query]);

  const go = (entry?: SearchEntry) => {
    if (!entry) return;
    setOpen(false);
    router.push(entry.href);
  };

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setQuery("");
        setActive(0);
      }}
    >
      <Dialog.Trigger
        ref={trigger}
        className={className}
        title="Search (Ctrl K)"
      >
        <SearchIcon className="size-[1.05rem]" aria-hidden="true" />
        <span className="sr-only">Search</span>
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/60" />
        <Dialog.Content
          aria-describedby={undefined}
          className="fixed left-1/2 top-[12vh] z-50 w-[min(40rem,calc(100vw-2rem))] -translate-x-1/2 bg-background shadow-2xl ring-1 ring-border"
        >
          <Dialog.Title className="sr-only">Search the gallery</Dialog.Title>
          <input
            autoFocus
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              const step =
                event.key === "ArrowDown"
                  ? 1
                  : event.key === "ArrowUp"
                    ? -1
                    : 0;
              if (step && results.length) {
                event.preventDefault();
                const next = (active + step + results.length) % results.length;
                setActive(next);
                list.current?.children[next]?.scrollIntoView({
                  block: "nearest",
                });
              }
              if (event.key === "Enter") go(results[active]);
            }}
            role="combobox"
            aria-expanded="true"
            aria-controls="search-results"
            aria-activedescendant={
              results[active] ? `search-${active}` : undefined
            }
            aria-label="Search the gallery"
            placeholder="Duck, trail, pixel, resize…"
            className="h-16 w-full bg-transparent px-5 text-lg outline-none placeholder:text-muted-foreground"
          />
          <ul
            ref={list}
            id="search-results"
            role="listbox"
            aria-label="Results"
            className="max-h-[50vh] overflow-y-auto border-t border-border py-2"
          >
            {results.map((entry, i) => (
              <li
                key={entry.href}
                id={`search-${i}`}
                role="option"
                aria-selected={i === active}
                onPointerMove={() => setActive(i)}
                onClick={() => go(entry)}
                className={cn(
                  "flex h-12 items-center gap-4 px-5",
                  i === active && "bg-muted"
                )}
              >
                <span className="flex size-7 items-center justify-center">
                  {entry.image && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={entry.image} alt="" className="size-7" />
                  )}
                </span>
                <span className="truncate font-semibold">{entry.name}</span>
                <span className="ml-auto text-sm text-muted-foreground">
                  {entry.group}
                </span>
              </li>
            ))}
            {!!entries.length && !results.length && (
              <li className="px-5 py-8 text-muted-foreground">
                Nothing called “{query}”. Try an object, a colour or a feeling.
              </li>
            )}
          </ul>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
