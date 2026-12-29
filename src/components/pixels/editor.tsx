"use client";

import {
  Copy,
  Eraser,
  FlipHorizontal2,
  SquareSplitHorizontal,
  Grid3x3,
  Layers,
  PaintBucket,
  Pencil,
  Pipette,
  Plus,
  Redo2,
  Target,
  Trash2,
  Undo2,
  type LucideIcon,
} from "lucide-react";
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type PointerEvent,
} from "react";
import type { TileCursor } from "@/components/hand/tile";
import { parseSprite } from "@/lib/art/parse";
import { svgFile } from "@/lib/art/render";
import { fetchArt, save, windowsCursor } from "@/lib/download";
import { pngUrl } from "@/lib/recolor";
import { cn } from "@/lib/utils";
import {
  blank,
  empty,
  fill,
  flip,
  fromArt,
  line,
  MAX_FRAMES,
  resize,
  shift,
  SIZES,
  toSprite,
  type Drawing,
  type Frame,
} from "./model";

type Tool = "draw" | "erase" | "fill" | "pick" | "hotspot";

const TOOLS: { id: Tool; label: string; key: string; Icon: LucideIcon }[] = [
  { id: "draw", label: "Draw", key: "b", Icon: Pencil },
  { id: "erase", label: "Erase", key: "e", Icon: Eraser },
  { id: "fill", label: "Fill", key: "g", Icon: PaintBucket },
  { id: "pick", label: "Pick a colour", key: "i", Icon: Pipette },
  { id: "hotspot", label: "Set the hotspot", key: "h", Icon: Target },
];

const PALETTE = [
  "#111111",
  "#ffffff",
  "#8c93a3",
  "#5a3420",
  "#e5344e",
  "#ff8a2a",
  "#ffd23f",
  "#43b45c",
  "#1f6f5c",
  "#35b6f0",
  "#2a4bff",
  "#7b3fd1",
  "#ff7ab8",
  "#f7c9a3",
  "#b0633b",
  "#241536",
];

const KEY = "cursor-gallery:pixels";

/** The drawing as a data address, at any size, with hard edges. */
const preview = (frame: Frame, size: number) => {
  const cells = frame
    .map((color, i) =>
      color
        ? `<path fill="${color}" d="M${i % size} ${Math.floor(i / size)}h1v1h-1z"/>`
        : ""
    )
    .join("");
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 8}" height="${size * 8}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${cells}</svg>`
  )}`;
};

