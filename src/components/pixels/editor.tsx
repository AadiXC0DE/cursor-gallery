"use client";

import {
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Copy,
  CopyPlus,
  FlipHorizontal2,
  FlipVertical2,
  Grid3x3,
  Layers,
  Pause,
  Play,
  Plus,
  Redo2,
  RotateCw,
  SquareSplitHorizontal,
  SquareStack,
  Trash2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import type { TileCursor } from "@/components/hand/tile";
import { Range, Section } from "@/components/studio/fields";
import { GROUNDS, type Ground } from "@/lib/art/grounds";
import { parseSprite } from "@/lib/art/parse";
import { pngUrl } from "@/lib/recolor";
import { sheetCell, sheetUrl } from "@/lib/sheet";
import { useSettled } from "@/lib/use-settled";
import { cn } from "@/lib/utils";
import { Board } from "./board";
import { frameSvg, windowsFile } from "./export";
import { useHistory } from "./history";
import {
  blank,
  colorsIn,
  empty,
  flip,
  fromArt,
  holdsOf,
  isBlank,
  MAX_FRAMES,
  MAX_HOLD,
  resize,
  restore,
  rotate,
  shift,
  SIZES,
  swapColor,
  toSprite,
  type Drawing,
  type Frame,
} from "./model";
import { PALETTES } from "./palettes";
import { Crowd, Preview } from "./playback";
import { Strip } from "./strip";
import { SHORTCUTS, TOOLS, type Tool } from "./tools";
import { wiggle, WIGGLES } from "./wiggle";

const KEY = "cursor-gallery:pixels";
const GROUND_KEY = "cursor-gallery:pixels-ground";
const STAGES: Ground[] = [
  "sky",
  "marigold",
  "tomato",
  "mint",
  "lilac",
  "cobalt",
  "plum",
  "ink",
];

/** Files are made when someone asks for one, so that code waits until then. */
const files = () => import("@/lib/download");

const fromText = (source: string) => fromArt(parseSprite("sprite", source));

export function PixelEditor({
  sprites,
  starter,
}: {
  sprites: TileCursor[];
  starter: TileCursor & { source: string };
}) {
  const [{ past, now, future }, dispatch] = useHistory(() =>
    fromText(starter.source)
  );
  const { drawing, at } = now;
  const { size, frames, fps, hotspot } = drawing;
  const holds = holdsOf(drawing);
  const frame = frames[at];

  const [tool, setTool] = useState<Tool>("draw");
  const [color, setColor] = useState(PALETTES[0].colors[4]);
  const [palette, setPalette] = useState(PALETTES[0].id);
  const [swapping, setSwapping] = useState<string | null>(null);
  const [ground, setGround] = useState<Ground>(starter.ground);
  const [onion, setOnion] = useState(false);
  const [grid, setGrid] = useState(true);
  const [mirror, setMirror] = useState(false);
  const [all, setAll] = useState(false);
  const [playing, setPlaying] = useState(true);
  const [loaded, setLoaded] = useState(false);
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [held, setHeld] = useState<{ size: number; frame: Frame } | null>(null);
  const [wiggled, setWiggled] = useState<{
    frames: Frame[];
    source: Drawing;
    kind: number;
  } | null>(null);
  const request = useRef(0);
  const settled = useSettled();

  // Pick up where they left off, unless that was an empty page.
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = restore(localStorage.getItem(KEY) ?? "");
        if (saved && !isBlank(saved))
          dispatch({ type: "load", drawing: saved });
        const stage = localStorage.getItem(GROUND_KEY) as Ground | null;
        if (stage && STAGES.includes(stage)) setGround(stage);
      } catch {
        // Storage refused. The starter is already there.
      }
      if (matchMedia("(prefers-reduced-motion: reduce)").matches)
        setPlaying(false);
      setLoaded(true);
    });
    return () => clearTimeout(timer);
  }, [dispatch]);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(drawing));
      localStorage.setItem(GROUND_KEY, ground);
    } catch {
      // Private windows can refuse. Exporting still works.
    }
  }, [drawing, ground, loaded]);

  const change = (next: Partial<Drawing>, to?: number, tag?: string) =>
    dispatch({
      type: "change",
      drawing: { ...drawing, ...next },
      at: to,
      tag,
    });
  const setFrame = (next: Frame) =>
    change({ frames: frames.with(at, next) }, at);
  /** Moves, flips and turns: this frame, or the lot. */
  const transform = (work: (frame: Frame) => Frame) =>
    change({
      frames: all ? frames.map(work) : frames.with(at, work(frame)),
    });
  const look = (to: number) =>
    dispatch({ type: "look", at: (to + frames.length) % frames.length });

  const insert = (next: Frame) => {
    if (frames.length >= MAX_FRAMES)
      return setNote(`${MAX_FRAMES} frames is the limit.`);
    change(
      {
        frames: frames.toSpliced(at + 1, 0, next),
        holds: holds.toSpliced(at + 1, 0, 1),
      },
      at + 1
    );
  };
  const copy = () => {
    setHeld({ size, frame });
    setNote("Frame copied.");
  };
  const paste = () => {
    if (!held) return;
    const { frames } = resize(
      { ...empty(held.size), frames: [held.frame] },
      size
    );
    insert(frames[0]);
  };
  const remove = () => {
    if (frames.length < 2) return setFrame(blank(size));
    change(
      { frames: frames.toSpliced(at, 1), holds: holds.toSpliced(at, 1) },
      at - 1
    );
  };
  const reorder = (from: number, to: number) => {
    if (to < 0 || to >= frames.length) return;
    change(
      {
        frames: frames.toSpliced(from, 1).toSpliced(to, 0, frames[from]),
        holds: holds.toSpliced(from, 1).toSpliced(to, 0, holds[from]),
      },
      to
    );
  };

  const wiggleIt = () => {
    // Pressing again tries the next move on the same drawing.
    const again = wiggled?.frames === frames ? wiggled : null;
    const source = again?.source ?? { ...drawing, frames: [frame], holds: [1] };
    for (let i = 1; i <= WIGGLES.length; i++) {
      const kind = ((again?.kind ?? -1) + i) % WIGGLES.length;
      const next = wiggle(source, 0, WIGGLES[kind]);
      if (!next) continue;
      change(next, 0);
      setWiggled({ frames: next.frames, source, kind });
      setPlaying(true);
      return setNote(
        `That is a ${WIGGLES[kind]}. Press again for a different one.`
      );
    }
    setNote("Draw something first, then wiggle it.");
  };

  const choose = (picked: string) => {
    if (swapping && swapping !== picked) {
      dispatch({
        type: "change",
        drawing: swapColor(drawing, swapping, picked),
      });
      setNote("Swapped in every frame.");
    }
    setSwapping(null);
    setColor(picked);
    if (tool === "erase" || tool === "pick" || tool === "hotspot")
      setTool("draw");
  };

  const open = async ({ id, name, ground }: TileCursor) => {
    const mine = ++request.current;
    setNote(`Opening ${name}.`);
    try {
      const { fetchArt } = await files();
      const next = fromArt(await fetchArt(id));
      if (mine !== request.current) return;
      change(next, 0);
      if (STAGES.includes(ground)) setGround(ground);
      setNote(`${name} is on the table. Undo brings yours back.`);
    } catch {
      setNote(`${name} did not open. Try once more.`);
    }
  };
  const openFile = async (file?: File) => {
    if (!file) return;
    try {
      const next = fromText(await file.text());
      if (!next.frames.length) throw new Error("No frames");
      change(next, 0);
      setNote(`Opened ${file.name}.`);
    } catch {
      setNote("That is not a .pix file we can read.");
    }
  };

  const attempt = async (work: () => Promise<string>) => {
    setBusy(true);
    try {
      setNote(await work());
    } catch {
      setNote("That did not save. More than 62 colours is too many.");
    }
    setBusy(false);
  };
  const exportWindows = () =>
    attempt(async () => {
      const { type, bytes } = await windowsFile(drawing);
      const { save } = await files();
      save(`my-cursor.${type}`, bytes, "application/octet-stream");
      return `Saved my-cursor.${type}. Browse to it in Mouse settings, under Pointers.`;
    });
  const exportPng = () =>
    attempt(async () => {
      const url = await pngUrl(frameSvg(frames[0], size), 32);
      const data = await (await fetch(url)).arrayBuffer();
      const { save } = await files();
      save("my-cursor.png", new Uint8Array(data), "image/png");
      return "Saved the first frame as my-cursor.png.";
    });
  const exportPix = () =>
    attempt(async () => {
      const { save } = await files();
      save("my-cursor.pix", toSprite(drawing), "text/plain");
      return "Saved my-cursor.pix, the text format this site draws from.";
    });

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.defaultPrevented) return;
      const target = event.target as Element;
      if (
        target.closest(
          "select, textarea, input:not([type=range], [type=color], [type=checkbox])"
        )
      )
        return;
      const key = event.key.toLowerCase();
      const run = (work: () => void) => {
        event.preventDefault();
        work();
      };
      if (event.ctrlKey || event.metaKey) {
        if (key === "z")
          run(() => dispatch({ type: event.shiftKey ? "redo" : "undo" }));
        else if (key === "y") run(() => dispatch({ type: "redo" }));
        else if (key === "d") run(() => insert([...frame]));
        else if (key === "c" && !getSelection()?.toString()) run(copy);
        else if (key === "v" && held) run(paste);
        return;
      }
      if (event.altKey) {
        if (key === "arrowleft") run(() => reorder(at, at - 1));
        else if (key === "arrowright") run(() => reorder(at, at + 1));
        return;
      }
      const match = TOOLS.find((item) => item.key === key);
      if (match) return setTool(match.id);
      const actions: Record<string, () => void> = {
        f: () => transform((item) => flip(item, size)),
        t: () => transform((item) => rotate(item, size)),
        m: () => setMirror(!mirror),
        o: () => setOnion(!onion),
        "#": () => setGrid(!grid),
        ",": () => look(at - 1),
        ".": () => look(at + 1),
        n: () => insert(blank(size)),
        p: () => setPlaying(!playing),
        w: wiggleIt,
        delete: remove,
        escape: () => setSwapping(null),
      };
      if (Object.hasOwn(actions, key)) actions[key]();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  const used = colorsIn(drawing);
  const colors = PALETTES.find(({ id }) => id === palette)!.colors;
  const swatch = (item: string) => (
    <button
      key={item}
      type="button"
      title={item}
      aria-label={swapping ? `Swap to ${item}` : item}
      aria-pressed={color === item}
      onClick={() => choose(item)}
      className={cn(
        "h-11 lg:h-8",
        color === item &&
          "relative z-10 outline-[3px] outline-offset-[-3px] outline-foreground ring-2 ring-inset ring-background"
      )}
      style={{ background: item }}
    />
  );

  return (
    <div className="px-4 pb-16">
      <div className="grid border border-border lg:h-[calc(100svh-10.5rem)] lg:min-h-[40rem] lg:grid-cols-[17rem_minmax(0,1fr)_20rem] lg:grid-rows-[minmax(0,1fr)_auto]">
        <div className="min-h-0 min-w-0 border-border max-lg:contents lg:flex lg:flex-col lg:border-r">
          <div
            role="group"
            aria-label="Tools"
            className="order-1 grid shrink-0 grid-cols-5 border-b border-border"
          >
            {TOOLS.map(({ id, label, key, Icon }) => (
              <ToolButton
                key={id}
                label={`${label} (${key.toUpperCase()})`}
                Icon={Icon}
                pressed={tool === id}
                onClick={() => setTool(id)}
              />
            ))}
            <ToolButton
              label="Flip sideways (F)"
              Icon={FlipHorizontal2}
              onClick={() => transform((item) => flip(item, size))}
            />
            <ToolButton
              label="Flip upside down"
              Icon={FlipVertical2}
              onClick={() =>
                transform((item) =>
                  flip(rotate(rotate(item, size), size), size)
                )
              }
            />
            <ToolButton
              label="Quarter turn (T)"
              Icon={RotateCw}
              onClick={() => transform((item) => rotate(item, size))}
            />
            <ToolButton
              label="Move, flip and turn every frame"
              Icon={SquareStack}
              pressed={all}
              onClick={() => setAll(!all)}
            />
            <ToolButton
              label="Draw both halves at once (M)"
              Icon={SquareSplitHorizontal}
              pressed={mirror}
              onClick={() => setMirror(!mirror)}
            />
          </div>
          <section
            aria-labelledby="start"
            className="order-6 flex min-h-0 flex-1 flex-col gap-3 border-border p-4 max-lg:border-t"
          >
            <h2 id="start" className="text-sm font-bold">
              Start from one of ours
            </h2>
            <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
              <div
                className="grid grid-cols-6 sm:grid-cols-10 lg:grid-cols-4"
                style={
                  settled
                    ? ({
                        "--sheet": `url("${sheetUrl("pixels")}")`,
                      } as CSSProperties)
                    : undefined
                }
              >
                <button
                  type="button"
                  onClick={() => {
                    change(empty(size), 0);
                    setNote("A clean sheet. Undo brings yours back.");
                  }}
                  className="flex aspect-square items-center justify-center bg-foreground text-xs font-black text-background hover:bg-foreground/85"
                >
                  Blank
                </button>
                {sprites.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    title={item.name}
                    aria-label={`Open ${item.name}`}
                    onClick={() => void open(item)}
                    className="group flex aspect-square items-center justify-center outline-offset-[-4px]"
                    style={{ background: GROUNDS[item.ground] }}
                  >
                    <span
                      className="size-9 transition-transform group-hover:scale-[1.34]"
                      style={sheetCell(i, sprites.length)}
                    />
                  </button>
                ))}
              </div>
            </div>
            <label className="link relative shrink-0 max-lg:py-3 self-start text-sm focus-within:decoration-foreground">
              Open a .pix file
              <input
                type="file"
                accept=".pix,.txt,text/plain"
                className="absolute inset-0 w-full cursor-pointer opacity-0"
                onChange={(event) => {
                  void openFile(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
          </section>
        </div>

        <div
          className="order-2 flex min-h-0 min-w-0 flex-col transition-colors duration-300"
          style={{ background: GROUNDS[ground] }}
        >
          <div className="flex h-12 shrink-0 items-stretch bg-black text-white">
            {(
              [
                ["Undo (Ctrl Z)", Undo2, "undo", past.length],
                ["Redo (Ctrl Y)", Redo2, "redo", future.length],
              ] as const
            ).map(([label, Icon, type, count]) => (
              <ToolButton
                key={type}
                dark
                label={label}
                Icon={Icon}
                disabled={!count}
                onClick={() => dispatch({ type })}
              />
            ))}
            <ToolButton
              dark
              label="Show the grid (#)"
              Icon={Grid3x3}
              pressed={grid}
              onClick={() => setGrid(!grid)}
            />
            <ToolButton
              dark
              label="Show the previous frame behind (O)"
              Icon={Layers}
              pressed={onion}
              onClick={() => setOnion(!onion)}
            />
            <ToolButton
              dark
              label={playing ? "Pause (P)" : "Play (P)"}
              Icon={playing ? Pause : Play}
              onClick={() => setPlaying(!playing)}
            />
            <div
              role="group"
              aria-label="Background"
              className="ml-auto hidden sm:flex"
            >
              {STAGES.map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-label={`${name} background`}
                  aria-pressed={ground === name}
                  onClick={() => setGround(name)}
                  className={cn(
                    "h-full w-7 transition-[width]",
                    ground === name && "w-11"
                  )}
                  style={{ background: GROUNDS[name] }}
                />
              ))}
            </div>
          </div>
          <div className="flex min-h-0 flex-1 items-stretch">
            <Crowd
              drawing={drawing}
              playing={playing}
              at={at}
              sizes={[96, 64, 96, 32]}
            />
            <div className="flex min-w-0 items-center justify-center [container-type:size] max-xl:flex-1 max-lg:aspect-square xl:aspect-square xl:h-full">
              <Board
                frame={frame}
                ghost={
                  onion && frames.length > 1
                    ? frames[(at - 1 + frames.length) % frames.length]
                    : undefined
                }
                size={size}
                grid={grid}
                mirror={mirror}
                hotspot={hotspot}
                tool={tool}
                color={color}
                onStroke={setFrame}
                onPick={(picked) => {
                  setColor(picked);
                  setTool("draw");
                }}
                onHotspot={(next) => change({ hotspot: next })}
                onMove={(dx, dy) =>
                  transform((item) => shift(item, size, dx, dy))
                }
              />
            </div>
            <Crowd
              flipped
              drawing={drawing}
              playing={playing}
              at={at}
              sizes={[32, 96, 64, 96]}
            />
          </div>
        </div>

        <div className="order-5 min-h-0 min-w-0 overflow-y-auto overscroll-contain border-border lg:order-3 lg:border-l">
          <Section title="Colour">
            <div role="group" aria-label="Palette" className="flex flex-wrap">
              {PALETTES.map(({ id, name }) => (
                <button
                  key={id}
                  type="button"
                  aria-pressed={palette === id}
                  onClick={() => setPalette(id)}
                  className={cn(
                    "h-11 flex-auto px-2 lg:h-8 text-sm font-semibold transition-colors",
                    palette === id
                      ? "bg-foreground text-background"
                      : "bg-muted hover:bg-foreground/20"
                  )}
                >
                  {name}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-6 sm:grid-cols-8">
              {colors.map(swatch)}
            </div>
            <label className="flex items-center gap-3 text-sm">
              <input
                type="color"
                value={color}
                onChange={(event) => {
                  const next = event.target.value;
                  // The picker reports every step, so keep following it.
                  if (swapping) {
                    change(swapColor(drawing, swapping, next), at, "swap");
                    setSwapping(next);
                  }
                  setColor(next);
                }}
                className="swatch shrink-0"
              />
              Any other colour
            </label>
          </Section>
          <Section title="In this drawing">
            {used.length ? (
              <div className="grid grid-cols-6 sm:grid-cols-8">
                {used.map(swatch)}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                Nothing yet. Pick a colour and make a mark.
              </p>
            )}
            <button
              type="button"
              disabled={!swapping && !used.includes(color)}
              aria-pressed={!!swapping}
              onClick={() => setSwapping(swapping ? null : color)}
              className={cn(
                "flex min-h-11 items-center gap-3 px-3 py-2 text-left text-sm font-semibold transition-colors disabled:opacity-40",
                swapping
                  ? "bg-foreground text-background"
                  : "bg-muted hover:bg-foreground/20"
              )}
            >
              <span
                aria-hidden="true"
                className="size-5 shrink-0 border border-background"
                style={{ background: swapping ?? color }}
              />
              {swapping
                ? "Now choose what replaces it"
                : "Swap this colour everywhere"}
            </button>
          </Section>
          <Section title="Try it here">
            <Preview drawing={drawing} playing={playing} at={at} />
          </Section>
          <Section title="Settings">
            <div role="group" aria-label="Canvas" className="grid grid-cols-3">
              {SIZES.map((value) => (
                <button
                  key={value}
                  type="button"
                  aria-pressed={size === value}
                  onClick={() => change(resize(drawing, value))}
                  className={cn(
                    "h-11 text-sm font-semibold lg:h-10 transition-colors",
                    size === value
                      ? "bg-foreground text-background"
                      : "bg-muted hover:bg-foreground/20"
                  )}
                >
                  {value} x {value}
                </button>
              ))}
            </div>
            <Range
              label="Speed"
              unit="/s"
              min={1}
              max={15}
              value={fps}
              onChange={(value) => change({ fps: value }, at, "fps")}
            />
            <Range
              label="Hold"
              unit="x"
              min={1}
              max={MAX_HOLD}
              value={holds[at]}
              onChange={(value) =>
                change({ holds: holds.with(at, value) }, at, "hold")
              }
            />
            <p className="text-sm text-muted-foreground">
              Frame {at + 1} stays up for {Math.round((holds[at] * 1000) / fps)}{" "}
              ms.
            </p>
          </Section>
          <details className="p-4 text-sm pointer-coarse:hidden">
            <summary className="cursor-pointer font-bold max-lg:py-3">
              Keyboard shortcuts
            </summary>
            <dl className="mt-3 grid grid-cols-[6.5rem_1fr] gap-x-3 gap-y-2">
              {SHORTCUTS.map(([keys, what]) => (
                <div key={keys} className="contents">
                  <dt className="font-semibold">{keys}</dt>
                  <dd className="text-muted-foreground">{what}</dd>
                </div>
              ))}
            </dl>
          </details>
        </div>

        <div className="order-4 flex min-w-0 flex-col border-border max-lg:border-b lg:order-4 lg:border-r lg:border-t">
          <button
            type="button"
            onClick={wiggleIt}
            className="display min-h-14 flex-1 bg-[#ff5436] px-4 text-2xl text-black transition-colors hover:bg-[#ff7a62]"
          >
            Wiggle it
          </button>
          <div
            role="group"
            aria-label="This frame"
            className="grid grid-cols-7"
          >
            <ToolButton
              label="New frame (N)"
              Icon={Plus}
              disabled={frames.length >= MAX_FRAMES}
              onClick={() => insert(blank(size))}
            />
            <ToolButton
              label="Duplicate (Ctrl D)"
              Icon={CopyPlus}
              disabled={frames.length >= MAX_FRAMES}
              onClick={() => insert([...frame])}
            />
            <ToolButton label="Copy (Ctrl C)" Icon={Copy} onClick={copy} />
            <ToolButton
              label="Paste (Ctrl V)"
              Icon={ClipboardPaste}
              disabled={!held || frames.length >= MAX_FRAMES}
              onClick={paste}
            />
            <ToolButton
              label="Move earlier (Alt Left)"
              Icon={ChevronLeft}
              disabled={at === 0}
              onClick={() => reorder(at, at - 1)}
            />
            <ToolButton
              label="Move later (Alt Right)"
              Icon={ChevronRight}
              disabled={at === frames.length - 1}
              onClick={() => reorder(at, at + 1)}
            />
            <ToolButton
              label="Delete this frame (Delete)"
              Icon={Trash2}
              onClick={remove}
            />
          </div>
        </div>
        <div className="order-3 min-w-0 border-border lg:order-5 lg:border-t">
          <Strip
            drawing={drawing}
            at={at}
            onLook={look}
            onReorder={reorder}
            onAdd={() => insert(blank(size))}
          />
        </div>
        <div className="order-7 flex min-w-0 flex-col justify-between gap-2 border-border p-3 max-lg:border-t lg:order-6 lg:border-l lg:border-t">
          <p
            role="status"
            className="line-clamp-2 min-h-10 text-sm leading-5 text-muted-foreground"
          >
            {note || "It saves itself in this browser as you go."}
          </p>
          <div className="grid grid-cols-[1.7fr_1fr_1fr] gap-2 [&>*]:px-2">
            <button
              type="button"
              className="btn"
              disabled={busy}
              onClick={exportWindows}
            >
              Save .{frames.length > 1 ? "ani" : "cur"}
            </button>
            <button
              type="button"
              className="btn-line"
              disabled={busy}
              onClick={exportPng}
            >
              PNG
            </button>
            <button
              type="button"
              className="btn-line"
              disabled={busy}
              onClick={exportPix}
            >
              .pix
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function ToolButton({
  label,
  Icon,
  pressed,
  dark,
  ...props
}: {
  label: string;
  Icon: LucideIcon;
  pressed?: boolean;
  /** Sits on the black bar in either theme. */
  dark?: boolean;
  disabled?: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      title={label}
      aria-label={label}
      aria-pressed={pressed}
      className={cn(
        "flex h-11 min-w-0 items-center justify-center transition-colors disabled:opacity-30",
        dark
          ? cn(
              "h-full w-12",
              pressed ? "bg-white text-black" : "hover:bg-white/20"
            )
          : pressed
            ? "bg-foreground text-background"
            : "hover:bg-muted"
      )}
      {...props}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}
