"use client";

import { zipSync } from "fflate";
import Link from "next/link";
import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { CopyButton } from "@/components/code/copy-button";
import { cur } from "@/lib/art/windows";
import {
  atSize,
  openFiles,
  pngBytes,
  toCanvas,
  type Opened,
} from "@/lib/convert/open";
import { aniWithRates } from "@/lib/convert/write";
import { fetchArt, save, windowsCursor } from "@/lib/download";
import { cn } from "@/lib/utils";

const SIZES = [16, 24, 32, 48, 64, 96, 128, 256];
const SAMPLES = [
  ["penguin", "A penguin"],
  ["whiskers~arrow", "A cat"],
  ["arcade~wait", "Something busy"],
] as const;

async function sample(id: string) {
  const { type, bytes } = await windowsCursor(await fetchArt(id));
  return new File([bytes as BlobPart], `${id.replace("~", "-")}.${type}`);
}

/** Everything the page needs to know about one opened file. */
interface Work extends Opened {
  picked: number[];
  /** In pixels of the largest size. Unset means "as the file says". */
  hotspot?: [number, number];
  crisp: boolean;
}

const setUp = (file: Opened): Work => {
  // A .cur can't say it holds anything over 256.
  const sizes = file.sizes.filter((size) => size <= 256);
  return {
    ...file,
    picked: sizes.length ? sizes : [32, 48, 64],
    crisp: file.frames[0].bitmaps[0].size <= 32,
  };
};