export function PixelEditor({ sprites }: { sprites: TileCursor[] }) {
  const [drawing, setDrawing] = useState<Drawing>(() => empty());
  const [at, setAt] = useState(0);
  const [tool, setTool] = useState<Tool>("draw");
  const [color, setColor] = useState(PALETTE[0]);
  const [onion, setOnion] = useState(true);
  const [grid, setGrid] = useState(true);
  const [mirror, setMirror] = useState(false);
  const [past, setPast] = useState<Drawing[]>([]);
  const [future, setFuture] = useState<Drawing[]>([]);
  const [loaded, setLoaded] = useState(false);
  const { size, frames, fps, hotspot } = drawing;
  const frame = frames[Math.min(at, frames.length - 1)];

  // Pick up where they left off, and never lose more than a moment.
  useEffect(() => {
    const timer = setTimeout(() => {
      try {
        const saved = localStorage.getItem(KEY);
        if (saved) setDrawing(JSON.parse(saved));
      } catch {
        // Nothing saved, or nothing we can read. Start clean.
      }
      setLoaded(true);
    });
    return () => clearTimeout(timer);
  }, []);
  useEffect(() => {
    if (!loaded) return;
    try {
      localStorage.setItem(KEY, JSON.stringify(drawing));
    } catch {
      // Private windows can refuse. Exporting still works.
    }
  }, [drawing, loaded]);

  const change = (next: Drawing) => {
    setPast([...past.slice(-60), drawing]);
    setFuture([]);
    setDrawing(next);
  };
  const setFrame = (next: Frame) =>
    frames.map((old, i) => (i === at ? next : old));

  const undo = useCallback(() => {
    if (!past.length) return;
    setFuture([drawing, ...future]);
    setDrawing(past[past.length - 1]);
    setPast(past.slice(0, -1));
    setAt((i) => Math.min(i, past[past.length - 1].frames.length - 1));
  }, [past, future, drawing]);
  const redo = useCallback(() => {
    if (!future.length) return;
    setPast([...past, drawing]);
    setDrawing(future[0]);
    setFuture(future.slice(1));
    setAt((i) => Math.min(i, future[0].frames.length - 1));
  }, [past, future, drawing]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if ((event.target as Element).closest("input, select, textarea")) return;
      const key = event.key.toLowerCase();
      if (event.ctrlKey || event.metaKey) {
        if (key === "z") {
          event.preventDefault();
          (event.shiftKey ? redo : undo)();
        } else if (key === "y") {
          event.preventDefault();
          redo();
        }
        return;
      }
      const match = TOOLS.find((item) => item.key === key);
      if (match) setTool(match.id);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [undo, redo]);

  const open = async (id: string) => {
    change(fromArt(await fetchArt(id)));
    setAt(0);
  };

  const sprite = () => parseSprite("my-cursor", toSprite(drawing));

  return (
    <div className="grid gap-10 px-4 lg:grid-cols-[auto_20rem] lg:justify-center lg:gap-14">
      <div className="flex min-w-0 flex-col gap-5 lg:w-[min(44rem,calc(100svh-19rem))]">
        <div className="flex flex-wrap items-center gap-1">
          {TOOLS.map(({ id, label, key, Icon }) => (
            <ToolButton
              key={id}
              label={`${label} (${key.toUpperCase()})`}
              Icon={Icon}
              pressed={tool === id}
              onClick={() => setTool(id)}
            />
          ))}
          <span className="mx-2 h-6 w-px bg-border" />
          <ToolButton
            label="Undo (Ctrl Z)"
            Icon={Undo2}
            disabled={!past.length}
            onClick={undo}
          />
          <ToolButton
            label="Redo (Ctrl Y)"
            Icon={Redo2}
            disabled={!future.length}
            onClick={redo}
          />
          <ToolButton
            label="Flip sideways"
            Icon={FlipHorizontal2}
            onClick={() =>
              change({ ...drawing, frames: setFrame(flip(frame, size)) })
            }
          />
          <span className="mx-2 h-6 w-px bg-border" />
          <ToolButton
            label="Draw both halves at once"
            Icon={SquareSplitHorizontal}
            pressed={mirror}
            onClick={() => setMirror(!mirror)}
          />
          <ToolButton
            label="Show the grid"
            Icon={Grid3x3}
            pressed={grid}
            onClick={() => setGrid(!grid)}
          />
          <ToolButton
            label="Show the previous frame behind"
            Icon={Layers}
            pressed={onion}
            onClick={() => setOnion(!onion)}
          />
        </div>

        <Board
          frame={frame}
          ghost={onion && at > 0 ? frames[at - 1] : undefined}
          size={size}
          grid={grid}
          mirror={mirror}
          hotspot={hotspot}
          tool={tool}
          color={color}
          onStroke={(next) => change({ ...drawing, frames: setFrame(next) })}
          onPick={(picked) => {
            setColor(picked);
            setTool("draw");
          }}
          onHotspot={(next) => change({ ...drawing, hotspot: next })}
          onShift={(dx, dy) =>
            change({ ...drawing, frames: setFrame(shift(frame, size, dx, dy)) })
          }
        />

        <div className="flex flex-wrap items-end gap-2">
          {frames.map((item, i) => (
            <button
              key={i}
              type="button"
              aria-label={`Frame ${i + 1}`}
              aria-pressed={i === at}
              onClick={() => setAt(i)}
              className={cn(
                "size-16 bg-[#efe8da] p-1.5",
                i === at && "ring-[3px] ring-foreground"
              )}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={preview(item, size)} alt="" className="size-full" />
            </button>
          ))}
          {frames.length < MAX_FRAMES && (
            <>
              <ToolButton
                label="Copy this frame"
                Icon={Copy}
                onClick={() => {
                  change({
                    ...drawing,
                    frames: frames.toSpliced(at + 1, 0, [...frame]),
                  });
                  setAt(at + 1);
                }}
              />
              <ToolButton
                label="Add an empty frame"
                Icon={Plus}
                onClick={() => {
                  change({
                    ...drawing,
                    frames: frames.toSpliced(at + 1, 0, blank(size)),
                  });
                  setAt(at + 1);
                }}
              />
            </>
          )}
          {frames.length > 1 && (
            <ToolButton
              label="Delete this frame"
              Icon={Trash2}
              onClick={() => {
                change({ ...drawing, frames: frames.toSpliced(at, 1) });
                setAt(Math.max(0, at - 1));
              }}
            />
          )}
        </div>
      </div>

      <div className="flex flex-col gap-9">
        <fieldset>
          <legend className="mb-3 font-bold">Colour</legend>
          <div className="grid grid-cols-8">
            {PALETTE.map((item) => (
              <button
                key={item}
                type="button"
                aria-label={item}
                aria-pressed={color === item}
                onClick={() => {
                  setColor(item);
                  if (tool !== "fill") setTool("draw");
                }}
                className={cn(
                  "aspect-square",
                  color === item &&
                    "relative z-10 scale-110 ring-[3px] ring-foreground"
                )}
                style={{ background: item }}
              />
            ))}
          </div>
          <label className="mt-4 flex items-center gap-3 text-sm font-semibold">
            <input
              type="color"
              value={color}
              onChange={(event) => setColor(event.target.value)}
              className="swatch"
            />
            Any other
          </label>
        </fieldset>

        <Preview drawing={drawing} />

        <div className="flex gap-6">
          <label className="flex flex-1 flex-col gap-2 text-sm font-semibold">
            Canvas
            <select
              value={size}
              onChange={(event) =>
                change(resize(drawing, Number(event.target.value)))
              }
              className="h-11 border-2 border-foreground/25 bg-background px-3 font-normal"
            >
              {SIZES.map((value) => (
                <option key={value} value={value}>
                  {value} by {value}
                </option>
              ))}
            </select>
          </label>
          <label className="flex flex-1 flex-col gap-2 text-sm font-semibold">
            <span className="flex justify-between">
              Speed
              <span className="font-normal text-muted-foreground">
                {fps} a second
              </span>
            </span>
            <input
              type="range"
              min={1}
              max={15}
              value={fps}
              disabled={frames.length < 2}
              onChange={(event) =>
                setDrawing({ ...drawing, fps: Number(event.target.value) })
              }
              className="h-11 accent-foreground disabled:opacity-40"
            />
          </label>
        </div>

        <div className="flex flex-col gap-3">
          <p className="font-bold">Take it with you</p>
          <div className="flex flex-wrap gap-2 [&>*]:px-5">
            <button
              type="button"
              className="btn"
              onClick={async () => {
                const { type, bytes } = await windowsCursor(sprite());
                save(`my-cursor.${type}`, bytes, "application/octet-stream");
              }}
            >
              Windows .{frames.length > 1 ? "ani" : "cur"}
            </button>
            <button
              type="button"
              className="btn-line"
              onClick={async () => {
                const url = await pngUrl(svgFile(sprite(), { size: 32 }), 32);
                const data = await (await fetch(url)).arrayBuffer();
                save("my-cursor.png", new Uint8Array(data), "image/png");
              }}
            >
              PNG
            </button>
            <button
              type="button"
              className="btn-line"
              title="The text format this site draws from, ready for a pull request"
              onClick={() =>
                save("my-cursor.pix", toSprite(drawing), "text/plain")
              }
            >
              .pix
            </button>
          </div>
        </div>
      </div>

      <section
        aria-labelledby="start"
        className="flex flex-col gap-5 lg:col-span-2"
      >
        <h2 id="start" className="display text-3xl md:text-4xl">
          Or start from one of ours
        </h2>
        <div className="grid grid-cols-6 sm:grid-cols-8 lg:grid-cols-12">
          {sprites.map((item) => (
            <button
              key={item.id}
              type="button"
              title={item.name}
              aria-label={`Open ${item.name}`}
              onClick={() => void open(item.id)}
              className="flex aspect-square items-center justify-center bg-muted transition-colors hover:bg-foreground/20"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={`/art/${item.id}.svg`} alt="" className="w-3/5" />
            </button>
          ))}
        </div>
        <button
          type="button"
          className="link self-start text-sm"
          onClick={() => {
            change(empty(size));
            setAt(0);
          }}
        >
          Clear everything
        </button>
      </section>
    </div>
  );
}

