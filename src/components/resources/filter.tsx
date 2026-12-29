"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";

const EMPTY = { q: "", type: "", licence: "", script: "", platform: "" };
type Query = typeof EMPTY;

const CHOICES: [
  key: Exclude<keyof Query, "q">,
  label: string,
  any: string,
  options: [value: string, label: string][],
][] = [
  [
    "type",
    "Type",
    "Every type",
    [
      ["library", "Libraries"],
      ["effect", "Effects"],
      ["theme", "Desktop themes"],
      ["tool", "Tools"],
      ["read", "Reading"],
      ["inspiration", "Sites"],
    ],
  ],
  [
    "licence",
    "Licence",
    "Any licence",
    [
      ["open", "Open source"],
      ["other", "Other stated terms"],
      ["closed", "Proprietary"],
      ["unknown", "Not stated"],
    ],
  ],
  [
    "script",
    "JavaScript",
    "JS or not",
    [
      ["yes", "Needs JavaScript"],
      ["no", "No JavaScript"],
    ],
  ],
  [
    "platform",
    "Platform",
    "Every platform",
    [
      ["web", "Web"],
      ["windows", "Windows"],
      ["macos", "macOS"],
      ["linux", "Linux"],
    ],
  ],
];

const FIELD =
  "h-12 w-full min-w-0 border-2 border-foreground bg-background px-3 text-base font-semibold text-foreground md:text-sm";

/** Shows what fits and hides the rest. Returns how many are left. */
function sift(root: HTMLElement, query: Query) {
  const words = query.q.toLowerCase().split(/\s+/).filter(Boolean);
  let count = 0;
  for (const section of root.querySelectorAll<HTMLElement>("[data-kind]")) {
    let here = 0;
    for (const item of section.querySelectorAll<HTMLElement>("[data-find]")) {
      const { find = "", licence, script, platforms = "" } = item.dataset;
      const fits =
        (!query.type || section.dataset.kind === query.type) &&
        (!query.licence || licence === query.licence) &&
        (!query.script || script === query.script) &&
        (!query.platform || platforms.split(" ").includes(query.platform)) &&
        words.every((word) => find.includes(word));
      item.hidden = !fits;
      if (fits) here++;
    }
    section.hidden = !here;
    count += here;
  }
  root.toggleAttribute("data-filtered", isActive(query));
  return count;
}

const isActive = (query: Query) =>
  Object.values(query).some((value) => value.trim());

/**
 * Hides what doesn't match. The list itself is plain HTML from the server, so
 * without JavaScript it is all there and only this bar is missing.
 */
export function Filter({
  total,
  children,
}: {
  total: number;
  children: ReactNode;
}) {
  const list = useRef<HTMLDivElement>(null);
  const [query, setQuery] = useState<Query>(EMPTY);
  const [shown, setShown] = useState(total);
  const active = isActive(query);

  // A filtered list can be bookmarked and shared.
  useEffect(() => {
    const read = () => {
      const params = new URLSearchParams(window.location.search);
      const next = Object.fromEntries(
        Object.keys(EMPTY).map((key) => [key, params.get(key) ?? ""])
      ) as Query;
      // An old or mistyped link shouldn't end in an empty page.
      for (const [key, , , options] of CHOICES)
        if (!options.some(([value]) => value === next[key])) next[key] = "";
      setQuery(next);
      setShown(sift(list.current!, next));
    };
    // The links above the list lead to kinds that a filter may have hidden.
    const jump = () => {
      const { hash, pathname } = window.location;
      const target = hash && document.getElementById(hash.slice(1));
      if (!target || !target.hidden || !list.current!.contains(target)) return;
      setQuery(EMPTY);
      setShown(sift(list.current!, EMPTY));
      window.history.replaceState(window.history.state, "", pathname + hash);
      target.scrollIntoView({ block: "start", behavior: "instant" });
    };
    read();
    jump();
    window.addEventListener("popstate", read);
    window.addEventListener("hashchange", jump);
    return () => {
      window.removeEventListener("popstate", read);
      window.removeEventListener("hashchange", jump);
    };
  }, []);

  const change = (changes: Partial<Query>) => {
    const root = list.current!;
    const next = { ...query, ...changes };
    setQuery(next);
    setShown(sift(root, next));
    const params = new URLSearchParams(
      Object.entries(next).filter(([, value]) => value.trim())
    ).toString();
    window.history.replaceState(
      window.history.state,
      "",
      window.location.pathname + (params ? `?${params}` : "")
    );
    // The list just got shorter, so don't leave people below it.
    if (root.getBoundingClientRect().top < 0)
      root.scrollIntoView({ block: "start", behavior: "instant" });
  };

  return (
    <>
      <noscript>
        <style>{`[data-filter]{display:none}`}</style>
      </noscript>
      <form
        data-filter
        role="search"
        aria-label="Filter the links"
        onSubmit={(event) => event.preventDefault()}
        className="z-30 border-y-2 border-foreground bg-background md:sticky md:top-16"
      >
        <div className="shell grid grid-cols-2 items-center gap-3 py-4 md:grid-cols-[1.6fr_repeat(4,1fr)_auto]">
          <input
            type="search"
            name="q"
            value={query.q}
            onChange={(event) => change({ q: event.target.value })}
            placeholder={`Search ${total} links`}
            aria-label="Search the links"
            autoComplete="off"
            className={`${FIELD} col-span-2 placeholder:text-muted-foreground md:col-span-1`}
          />
          {CHOICES.map(([key, label, any, options]) => (
            <select
              key={key}
              name={key}
              aria-label={label}
              value={query[key]}
              onChange={(event) => change({ [key]: event.target.value })}
              className={FIELD}
            >
              <option value="">{any}</option>
              {options.map(([value, text]) => (
                <option key={value} value={value}>
                  {text}
                </option>
              ))}
            </select>
          ))}
          <div className="col-span-2 flex min-h-6 items-center justify-between gap-4 text-sm font-semibold md:col-span-1 md:w-32 md:flex-col md:items-end md:justify-center md:gap-0">
            <p aria-live="polite" className="tabular-nums">
              {active ? `${shown} of ${total}` : `${total} links`}
            </p>
            {active && (
              <button
                type="button"
                onClick={() => change(EMPTY)}
                className="link py-0.5"
              >
                Clear
              </button>
            )}
          </div>
        </div>
      </form>
      <div ref={list} className="group/list scroll-mt-12">
        {children}
        {!shown && (
          <div className="shell flex flex-col items-start gap-6 py-24">
            <p className="display text-4xl md:text-6xl">Nothing like that</p>
            <button type="button" onClick={() => change(EMPTY)} className="btn">
              Show all {total}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