export function Converter() {
  const [work, setWork] = useState<Work>();
  const [at, setAt] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(1);
  const [problem, setProblem] = useState("");
  const [over, setOver] = useState(false);
  const latest = useRef(0);

  const open = async (files: File[] | Promise<File[]>) => {
    const turn = ++latest.current;
    try {
      const list = await files;
      if (!list.length) return;
      const next = setUp(await openFiles(list));
      if (turn !== latest.current) return;
      setWork(next);
      setProblem("");
      setAt(0);
      setSpeed(1);
      setPlaying(
        next.frames.length > 1 &&
          !matchMedia("(prefers-reduced-motion: reduce)").matches
      );
    } catch (error) {
      if (turn === latest.current)
        setProblem(
          error instanceof Error ? error.message : "That file would not open."
        );
    }
  };

  // Start with something on the table, read by the same code as your files.
  useEffect(() => {
    let live = true;
    sample("penguin")
      .then((file) => openFiles([file]))
      .then((file) => {
        if (!live || latest.current) return;
        setWork(setUp(file));
        setPlaying(!matchMedia("(prefers-reduced-motion: reduce)").matches);
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);

  const count = work?.frames.length ?? 0;
  const ms = (work?.frames[at]?.ms ?? 100) / speed;
  useEffect(() => {
    if (!playing || count < 2) return;
    const timer = setTimeout(() => setAt((at + 1) % count), ms);
    return () => clearTimeout(timer);
  }, [playing, count, at, ms]);

  // Pictures for the screen. The same stored frame is only drawn once.
  const frames = work?.frames;
  const pictures = useMemo(() => {
    const seen = new Map<unknown, string>();
    return (frames ?? []).map(({ bitmaps }) => {
      const url = seen.get(bitmaps) ?? toCanvas(bitmaps[0]).toDataURL();
      seen.set(bitmaps, url);
      return url;
    });
  }, [frames]);
  const largest = work?.frames[0].bitmaps[0];
  const grid = largest?.size ?? 32;
  // Moving the hotspot must not redraw every frame, so the pictures come first.
  const crisp = work?.crisp ?? false;
  const worn = useMemo(() => {
    const seen = new Map<unknown, { image: string; spot: [number, number] }>();
    return (frames ?? []).map((frame) => {
      let made = seen.get(frame.bitmaps);
      if (!made) {
        const [small, big] = [32, 64].map((size) => atSize(frame, size, crisp));
        made = {
          image: `image-set(url("${toCanvas(small).toDataURL()}") 1x, url("${toCanvas(big).toDataURL()}") 2x)`,
          spot: small.hotspot,
        };
        seen.set(frame.bitmaps, made);
      }
      return made;
    });
  }, [frames, crisp]);
  const cursors = worn.map(({ image, spot }) => {
    const [x, y] = work?.hotspot
      ? work.hotspot.map((v) => Math.floor(((v + 0.5) / grid) * 32))
      : spot;
    return `${image} ${x} ${y}, auto`;
  });

  const hotspot = work?.hotspot ?? largest?.hotspot ?? [0, 0];
  const change = (next: Partial<Work>) =>
    setWork((now) => now && { ...now, ...next });
  const sizes = [...new Set([...SIZES, ...(work?.sizes ?? [])])]
    .filter((size) => size <= 256)
    .sort((a, b) => a - b);
  const picked = [...(work?.picked ?? [])].sort((a, b) => a - b);
  const top = picked.at(-1) ?? 32;

  const render = (index: number, size: number) =>
    atSize(work!.frames[index], size, work!.crisp, work!.hotspot, grid);
  const attempt = async (job: () => void | Promise<void>) => {
    try {
      await job();
      setProblem("");
    } catch (error) {
      setProblem(
        error instanceof Error ? error.message : "That could not be saved."
      );
    }
  };
  const saveCur = () =>
    save(
      `${work!.name}.cur`,
      cur(picked.map((size) => render(at, size))),
      "application/octet-stream"
    );
  const saveAni = () =>
    save(
      `${work!.name}.ani`,
      aniWithRates(
        work!.frames.map((_, i) => picked.map((size) => render(i, size))),
        work!.frames.map((frame) => frame.ms / speed)
      ),
      "application/octet-stream"
    );
  // The PNGs are saved under the name that the CSS asks for.
  const plain = (work?.name ?? "cursor").replace(/["\\\s]+/g, "-");
  const savePng = async () => {
    const files: Record<string, Uint8Array> = {};
    for (const size of picked)
      files[`${plain}-${size}.png`] = await pngBytes(
        toCanvas(render(at, size))
      );
    const [only, ...more] = Object.entries(files);
    if (more.length)
      save(
        `${work!.name}-png.zip`,
        zipSync(files, { level: 0 }),
        "application/zip"
      );
    else save(only[0], only[1], "image/png");
  };
  const saveStrip = async () => {
    const size = Math.min(top, Math.floor(16_000 / count));
    const strip = document.createElement("canvas");
    strip.width = size * count;
    strip.height = size;
    const context = strip.getContext("2d")!;
    work!.frames.forEach((_, i) =>
      context.drawImage(toCanvas(render(i, size)), i * size, 0)
    );
    save(
      `${work!.name}-strip-${count}x${size}.png`,
      await pngBytes(strip),
      "image/png"
    );
  };

  const spot32 = work ? render(at, 32).hotspot : [0, 0];
  const css = `cursor: url("/${plain}-32.png") ${spot32.join(" ")}, auto;`;

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setOver(true);
      }}
      onDragLeave={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget as Node))
          setOver(false);
      }}
      onDrop={(event) => {
        event.preventDefault();
        setOver(false);
        open([...event.dataTransfer.files]);
      }}
    >
      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        <Stage
          picture={pictures[at] ?? "/art/penguin.svg"}
          grid={grid}
          crisp={work?.crisp ?? false}
          hotspot={hotspot}
          onChange={(hotspot) => change({ hotspot })}
        />

        <div className="flex min-w-0 flex-col">
          <label
            className={cn(
              "relative flex min-h-72 flex-1 cursor-pointer flex-col justify-between gap-8 p-6 text-black transition-colors focus-within:outline-4 focus-within:-outline-offset-8 focus-within:outline-black md:p-10",
              over ? "bg-[#f6e45a]" : "bg-[#ff5436]"
            )}
          >
            <span className="display text-6xl md:text-7xl xl:text-8xl">
              {over ? "Let go" : "Drop it here"}
            </span>
            <span className="max-w-md font-semibold leading-relaxed">
              PNG, SVG, JPG, WebP, GIF, .cur, .ani or .ico. Several pictures at
              once become the frames of one animation, in order of their names.
              Or press anywhere here to choose.
            </span>
            <input
              type="file"
              multiple
              accept="image/*,.cur,.ani,.ico"
              aria-label="Choose a picture or cursor file"
              className="absolute inset-0 cursor-pointer opacity-0"
              onChange={(event) => {
                open([...(event.target.files ?? [])]);
                event.target.value = "";
              }}
            />
          </label>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 bg-[#18181b] px-6 py-3 text-sm text-white md:px-10">
            <span className="text-white/60">Nothing to hand?</span>
            {SAMPLES.map(([id, label]) => (
              <button
                key={id}
                type="button"
                className="h-11 font-bold underline decoration-white/30 decoration-2 underline-offset-4 hover:decoration-white"
                onClick={() => open(sample(id).then((file) => [file]))}
              >
                {label}
              </button>
            ))}
          </div>
          <div
            style={{ cursor: cursors[at] }}
            className="flex min-h-52 flex-col justify-between gap-6 bg-[#9bd6ff] p-6 text-black md:p-10"
          >
            <span className="display text-4xl md:text-5xl">Try it in here</span>
            <span className="max-w-md font-semibold">
              This whole area wears your cursor for real, at 32 pixels.
              {count > 1 &&
                " Browsers don’t play .ani files, so we swap the picture on every frame."}
            </span>
          </div>
        </div>
      </div>

      <p
        role="alert"
        className="shell font-bold text-[#c22f14] empty:hidden dark:text-[#ff7a61] pt-6"
      >
        {problem}
      </p>

      {work && (
        <div className="shell flex flex-col gap-12 pt-10">
          <section aria-label="Frames" className="flex flex-col gap-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <h2 className="min-w-0 break-words text-lg font-bold">
                {work.name}
                <span className="font-normal text-muted-foreground">
                  {" "}
                  {work.kind}, {count === 1 ? "one frame" : `${count} frames`}
                </span>
              </h2>
              {count > 1 && (
                <div className="flex flex-wrap items-center gap-5">
                  <label className="flex items-center gap-3 text-sm font-semibold">
                    Speed
                    <input
                      type="range"
                      min={0.25}
                      max={4}
                      step={0.25}
                      value={speed}
                      onChange={(event) => setSpeed(Number(event.target.value))}
                      className="h-11 w-32 accent-foreground"
                    />
                    <span className="w-12 tabular-nums">{speed}×</span>
                  </label>
                  <button
                    type="button"
                    className="btn-line"
                    onClick={() => setPlaying(!playing)}
                  >
                    {playing ? "Pause" : "Play"}
                  </button>
                </div>
              )}
            </div>
            {work.notes.map((note) => (
              <p key={note} className="text-sm text-muted-foreground">
                {note}
              </p>
            ))}
            {count > 1 && (
              <ol className="flex overflow-x-auto bg-[#efe8da] text-black">
                {work.frames.map((frame, i) => (
                  <li key={i} className="shrink-0">
                    <button
                      type="button"
                      aria-label={`Frame ${i + 1}, ${Math.round(frame.ms / speed)} ms`}
                      aria-pressed={i === at}
                      onClick={() => {
                        setPlaying(false);
                        setAt(i);
                      }}
                      className={cn(
                        "flex w-24 flex-col items-center gap-2 px-3 pb-2 pt-3 text-xs font-bold tabular-nums",
                        i === at && "bg-[#ffb81f]"
                      )}
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={pictures[i]}
                        alt=""
                        className={cn(
                          "size-16",
                          work.crisp && "[image-rendering:pixelated]"
                        )}
                      />
                      {Math.round(frame.ms / speed)} ms
                    </button>
                  </li>
                ))}
              </ol>
            )}
          </section>

          <fieldset>
            <legend className="mb-4 text-lg font-bold">
              Sizes to put in the file
            </legend>
            <div className="grid grid-cols-4 gap-px bg-border md:grid-cols-8">
              {sizes.map((size) => {
                const on = picked.includes(size);
                return (
                  <label
                    key={size}
                    className={cn(
                      "relative flex h-36 cursor-pointer flex-col items-center justify-between gap-2 overflow-hidden p-3 text-sm font-bold focus-within:outline-2 focus-within:outline-foreground",
                      on
                        ? "bg-[#8be3b4] text-black"
                        : "bg-background text-muted-foreground"
                    )}
                  >
                    <input
                      type="checkbox"
                      checked={on}
                      // A file needs at least one size in it.
                      disabled={on && picked.length === 1}
                      onChange={() =>
                        change({
                          picked: on
                            ? picked.filter((n) => n !== size)
                            : [...picked, size],
                        })
                      }
                      className="sr-only"
                    />
                    <span className="flex min-h-0 flex-1 items-center justify-center">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={pictures[at]}
                        alt=""
                        width={size}
                        height={size}
                        style={{ width: size, height: size }}
                        className={cn(
                          "max-w-none",
                          !on && "opacity-40",
                          work.crisp && "[image-rendering:pixelated]"
                        )}
                      />
                    </span>
                    <span className={cn("relative px-1", on && "bg-[#8be3b4]")}>
                      {size}
                    </span>
                  </label>
                );
              })}
            </div>
            <div className="flex flex-wrap justify-between gap-4 pt-4 text-sm">
              <p className="max-w-xl leading-relaxed text-muted-foreground">
                Windows picks the closest one for the screen’s scaling. 32, 48
                and 64 cover most of them.
                {picked.some((size) => size > grid) &&
                  ` Your picture is ${grid} pixels wide, so anything larger is stretched.`}
              </p>
              <label className="flex items-center gap-3 font-semibold">
                <input
                  type="checkbox"
                  checked={work.crisp}
                  onChange={(event) => change({ crisp: event.target.checked })}
                  className="size-5 accent-foreground"
                />
                Keep pixels hard-edged
              </label>
            </div>
          </fieldset>

          <section aria-labelledby="take" className="flex flex-col gap-4">
            <h2 id="take" className="text-lg font-bold">
              Take it with you
            </h2>
            <div className="flex flex-wrap gap-3">
              {count > 1 && (
                <button
                  type="button"
                  className="btn"
                  onClick={() => attempt(saveAni)}
                >
                  Animated .ani
                </button>
              )}
              <button
                type="button"
                className={count > 1 ? "btn-line" : "btn"}
                onClick={() => attempt(saveCur)}
              >
                {count > 1 ? "This frame .cur" : "Windows .cur"}
              </button>
              <button
                type="button"
                className="btn-line"
                onClick={() => attempt(savePng)}
              >
                {picked.length > 1 ? `${picked.length} PNGs` : "PNG"}
              </button>
              {count > 1 && (
                <button
                  type="button"
                  className="btn-line"
                  onClick={() => attempt(saveStrip)}
                >
                  Frame strip
                </button>
              )}
            </div>
            <div className="flex items-center justify-between bg-[#101010] pl-5 text-white">
              <code
                tabIndex={0}
                className="overflow-x-auto whitespace-nowrap py-3.5 font-mono text-[13px]"
              >
                {css}
              </code>
              <CopyButton text={css} className="shrink-0" />
            </div>
            <p className="max-w-2xl text-sm leading-relaxed text-muted-foreground">
              The CSS expects the 32 pixel PNG. For movement on a web page you
              need an element that follows the pointer, which is what{" "}
              <Link href="/cursors" className="link text-foreground">
                the cursors here
              </Link>{" "}
              are.
            </p>
          </section>
        </div>
      )}
    </div>
  );
}