function ToolButton({
  label,
  Icon,
  pressed,
  ...props
}: {
  label: string;
  Icon: LucideIcon;
  pressed?: boolean;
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
        "flex size-11 items-center justify-center transition-colors disabled:opacity-30",
        pressed ? "bg-foreground text-background" : "hover:bg-muted"
      )}
      {...props}
    >
      <Icon className="size-5" aria-hidden="true" />
    </button>
  );
}

/** The canvas itself. One stroke is one step to undo. */
function Board({
  frame,
  ghost,
  size,
  grid,
  mirror,
  hotspot,
  tool,
  color,
  onStroke,
  onPick,
  onHotspot,
  onShift,
}: {
  frame: Frame;
  ghost?: Frame;
  size: number;
  grid: boolean;
  mirror: boolean;
  hotspot: [number, number];
  tool: Tool;
  color: string;
  onStroke: (frame: Frame) => void;
  onPick: (color: string) => void;
  onHotspot: (hotspot: [number, number]) => void;
  onShift: (dx: number, dy: number) => void;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [stroke, setStroke] = useState<Frame | null>(null);
  const last = useRef(-1);
  const shown = stroke ?? frame;

  useEffect(() => {
    const context = canvas.current!.getContext("2d")!;
    const cell = canvas.current!.width / size;
    const paint = (cells: Frame) =>
      cells.forEach((value, i) => {
        if (!value) return;
        context.fillStyle = value;
        context.fillRect(
          (i % size) * cell,
          Math.floor(i / size) * cell,
          cell,
          cell
        );
      });
    // Paper with a faint check, so white and nothing look different.
    for (let i = 0; i < size * size; i++) {
      context.fillStyle =
        ((i % size) + Math.floor(i / size)) % 2 ? "#efe8da" : "#e4dbc9";
      context.fillRect(
        (i % size) * cell,
        Math.floor(i / size) * cell,
        cell,
        cell
      );
    }
    if (ghost) {
      context.globalAlpha = 0.22;
      paint(ghost);
      context.globalAlpha = 1;
    }
    paint(shown);
    if (grid) {
      context.strokeStyle = "rgba(0,0,0,0.1)";
      context.beginPath();
      for (let i = 1; i < size; i++) {
        context.moveTo(i * cell, 0);
        context.lineTo(i * cell, size * cell);
        context.moveTo(0, i * cell);
        context.lineTo(size * cell, i * cell);
      }
      context.stroke();
    }
    if (mirror) {
      context.fillStyle = "#ff5436";
      context.fillRect(size * cell * 0.5 - 2, 0, 4, size * cell);
    }
    context.lineWidth = 6;
    context.strokeStyle = "#ffffff";
    context.strokeRect(hotspot[0] * cell, hotspot[1] * cell, cell, cell);
    context.lineWidth = 3;
    context.strokeStyle = "#2a4bff";
    context.strokeRect(hotspot[0] * cell, hotspot[1] * cell, cell, cell);
    context.lineWidth = 1;
  }, [shown, ghost, size, grid, mirror, hotspot]);

  const cellAt = (event: PointerEvent) => {
    const box = canvas.current!.getBoundingClientRect();
    const clamp = (value: number) => Math.min(size - 1, Math.max(0, value));
    const x = clamp(
      Math.floor(((event.clientX - box.left) / box.width) * size)
    );
    const y = clamp(
      Math.floor(((event.clientY - box.top) / box.height) * size)
    );
    return y * size + x;
  };
  /** The cell, and its twin on the other side when mirroring. */
  const paired = (cell: number) =>
    mirror ? [cell, cell - (cell % size) + (size - 1 - (cell % size))] : [cell];
  // The right button always rubs out, whichever tool is up.
  const ink = (event: PointerEvent) =>
    tool === "erase" || event.buttons === 2 ? null : color;

  return (
    <canvas
      ref={canvas}
      width={960}
      height={960}
      tabIndex={0}
      role="application"
      aria-label={`Drawing area, ${size} by ${size}. Arrow keys move the drawing.`}
      onContextMenu={(event) => event.preventDefault()}
      onKeyDown={(event) => {
        const step = {
          ArrowLeft: [-1, 0],
          ArrowRight: [1, 0],
          ArrowUp: [0, -1],
          ArrowDown: [0, 1],
        }[event.key];
        if (!step) return;
        event.preventDefault();
        onShift(step[0], step[1]);
      }}
      onPointerDown={(event) => {
        const cell = cellAt(event);
        if (tool === "hotspot")
          return onHotspot([cell % size, Math.floor(cell / size)]);
        if (tool === "pick") {
          const picked = frame[cell];
          return picked ? onPick(picked) : undefined;
        }
        if (tool === "fill")
          return onStroke(fill(frame, size, cell, ink(event)));
        event.currentTarget.setPointerCapture(event.pointerId);
        last.current = cell;
        const next = [...frame];
        for (const step of paired(cell)) next[step] = ink(event);
        setStroke(next);
      }}
      onPointerMove={(event) => {
        if (!stroke) return;
        const cell = cellAt(event);
        if (cell === last.current) return;
        const next = [...stroke];
        for (const step of line(size, last.current, cell).flatMap(paired))
          next[step] = ink(event);
        last.current = cell;
        setStroke(next);
      }}
      onPointerUp={() => {
        if (stroke) onStroke(stroke);
        setStroke(null);
      }}
      onPointerCancel={() => setStroke(null)}
      className={cn(
        "aspect-square w-full max-w-[min(44rem,calc(100svh-19rem))] touch-none max-lg:max-w-full",
        tool === "hotspot" ? "cursor-crosshair" : "cursor-cell"
      )}
    />
  );
}

/** At its real size, moving, as the actual cursor, on light and dark. */
function Preview({ drawing }: { drawing: Drawing }) {
  const { size, frames, fps, hotspot } = drawing;
  const [tick, setTick] = useState(0);
  const [cursor, setCursor] = useState<string>();
  const now = tick % frames.length;

  useEffect(() => {
    if (frames.length < 2) return;
    const timer = setInterval(() => setTick((value) => value + 1), 1000 / fps);
    return () => clearInterval(timer);
  }, [frames.length, fps]);

  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      const source = decodeURIComponent(
        preview(frames[0], size).replace(
          "data:image/svg+xml;charset=utf-8,",
          ""
        )
      );
      const [one, two] = await Promise.all([
        pngUrl(source, 32),
        pngUrl(source, 64),
      ]);
      const [x, y] = hotspot.map((v) => Math.floor(((v + 0.5) / size) * 32));
      if (current)
        setCursor(
          `image-set(url("${one}") 1x, url("${two}") 2x) ${x} ${y}, auto`
        );
    }, 120);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [frames, size, hotspot]);

  return (
    <div className="flex flex-col gap-3">
      <p className="font-bold">Try it here</p>
      <div className="grid grid-cols-2">
        {["bg-white", "bg-black"].map((tone) => (
          <div
            key={tone}
            style={{ cursor }}
            className={cn(
              "flex h-32 items-center justify-center border border-border",
              tone
            )}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={preview(frames[now], size)}
              alt=""
              draggable={false}
              className="size-8 [image-rendering:pixelated]"
            />
          </div>
        ))}
      </div>
    </div>
  );
}
