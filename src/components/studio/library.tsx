"use client";

import { useDeferredValue, useMemo, useState, type CSSProperties } from "react";
import type { TileCursor } from "@/components/hand/tile";
import { sheetCell, sheetUrl } from "@/lib/sheet";
import { useSettled } from "@/lib/use-settled";
import { cn } from "@/lib/utils";
import { draw, START, type Source } from "./build";
import { Choice } from "./fields";
import { SHAPES } from "./shapes";

export const svgUrl = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const TABS = [
  { id: "art", name: "Gallery" },
  { id: "shape", name: "Shapes" },
  { id: "text", name: "Letters" },
  { id: "image", name: "Yours" },
] as const;

/** About a screenful, which is all the page needs to begin with. */
const FIRST = 48;

const LETTERS = [..."AGKQRSXZ&?!@#*+7"];

/** Everything a pointer can start from, or have stuck on top of it. */
export function Library({
  cursors,
  current,
  extra,
  onPick,
  onFile,
  onRemoveExtra,
}: {
  cursors: TileCursor[];
  current: Source;
  extra: Source | null;
  onPick: (source: Source, onTop: boolean) => void;
  onFile: (file?: File) => void;
  onRemoveExtra: () => void;
}) {
  const [tab, setTab] = useState<Source["kind"]>("art");
  const [target, setTarget] = useState<"main" | "extra">("main");
  const [query, setQuery] = useState("");
  const wanted = useDeferredValue(query.trim().toLowerCase());
  const settled = useSettled();
  const found = useMemo(
    () =>
      cursors
        .map((cursor, at) => ({ ...cursor, at }))
        .filter(({ id, name }) =>
          `${id} ${name}`.toLowerCase().includes(wanted)
        ),
    [cursors, wanted]
  );
  const onTop = target === "extra";
  const chosen = onTop ? extra : current;
  const cell = (active: boolean) =>
    cn(
      "flex aspect-square items-center justify-center bg-muted transition-colors hover:bg-foreground/20",
      active && "relative z-10 ring-[3px] ring-inset ring-foreground"
    );

  return (
    <section
      aria-label="Start from"
      className="flex h-[28rem] min-h-0 min-w-0 flex-col gap-3 p-4 lg:h-auto"
    >
      <Choice
        label="What you are choosing"
        columns="grid-cols-2"
        value={target}
        onChange={setTarget}
        options={[
          { id: "main", name: "The pointer" },
          { id: "extra", name: "One on top" },
        ]}
      />
      <div role="group" aria-label="Source" className="flex gap-4 text-sm">
        {TABS.filter(({ id }) => !onTop || id !== "image").map(
          ({ id, name }) => (
            <button
              key={id}
              type="button"
              aria-pressed={tab === id}
              onClick={() => setTab(id)}
              className={cn(
                "h-11 border-b-2 font-semibold lg:h-9 transition-colors",
                tab === id
                  ? "border-foreground"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              {name}
            </button>
          )
        )}
      </div>

      {tab === "art" && (
        <>
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder={`Search ${cursors.length} cursors`}
            aria-label="Search the gallery"
            className="h-11 w-full shrink-0 border-2 border-foreground/25 bg-transparent px-3 text-sm outline-none focus:border-foreground"
          />
          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain"
            style={
              settled
                ? ({
                    "--sheet": `url("${sheetUrl("all")}")`,
                  } as CSSProperties)
                : undefined
            }
          >
            <div className="grid grid-cols-6 gap-px sm:grid-cols-10 lg:grid-cols-4">
              {(settled ? found : found.slice(0, FIRST)).map(
                ({ id, name, at }) => (
                  <button
                    key={id}
                    type="button"
                    title={name}
                    aria-label={name}
                    aria-pressed={chosen?.kind === "art" && chosen.id === id}
                    onClick={() => onPick({ kind: "art", id }, onTop)}
                    className={cell(chosen?.kind === "art" && chosen.id === id)}
                  >
                    <span
                      className="size-3/5"
                      style={sheetCell(at, cursors.length)}
                    />
                  </button>
                )
              )}
            </div>
            {!found.length && (
              <p className="text-sm leading-relaxed text-muted-foreground">
                No cursor by that name. You could draw it.
              </p>
            )}
          </div>
        </>
      )}

      {tab === "shape" && (
        <div className="grid grid-cols-5 gap-px overflow-y-auto lg:grid-cols-3">
          {SHAPES.map(({ id, name }) => (
            <button
              key={id}
              type="button"
              title={name}
              aria-label={name}
              aria-pressed={chosen?.kind === "shape" && chosen.id === id}
              onClick={() => onPick({ kind: "shape", id }, onTop)}
              className={cell(chosen?.kind === "shape" && chosen.id === id)}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={svgUrl(
                  draw({ ...START, source: { kind: "shape", id } }, {})
                )}
                alt=""
                className="size-3/5"
              />
            </button>
          ))}
        </div>
      )}

      {tab === "text" && (
        <>
          <input
            value={chosen?.kind === "text" ? chosen.text : ""}
            onChange={(event) => {
              const text = [...event.target.value].slice(0, 4).join("");
              if (text) onPick({ kind: "text", text }, onTop);
            }}
            placeholder="Up to four letters"
            aria-label="Letters to use"
            className="h-11 w-full shrink-0 border-2 border-foreground/25 bg-transparent px-3 text-sm outline-none focus:border-foreground"
          />
          <div className="grid grid-cols-8 gap-px overflow-y-auto lg:grid-cols-4">
            {LETTERS.map((text) => (
              <button
                key={text}
                type="button"
                aria-pressed={chosen?.kind === "text" && chosen.text === text}
                onClick={() => onPick({ kind: "text", text }, onTop)}
                className={cn(
                  cell(chosen?.kind === "text" && chosen.text === text),
                  "text-2xl font-black"
                )}
              >
                {text}
              </button>
            ))}
          </div>
        </>
      )}

      {tab === "image" && !onTop && (
        <label className="relative flex min-h-40 flex-1 flex-col items-center justify-center gap-2 border-2 border-dashed border-foreground/30 p-5 text-center text-sm focus-within:border-foreground hover:border-foreground">
          <span className="font-bold">Open an image, or drop one here</span>
          <span className="text-muted-foreground">
            It stays in this tab. Transparent PNGs and SVGs work best.
          </span>
          <input
            type="file"
            accept="image/*"
            className="absolute inset-0 cursor-pointer opacity-0"
            onChange={(event) => {
              onFile(event.target.files?.[0]);
              // So that the same file can be chosen again.
              event.target.value = "";
            }}
          />
        </label>
      )}

      {onTop && extra && (
        <button
          type="button"
          className="link shrink-0 self-start text-sm"
          onClick={onRemoveExtra}
        >
          Take it off
        </button>
      )}
    </section>
  );
}