/** The picture, huge. Click or use the arrow keys to say where it clicks. */
function Stage({
  picture,
  grid,
  crisp,
  hotspot,
  onChange,
}: {
  picture?: string;
  grid: number;
  crisp: boolean;
  hotspot: [number, number];
  onChange: (hotspot: [number, number]) => void;
}) {
  const clamp = (value: number) => Math.min(grid - 1, Math.max(0, value));
  const aim = (event: PointerEvent<HTMLDivElement>) => {
    if (event.type === "pointermove" && !event.buttons) return;
    const rect = event.currentTarget.getBoundingClientRect();
    onChange([
      clamp(Math.floor(((event.clientX - rect.left) / rect.width) * grid)),
      clamp(Math.floor(((event.clientY - rect.top) / rect.height) * grid)),
    ]);
  };
  const nudge = (event: KeyboardEvent) => {
    const step = {
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
    }[event.key];
    if (!step) return;
    event.preventDefault();
    onChange([clamp(hotspot[0] + step[0]), clamp(hotspot[1] + step[1])]);
  };
  const place = (n: number) => `${((n + 0.5) / grid) * 100}%`;
  return (
    <div className="flex flex-col bg-[#ffb81f] text-black">
      <div
        role="application"
        tabIndex={0}
        aria-label={`Hotspot at ${hotspot.join(", ")} of ${grid}. Use the arrow keys to move it.`}
        onPointerDown={aim}
        onPointerMove={aim}
        onKeyDown={nudge}
        className="relative aspect-square w-full cursor-crosshair touch-none overflow-hidden"
      >
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={picture}
            alt=""
            draggable={false}
            className={cn(
              "pointer-events-none absolute inset-0 size-full",
              crisp && "[image-rendering:pixelated]"
            )}
          />
        )}
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 w-0.5 -translate-x-1/2 bg-black mix-blend-difference invert"
          style={{ left: place(hotspot[0]) }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 h-0.5 -translate-y-1/2 bg-black mix-blend-difference invert"
          style={{ top: place(hotspot[1]) }}
        />
        <span
          aria-hidden="true"
          className="pointer-events-none absolute size-4 -translate-x-1/2 -translate-y-1/2 border-2 border-white bg-[#2a4bff] outline-2 outline-black"
          style={{ left: place(hotspot[0]), top: place(hotspot[1]) }}
        />
      </div>
      <p className="flex flex-wrap justify-between gap-x-6 bg-black px-6 py-4 text-sm font-bold text-white">
        <span>Click the picture where the cursor should click</span>
        <span className="tabular-nums">
          {hotspot[0]}, {hotspot[1]} of {grid}
        </span>
      </p>
    </div>
  );
}
