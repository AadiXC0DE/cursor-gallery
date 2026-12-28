"use client";

import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { CopyButton } from "@/components/code/copy-button";
import { rasterize, save } from "@/lib/download";
import { pngUrl } from "@/lib/recolor";
import { cur } from "@/lib/art/windows";
import { cn } from "@/lib/utils";
import { draw, GRID, pixelHotspot, type Design } from "./build";
import { SHAPES } from "./shapes";

const START: Design = {
  shape: SHAPES[0],
  image: null,
  fill: "#ff5436",
  line: "#111111",
  width: 1.5,
  turn: 0,
  shadow: false,
  size: 32,
  hotspot: SHAPES[0].hotspot,
};

const svgUrl = (svg: string) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const readFile = (file: File) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export function Studio() {
  const [design, setDesign] = useState(START);
  const [cursor, setCursor] = useState<string>();
  const [problem, setProblem] = useState("");
  const change = (next: Partial<Design>) => setDesign({ ...design, ...next });

  const svg = useMemo(() => draw(design), [design]);
  const [hx, hy] = pixelHotspot(design);

  // The preview area uses the real thing, at both densities.
  useEffect(() => {
    let current = true;
    const timer = setTimeout(async () => {
      try {
        const [one, two] = await Promise.all([
          pngUrl(draw(design, design.size), design.size),
          pngUrl(draw(design, design.size * 2), design.size * 2),
        ]);
        const [x, y] = pixelHotspot(design);
        if (current)
          setCursor(
            `image-set(url("${one}") 1x, url("${two}") 2x) ${x} ${y}, auto`
          );
      } catch {
        if (current) setProblem("That image could not be drawn. Try another.");
      }
    }, 50);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [design]);

  const openFile = async (file?: File) => {
    if (!file) return;
    if (!file.type.startsWith("image/"))
      return setProblem("That is not an image. PNG, SVG, WebP and GIF work.");
    setProblem("");
    change({
      shape: null,
      image: await readFile(file),
      turn: 0,
      hotspot: [0, 0],
    });
  };

  const css = `cursor: url("/cursor.png") ${hx} ${hy}, auto;`;

  const exportPng = async (scale: number) => {
    const url = await pngUrl(
      draw(design, design.size * scale),
      design.size * scale
    );
    const bytes = new Uint8Array(await (await fetch(url)).arrayBuffer());
    save(`cursor${scale > 1 ? `@${scale}x` : ""}.png`, bytes, "image/png");
  };
  const exportCur = async () => {
    const sizes = [1, 1.5, 2, 3].map((scale) =>
      Math.min(256, Math.round(design.size * scale))
    );
    const bitmaps = await Promise.all(
      [...new Set(sizes)].map((size) =>
        rasterize(draw(design, size), size, [
          (design.hotspot[0] / GRID) * size,
          (design.hotspot[1] / GRID) * size,
        ])
      )
    );
    save("cursor.cur", cur(bitmaps), "application/octet-stream");
  };

  return (
    <div className="shell grid gap-10 lg:grid-cols-[1fr_22rem] lg:gap-14">
      <div className="flex min-w-0 flex-col gap-8">
        <div className="grid gap-px bg-border md:grid-cols-[1.25fr_1fr]">
          <HotspotPicker
            image={svgUrl(draw(design, 480))}
            hotspot={design.hotspot}
            onChange={(hotspot) => change({ hotspot })}
            onDrop={openFile}
          />
          <TryArea cursor={cursor} />
        </div>
        {problem && (
          <p role="alert" className="font-semibold text-[#ff5436]">
            {problem}
          </p>
        )}

        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-bold">Take it with you</h2>
          <div className="flex items-center justify-between bg-[#101010] pl-5 text-white">
            <code className="overflow-x-auto whitespace-nowrap py-3.5 font-mono text-[13px]">
              {css}
            </code>
            <CopyButton text={css} />
          </div>
          <div className="flex flex-wrap gap-3">
            <button type="button" className="btn" onClick={exportCur}>
              Windows .cur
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
              onClick={() => save("cursor.svg", svg, "image/svg+xml")}
            >
              SVG
            </button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-9">
        <fieldset>
          <legend className="mb-3 font-bold">Start from</legend>
          <div className="grid grid-cols-5 gap-px bg-border">
            {SHAPES.map((shape) => (
              <button
                key={shape.id}
                type="button"
                title={shape.name}
                aria-label={shape.name}
                aria-pressed={design.shape?.id === shape.id}
                onClick={() =>
                  change({ shape, image: null, hotspot: shape.hotspot })
                }
                className={cn(
                  "flex aspect-square items-center justify-center bg-background transition-colors hover:bg-muted",
                  design.shape?.id === shape.id &&
                    "bg-muted ring-2 ring-foreground"
                )}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={svgUrl(
                    draw({
                      ...START,
                      shape,
                      fill: design.fill,
                      line: design.line,
                      hotspot: shape.hotspot,
                    })
                  )}
                  alt=""
                  className="size-8"
                />
              </button>
            ))}
          </div>
          <label className="btn-line relative mt-4 w-full focus-within:border-foreground">
            Open your own image
            <input
              type="file"
              accept="image/*"
              className="absolute inset-0 cursor-pointer opacity-0"
              onChange={(event) => openFile(event.target.files?.[0])}
            />
          </label>
        </fieldset>

        {design.shape && (
          <fieldset className="flex gap-8">
            <legend className="mb-3 font-bold">Colours</legend>
            {(
              [
                ["fill", "Fill"],
                ["line", "Outline"],
              ] as const
            ).map(([key, label]) => (
              <label key={key} className="flex items-center gap-3 text-sm">
                <input
                  type="color"
                  value={design[key]}
                  onChange={(event) => change({ [key]: event.target.value })}
                  className="swatch"
                />
                {label}
              </label>
            ))}
          </fieldset>
        )}

        <div className="flex flex-col gap-5">
          <Range
            label="Size"
            unit="px"
            min={16}
            max={64}
            value={design.size}
            onChange={(size) => change({ size })}
          />
          {design.shape && (
            <Range
              label="Outline"
              min={0}
              max={4}
              step={0.25}
              value={design.width}
              onChange={(width) => change({ width })}
            />
          )}
          <Range
            label="Turn"
            unit="°"
            min={-180}
            max={180}
            value={design.turn}
            onChange={(turn) => change({ turn })}
          />
          {design.shape && (
            <label className="flex items-center gap-3 text-sm font-semibold">
              <input
                type="checkbox"
                checked={design.shadow}
                onChange={(event) => change({ shadow: event.target.checked })}
                className="size-5 accent-foreground"
              />
              Hard shadow
            </label>
          )}
        </div>
        {design.size > 32 && (
          <p className="text-sm leading-relaxed text-muted-foreground">
            Over 32 pixels, Chrome swaps your cursor for the normal one whenever
            it would overlap the browser’s own interface.
          </p>
        )}
      </div>
    </div>
  );
}

function Range({
  label,
  unit = "",
  value,
  onChange,
  step = 1,
  ...limits
}: {
  label: string;
  unit?: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex flex-col gap-2 text-sm font-semibold">
      <span className="flex justify-between">
        {label}
        <span className="font-normal tabular-nums text-muted-foreground">
          {value}
          {unit}
        </span>
      </span>
      <input
        type="range"
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-6 accent-foreground"
        {...limits}
      />
    </label>
  );
}

/** The drawing on its pixel grid. Click or use the arrow keys to aim. */
function HotspotPicker({
  image,
  hotspot,
  onChange,
  onDrop,
}: {
  image: string;
  hotspot: [number, number];
  onChange: (hotspot: [number, number]) => void;
  onDrop: (file?: File) => void;
}) {
  const box = useRef<HTMLDivElement>(null);
  const clamp = (value: number) => Math.min(GRID - 1, Math.max(0, value));

  const aim = (event: PointerEvent) => {
    if (event.type === "pointermove" && !event.buttons) return;
    const rect = box.current!.getBoundingClientRect();
    onChange([
      clamp(Math.floor(((event.clientX - rect.left) / rect.width) * GRID)),
      clamp(Math.floor(((event.clientY - rect.top) / rect.height) * GRID)),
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

  return (
    <div
      ref={box}
      role="application"
      tabIndex={0}
      aria-label={`Hotspot at ${Math.round(hotspot[0])}, ${Math.round(hotspot[1])}. Use the arrow keys to move it.`}
      onPointerDown={aim}
      onPointerMove={aim}
      onKeyDown={nudge}
      onDragOver={(event) => event.preventDefault()}
      onDrop={(event) => {
        event.preventDefault();
        onDrop(event.dataTransfer.files[0]);
      }}
      className="relative aspect-square cursor-crosshair touch-none bg-[#efe8da]"
      style={{
        backgroundImage:
          "linear-gradient(#0001 1px, transparent 1px), linear-gradient(90deg, #0001 1px, transparent 1px)",
        backgroundSize: `${100 / GRID}% ${100 / GRID}%`,
      }}
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 size-full"
      />
      <span
        aria-hidden="true"
        className="pointer-events-none absolute border-2 border-white bg-[#2a4bff] shadow-[0_0_0_2px_#000]"
        style={{
          left: `${(Math.floor(hotspot[0]) / GRID) * 100}%`,
          top: `${(Math.floor(hotspot[1]) / GRID) * 100}%`,
          width: `${100 / GRID}%`,
          height: `${100 / GRID}%`,
        }}
      />
      <span className="pointer-events-none absolute bottom-3 left-4 text-sm font-semibold text-black/70">
        The blue square is the pixel that clicks
      </span>
    </div>
  );
}

/** Real page furniture on light and dark, with the cursor applied for real. */
function TryArea({ cursor }: { cursor?: string }) {
  return (
    <div className="grid grid-rows-2 text-sm font-semibold">
      {["bg-white text-black", "bg-[#0c0c0c] text-white"].map((tone, i) => (
        <div
          key={tone}
          style={{ cursor }}
          className={cn(
            "flex min-h-44 flex-wrap content-center items-center justify-center gap-5 p-6",
            tone
          )}
        >
          <Target />
          <button
            type="button"
            style={{ cursor }}
            className="h-10 border-2 border-current px-4"
          >
            {i ? "On dark" : "On light"}
          </button>
        </div>
      ))}
    </div>
  );
}

/** Tiny targets, to find out whether the hotspot is where it looks. */
function Target() {
  const [hits, setHits] = useState(0);
  return (
    <button
      type="button"
      style={{ cursor: "inherit" }}
      onClick={() => setHits(hits + 1)}
      className="flex items-center gap-3"
    >
      <span className="size-2.5 bg-current" />
      {hits ? `Hit ${hits}` : "Hit this square"}
    </button>
  );
}
