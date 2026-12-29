"use client";

import { Dices, Redo2, Undo2 } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { TileCursor } from "@/components/hand/tile";
import { pngUrl } from "@/lib/recolor";
import { FINE_POINTER, useMedia } from "@/lib/use-media";
import {
  clean,
  draw,
  hotspotOf,
  pack,
  pixelHotspot,
  unpack,
  type Arts,
  type Design,
  type Source,
} from "./build";
import { useDesign } from "./history";
import { Inspector } from "./inspector";
import { Library, svgUrl } from "./library";
import { FPS, frameCount } from "./motion";
import { Stage } from "./stage";
import { surprise, surpriseSource } from "./surprise";
import { TryPage } from "./try-page";

const KEY = "cursor-gallery:studio";

/** Files are made when someone asks for one, so that code waits until then. */
const files = () => import("@/lib/download");

const readFile = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

const cssFor = (design: Design, url: string) =>
  `url("${url}") ${pixelHotspot(design).join(" ")}, auto`;

export function Studio({ cursors }: { cursors: TileCursor[] }) {
  const { design, canUndo, canRedo, change, load, undo, redo } = useDesign();
  const [arts, setArts] = useState<Arts>({});
  const [ready, setReady] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const known = useRef<Arts>({});
  const request = useRef(0);

  /** Fetches the drawings a design needs, once each. */
  const gather = useCallback(async (...sources: (Source | undefined)[]) => {
    for (const source of sources) {
      if (source?.kind !== "art" || known.current[source.id]) continue;
      const url = `/art/${source.id}.art.json`;
      let response = await fetch(url);
      if (!response.ok) response = await fetch(url);
      if (!response.ok) throw new Error(`No drawing called ${source.id}`);
      const text = await response.text();
      known.current = { ...known.current, [source.id]: text };
    }
    setArts(known.current);
    return known.current;
  }, []);

  // A link wins over whatever was here last time.
  useEffect(() => {
    const open = async (event?: Event) => {
      let saved = location.hash ? unpack(location.hash.slice(1)) : null;
      // Any other # on the page, like the skip link, is not a design.
      if (event && !saved) return;
      try {
        const stored = localStorage.getItem(KEY);
        if (!saved && stored) saved = clean(JSON.parse(stored));
      } catch {
        // Nothing saved, or nothing we can read. Start clean.
      }
      if (saved) {
        load(saved);
        await gather(saved.source, saved.extra?.source).catch(() =>
          setNote("One of the drawings in that design has gone missing.")
        );
      }
      setReady(true);
    };
    const timer = setTimeout(() => void open());
    window.addEventListener("hashchange", open);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("hashchange", open);
    };
  }, [gather, load]);

  useEffect(() => {
    if (!ready) return;
    const timer = setTimeout(() => {
      try {
        localStorage.setItem(KEY, JSON.stringify(design));
      } catch {
        // Full or refused. The exports still work.
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [design, ready]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!event.ctrlKey && !event.metaKey) return;
      const typing = (event.target as Element).closest(
        "textarea, input:not([type=range], [type=color], [type=checkbox])"
      );
      const key = event.key.toLowerCase();
      if (typing || (key !== "z" && key !== "y")) return;
      event.preventDefault();
      if (key === "y" || event.shiftKey) redo();
      else undo();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const image = useMemo(
    () => svgUrl(draw(design, arts, { size: 640, moving: true })),
    [design, arts]
  );

  // The page wears the real thing. CSS cursors can't move, so we change them.
  // A finger can't wear a cursor, so a phone skips the work.
  const fine = useMedia(FINE_POINTER);
  useEffect(() => {
    if (!fine) return;
    let current = true;
    let ticker: ReturnType<typeof setInterval>;
    const wear = (value: string) =>
      root.current?.style.setProperty("--made", value);
    const timer = setTimeout(async () => {
      try {
        const count = reduced() ? 1 : frameCount(design.motion, design.speed);
        const list: string[] = [];
        for (let i = 0; i < count; i++) {
          const at = count > 1 ? i / count : undefined;
          const [one, two] = await Promise.all(
            [1, 2].map((scale) => {
              const size = design.size * scale;
              return pngUrl(draw(design, arts, { size, at }), size);
            })
          );
          if (!current) return;
          list.push(
            `image-set(url("${one}") 1x, url("${two}") 2x) ${pixelHotspot(design).join(" ")}, auto`
          );
          if (!i) wear(list[0]);
        }
        let step = 0;
        if (count > 1)
          ticker = setInterval(
            () => wear(list[++step % list.length]),
            1000 / FPS
          );
      } catch {
        if (current) setNote("That image could not be drawn. Try another.");
      }
    }, 80);
    return () => {
      current = false;
      clearTimeout(timer);
      clearInterval(ticker);
    };
  }, [fine, design, arts]);

  const attempt = async (work: () => Promise<string | void>) => {
    setBusy(true);
    try {
      setNote((await work()) ?? "");
    } catch {
      setNote("That did not work. Try once more.");
    }
    setBusy(false);
  };

  const pick = (source: Source, onTop: boolean) => {
    const mine = ++request.current;
    return attempt(async () => {
      const found = await gather(source);
      // Something chosen since then wins, even if it arrived first.
      if (mine !== request.current) return;
      if (onTop)
        change({
          extra: {
            ...(design.extra ?? {
              color: design.second,
              size: 14,
              x: 23,
              y: 23,
            }),
            source,
          },
        });
      else
        change({
          source,
          swaps: [],
          ...(source.kind === "art"
            ? { pattern: "solid", width: 0 }
            : { width: design.width || 1.5 }),
          aim: hotspotOf(source, found),
        });
    });
  };
  const openFile = (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return setNote("That is not an image. PNG, SVG, WebP and GIF work.");
    void attempt(async () => {
      const url = await readFile(file);
      change({
        source: { kind: "image", url },
        swaps: [],
        width: 0,
        aim: [1, 1],
      });
    });
  };
  const shuffle = () =>
    attempt(async () => {
      const mine = ++request.current;
      const source = surpriseSource(cursors.map(({ id }) => id));
      const found = await gather(source);
      if (mine === request.current) change(surprise(source, found, design));
    });

  const exportWindows = () =>
    attempt(async () => {
      const { ani, cur } = await import("@/lib/art/windows");
      const { rasterize, save } = await files();
      const count = frameCount(design.motion, design.speed);
      const scales = count > 1 ? [1, 1.5, 2] : [1, 1.5, 2, 3];
      const sizes = scales.map((scale) => Math.round(design.size * scale));
      const steps = [];
      for (let i = 0; i < count; i++)
        steps.push(
          await Promise.all(
            sizes.map((size) =>
              rasterize(
                draw(design, arts, {
                  size,
                  at: count > 1 ? i / count : undefined,
                }),
                size,
                pixelHotspot({ ...design, size })
              )
            )
          )
        );
      const type = count > 1 ? "ani" : "cur";
      save(
        `cursor.${type}`,
        count > 1 ? ani(steps, FPS) : cur(steps[0]),
        "application/octet-stream"
      );
      return `Saved cursor.${type}. In Windows, open Mouse settings, then Pointers, then Browse.`;
    });
  const exportPng = (scale: number) =>
    attempt(async () => {
      const size = design.size * scale;
      const url = await pngUrl(draw(design, arts, { size }), size);
      const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
      const { save } = await files();
      save(`cursor${scale > 1 ? `@${scale}x` : ""}.png`, bytes, "image/png");
    });
  const copyCss = () =>
    attempt(async () => {
      const url = await pngUrl(draw(design, arts), design.size);
      await navigator.clipboard.writeText(`cursor: ${cssFor(design, url)};`);
      return "Copied. The picture is inside the CSS, so there is no file to host.";
    });
  const copyLink = () =>
    attempt(async () => {
      const hash = `#${pack(design)}`;
      history.replaceState(history.state, "", hash);
      await navigator.clipboard.writeText(location.href);
      return design.source.kind === "image"
        ? "Copied, without your image. That stays with you."
        : "Copied. Whoever opens it gets their own copy to fiddle with.";
    });

  const moves = design.motion !== "none";
  const icon =
    "flex size-12 shrink-0 items-center justify-center transition-colors hover:bg-muted disabled:opacity-30";

  return (
    <div ref={root} className="px-4">
      <div className="grid border border-border lg:h-[calc(100svh-10.5rem)] lg:min-h-[36rem] lg:grid-cols-[17rem_minmax(0,1fr)_20rem] lg:grid-rows-[minmax(0,1fr)_auto]">
        <div className="order-3 min-h-0 min-w-0 border-border lg:order-1 lg:grid lg:border-r">
          <Library
            cursors={cursors}
            current={design.source}
            extra={design.extra?.source ?? null}
            onPick={pick}
            onFile={openFile}
            onRemoveExtra={() => change({ extra: null })}
          />
        </div>
        <div className="order-1 grid min-h-0 min-w-0 lg:order-2">
          <Stage
            image={image}
            design={design}
            change={change}
            onFile={openFile}
          />
        </div>
        <div className="order-4 grid min-h-0 min-w-0 border-border lg:order-3 lg:border-l">
          <Inspector design={design} arts={arts} change={change} />
        </div>
        <div className="order-2 flex min-w-0 flex-wrap items-center gap-2 border-y border-border p-3 lg:order-4 lg:col-span-3 lg:border-b-0">
          <button
            type="button"
            onClick={shuffle}
            disabled={busy}
            className="inline-flex h-12 items-center gap-3 bg-[#ff5436] px-6 text-xs font-black uppercase tracking-[0.14em] text-black transition-colors hover:bg-[#ff7a62]"
          >
            <Dices className="size-5" aria-hidden="true" />
            Surprise me
          </button>
          <button
            type="button"
            title="Undo (Ctrl Z)"
            aria-label="Undo"
            disabled={!canUndo}
            onClick={undo}
            className={icon}
          >
            <Undo2 className="size-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            title="Redo (Ctrl Shift Z)"
            aria-label="Redo"
            disabled={!canRedo}
            onClick={redo}
            className={icon}
          >
            <Redo2 className="size-5" aria-hidden="true" />
          </button>
          <p
            role="status"
            className="min-w-0 flex-1 text-sm leading-snug text-muted-foreground max-lg:order-last max-lg:basis-full"
          >
            {note}
          </p>
          <div className="flex flex-wrap gap-2 [&>*]:px-4">
            <button type="button" className="btn-line" onClick={copyLink}>
              Copy link
            </button>
            <button type="button" className="btn-line" onClick={copyCss}>
              Copy CSS
            </button>
            <button
              type="button"
              className="btn-line"
              onClick={() => exportPng(1)}
            >
              PNG
            </button>
            <button
              type="button"
              className="btn-line"
              onClick={() => exportPng(2)}
            >
              PNG @2x
            </button>
            <button
              type="button"
              className="btn-line"
              onClick={() =>
                attempt(async () => {
                  const { save } = await files();
                  save(
                    "cursor.svg",
                    draw(design, arts, { moving: true }),
                    "image/svg+xml"
                  );
                })
              }
            >
              {moves ? "Moving SVG" : "SVG"}
            </button>
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={exportWindows}
            >
              Windows .{moves ? "ani" : "cur"}
            </button>
          </div>
        </div>
      </div>
      <TryPage ground={design.ground} />
    </div>
  );
}
