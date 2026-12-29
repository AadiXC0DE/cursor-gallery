import { recolor } from "@/lib/color";
import { stillMarkup } from "@/lib/art/render";
import type { Art } from "@/lib/art/types";
import { pose, STEPS, type MotionKind, MOTIONS } from "./motion";
import { SHAPES } from "./shapes";

export type Source =
  | { kind: "shape"; id: string }
  | { kind: "art"; id: string }
  | { kind: "text"; text: string }
  | { kind: "image"; url: string };

export const PATTERNS = ["solid", "split", "stripes", "dots"] as const;
export type Pattern = (typeof PATTERNS)[number];

export interface Extra {
  source: Source;
  color: string;
  /** Width on the 32 unit grid, and where its middle sits. */
  size: number;
  x: number;
  y: number;
}

export interface Design {
  source: Source;
  /** What the gallery drawing's own colours become. */
  swaps: [from: string, to: string][];
  fill: string;
  second: string;
  pattern: Pattern;
  line: string;
  /** Outline width in grid units. */
  width: number;
  edge: string;
  /** Width of the second outline, outside the first. */
  edgeWidth: number;
  shadow: boolean;
  shade: string;
  shadeX: number;
  shadeY: number;
  flip: boolean;
  turn: number;
  scale: number;
  x: number;
  y: number;
  motion: MotionKind;
  speed: number;
  extra: Extra | null;
  /** Finished size in pixels. */
  size: number;
  /** Hotspot on the undecorated drawing, so it follows every change. */
  aim: [number, number];
  ground: string;
}

export type Arts = Record<string, string>;
export const GRID = 32;
const MIDDLE = GRID / 2;

export const START: Design = {
  source: { kind: "shape", id: "classic" },
  swaps: [],
  fill: "#ff5436",
  second: "#ffb81f",
  pattern: "solid",
  line: "#111111",
  width: 1.5,
  edge: "#ffffff",
  edgeWidth: 1.25,
  shadow: false,
  shade: "#111111",
  shadeX: 2,
  shadeY: 2,
  flip: false,
  turn: 0,
  scale: 1,
  x: 0,
  y: 0,
  motion: "none",
  speed: 1,
  extra: null,
  size: 32,
  aim: SHAPES[0].hotspot,
  ground: "#9bd6ff",
};

const round = (value: number) => Math.round(value * 1000) / 1000;
const escape = (text: string) =>
  text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

/** Half an emoji or a control character makes the whole SVG unreadable. */
const readable = (text: string) =>
  text.replace(/[\p{Cs}\p{Cc}\uFFFE\uFFFF]/gu, "");

const HEX = /#[0-9a-f]{6}\b/gi;

/** The colours worth offering for a drawing: its loudest few, then its ink. */
export function mainColors(source: string) {
  const counts = new Map<string, number>();
  for (const [hex] of source.matchAll(HEX))
    counts.set(hex.toLowerCase(), (counts.get(hex.toLowerCase()) ?? 0) + 1);
  const rgb = (hex: string) =>
    [1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16));
  const loud = (hex: string) => {
    const parts = rgb(hex);
    return Math.max(...parts) - Math.min(...parts) > 45;
  };
  const far = (a: string, b: string) =>
    rgb(a).reduce((sum, v, i) => sum + Math.abs(v - rgb(b)[i]), 0) > 110;
  const sorted = [...counts.keys()].sort(
    (a, b) => counts.get(b)! - counts.get(a)!
  );
  const picked: string[] = [];
  for (const hex of sorted.filter(loud))
    if (picked.length < 3 && picked.every((other) => far(hex, other)))
      picked.push(hex);
  for (const hex of sorted.filter((value) => !loud(value)))
    if (picked.length < 4 && picked.every((other) => far(hex, other)))
      picked.push(hex);
  return picked;
}

/** Where a drawing clicks when you first open it. */
export function hotspotOf(source: Source, arts: Arts): [number, number] {
  if (source.kind === "shape")
    return SHAPES.find(({ id }) => id === source.id)?.hotspot ?? [5, 4];
  if (source.kind === "art" && arts[source.id]) {
    const art = JSON.parse(arts[source.id]) as Art;
    return art.hotspot.map((v) =>
      round(((v + art.bleed) / (art.box + art.bleed * 2)) * GRID)
    ) as [number, number];
  }
  return source.kind === "text" ? [MIDDLE, MIDDLE] : [1, 1];
}

/** One item filling the 32 unit grid, with no outline of its own. */
function plain(
  source: Source,
  arts: Arts,
  paint: string,
  swaps: [string, string][] = []
) {
  if (source.kind === "shape") {
    const shape = SHAPES.find(({ id }) => id === source.id) ?? SHAPES[0];
    return shape.body.replaceAll("{fill}", paint);
  }
  if (source.kind === "text") {
    const letters = [...source.text];
    const size = [30, 21, 15, 12][Math.min(3, letters.length - 1)] ?? 30;
    return `<text x="16" y="${round(MIDDLE + size * 0.35)}" text-anchor="middle" font-family="'Segoe UI', 'Helvetica Neue', Arial, sans-serif" font-weight="900" font-size="${size}" fill="${paint}">${escape(source.text)}</text>`;
  }
  if (source.kind === "image")
    return source.url
      ? `<image href="${escape(source.url)}" width="${GRID}" height="${GRID}" preserveAspectRatio="xMidYMid meet"/>`
      : "";
  const raw = arts[source.id];
  if (!raw) return "";
  const art = JSON.parse(swaps.length ? recolor(raw, swaps) : raw) as Art;
  const side = art.box + art.bleed * 2;
  let inner = stillMarkup(art);
  if (paint.startsWith("url") && swaps[0]) {
    // Shaded parts keep the colour in a gradient, so follow it there too.
    const color = swaps[0][1].toLowerCase();
    const fills = [color];
    for (const [, , id, stops] of inner.matchAll(
      /<(linear|radial)Gradient[^>]* id="([^"]+)"[^>]*>(.*?)<\/\1Gradient>/g
    ))
      if (stops.toLowerCase().includes(color)) fills.push(`url(#${id})`);
    for (const fill of fills)
      inner = inner.replaceAll(`fill="${fill}"`, `fill="${paint}"`);
  }
  return `<g transform="scale(${round(GRID / side)}) translate(${art.bleed} ${art.bleed})"${art.pixelated ? ' shape-rendering="crispEdges"' : ""}>${inner}</g>`;
}

interface Paint {
  fill: string;
  stroke: string;
  width: number;
  scale: number;
  /** Inside a clip or a mask, where colour means something else. */
  hidden: boolean;
}

/**
 * The silhouette in one colour, grown by `radius` on every side. Growing it
 * with a stroke keeps corners round, and works in every program that opens
 * the file, which a filter would not.
 */
function grow(markup: string, color: string, radius: number) {
  const stack: Paint[] = [
    { fill: "none", stroke: "none", width: 1, scale: 1, hidden: false },
  ];
  return markup.replace(
    /<(\/?)([a-zA-Z]+)([^>]*?)(\/?)>/g,
    (tag, closing, name, attrs, alone) => {
      if (closing) {
        stack.pop();
        return tag;
      }
      const parent = stack[stack.length - 1];
      const get = (key: string) =>
        attrs.match(new RegExp(` ${key}="([^"]*)"`))?.[1] as string | undefined;
      const scale = [
        ...(get("transform") ?? "").matchAll(/scale\(\s*(-?[\d.]+)/g),
      ]
        .map(([, value]) => Math.abs(Number(value)) || 1)
        .reduce((all, value) => all * value, parent.scale);
      const paint: Paint = {
        fill: get("fill") ?? parent.fill,
        stroke: get("stroke") ?? parent.stroke,
        width: Number(get("stroke-width") ?? parent.width),
        scale,
        hidden: parent.hidden || /^(defs|clipPath|mask)$/.test(name),
      };
      if (!alone) stack.push(paint);
      if (paint.hidden) return tag;
      const rest = attrs.replace(
        / (fill|stroke|stroke-width|stroke-linejoin)="[^"]*"/g,
        ""
      );
      if (name === "g") return `<g${rest}>`;
      if (paint.fill === "none" && paint.stroke === "none")
        return `<${name}${rest} fill="none"${alone}>`;
      const thick =
        (paint.stroke === "none" ? 0 : paint.width) + (radius * 2) / scale;
      return `<${name}${rest} fill="${paint.fill === "none" ? "none" : color}" stroke="${color}" stroke-width="${round(thick)}" stroke-linejoin="round"${alone}>`;
    }
  );
}

/** Photos have no paths to thicken, so theirs is stamped round in a circle. */
function stamp(markup: string, color: string, radius: number, name: string) {
  const at = (r: number, count: number) =>
    Array.from({ length: count }, (_, i) => {
      const angle = (i / count) * Math.PI * 2;
      return `<use href="#${name}" x="${round(Math.cos(angle) * r)}" y="${round(Math.sin(angle) * r)}"/>`;
    }).join("");
  return `<defs><filter id="${name}-flat" x="0" y="0" width="1" height="1"><feFlood flood-color="${color}"/><feComposite in2="SourceAlpha" operator="in"/></filter><g id="${name}"><g filter="url(#${name}-flat)">${markup}</g></g></defs><use href="#${name}"/>${at(radius, 32)}${radius > 1.2 ? at(radius / 2, 16) : ""}`;
}

/** Room for the outlines and shadow, so nothing is cut off at the edge. */
function placement(design: Design) {
  const { source, width, edgeWidth, shadow, shadeX, shadeY, motion } = design;
  const margin = { shape: 3.5, art: 1, text: 3, image: 0 }[source.kind];
  const [sx, sy] = shadow ? [shadeX, shadeY] : [0, 0];
  const pad = Math.max(
    0,
    width +
      edgeWidth +
      Math.max(Math.abs(sx), Math.abs(sy)) / 2 +
      (MOTIONS[motion].room ?? 0) -
      margin
  );
  const scale = design.scale * (1 - (2 * pad) / GRID);
  return { scale, x: design.x - sx / 2, y: design.y - sy / 2 };
}

export function toCanvas(design: Design, [px, py]: [number, number]) {
  const { scale, x, y } = placement(design);
  const angle = (design.turn * Math.PI) / 180;
  const dx = (px - MIDDLE) * scale * (design.flip ? -1 : 1);
  const dy = (py - MIDDLE) * scale;
  return [
    MIDDLE + x + dx * Math.cos(angle) - dy * Math.sin(angle),
    MIDDLE + y + dx * Math.sin(angle) + dy * Math.cos(angle),
  ] as [number, number];
}

export function fromCanvas(design: Design, [cx, cy]: [number, number]) {
  const { scale, x, y } = placement(design);
  const angle = (-design.turn * Math.PI) / 180;
  const dx = cx - MIDDLE - x;
  const dy = cy - MIDDLE - y;
  return [
    MIDDLE +
      ((dx * Math.cos(angle) - dy * Math.sin(angle)) / scale) *
        (design.flip ? -1 : 1),
    MIDDLE + (dx * Math.sin(angle) + dy * Math.cos(angle)) / scale,
  ].map(round) as [number, number];
}

/** Where it clicks once everything is applied, kept on the canvas. */
export const hotspot = (design: Design) =>
  toCanvas(design, design.aim).map((v) =>
    Math.min(GRID - 0.5, Math.max(0, v))
  ) as [number, number];

export const pixelHotspot = (design: Design) =>
  hotspot(design).map((v) =>
    Math.min(design.size - 1, Math.floor((v / GRID) * design.size + 0.01))
  ) as [number, number];

function patternDef({ pattern, fill, second }: Design) {
  const base = (size: number, turn: number, inner: string) =>
    `<pattern id="fill" patternUnits="userSpaceOnUse" width="${size}" height="${size}"${turn ? ` patternTransform="rotate(${turn})"` : ""}><rect width="${size}" height="${size}" fill="${fill}"/>${inner}</pattern>`;
  if (pattern === "split")
    return base(
      64,
      0,
      `<rect x="14" width="50" height="64" fill="${second}"/>`
    );
  if (pattern === "stripes")
    return base(5, 45, `<rect width="2.5" height="5" fill="${second}"/>`);
  if (pattern === "dots")
    return base(5, 30, `<circle cx="2.5" cy="2.5" r="1.35" fill="${second}"/>`);
  return "";
}

/**
 * The design as SVG, on a 32 unit grid. `at` freezes the motion at a moment
 * from 0 to 1; `moving` writes the motion into the file instead.
 */
export function draw(
  design: Design,
  arts: Arts,
  {
    size = design.size,
    at,
    moving = false,
  }: { size?: number; at?: number; moving?: boolean } = {}
) {
  const { source, width, edgeWidth, line, edge, extra, motion } = design;
  const place = placement(design);
  const defs = patternDef(design);
  const main = `<g transform="translate(${round(MIDDLE + place.x)} ${round(MIDDLE + place.y)}) rotate(${design.turn}) scale(${round(place.scale * (design.flip ? -1 : 1))} ${round(place.scale)}) translate(-16 -16)">${plain(source, arts, defs ? "url(#fill)" : design.fill, design.swaps)}</g>`;
  const small = extra
    ? `<g transform="translate(${round(extra.x)} ${round(extra.y)}) scale(${round(extra.size / GRID)}) translate(-16 -16)">${plain(extra.source, arts, extra.color)}</g>`
    : "";
  const photo = source.kind === "image";
  const total = width + edgeWidth;
  const around = (color: string, radius: number, name: string) =>
    photo ? stamp(main, color, radius, name) : grow(main, color, radius);
  const parts = [
    edgeWidth ? around(edge, total, "edge") + grow(small, edge, total) : "",
    width ? around(line, width, "line") : "",
    main,
    width ? grow(small, line, Math.min(width, 1.25)) : "",
    small,
  ].join("");

  const origin = MOTIONS[motion].middle
    ? [MIDDLE + place.x, MIDDLE + place.y]
    : hotspot(design);
  const [ox, oy] = origin.map(round);
  let open = "<g>";
  let style = "";
  if (motion !== "none" && moving) {
    const steps = Array.from({ length: STEPS + 1 }, (_, i) => {
      const { x, y, rotate, scale } = pose(motion, i / STEPS);
      return `${round((i / STEPS) * 100)}%{transform:translate(${round(x)}px,${round(y)}px) rotate(${round(rotate)}deg) scale(${round(scale)})}`;
    }).join("");
    style = `<style>@keyframes m{${steps}}.m{transform-box:view-box;transform-origin:${ox}px ${oy}px;animation:m ${round(MOTIONS[motion].seconds / design.speed)}s linear infinite}@media (prefers-reduced-motion:reduce){.m{animation:none}}</style>`;
    open = `<g class="m">`;
  } else if (motion !== "none" && at !== undefined) {
    const { x, y, rotate, scale } = pose(motion, at);
    open = `<g transform="translate(${round(ox + x)} ${round(oy + y)}) rotate(${round(rotate)}) scale(${round(scale)}) translate(${-ox} ${-oy})">`;
  }
  const shade = design.shadow
    ? `<g transform="translate(${design.shadeX} ${design.shadeY})">${open}${around(design.shade, total, "shade")}${grow(small, design.shade, total)}</g></g>`
    : "";
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${GRID} ${GRID}" fill="none">${style}${defs ? `<defs>${defs}</defs>` : ""}${shade}${open}${parts}</g></svg>`;
}

/** Only what we recognise survives, because links can come from anyone. */
export function clean(input: unknown): Design {
  const raw = (input ?? {}) as Record<string, unknown>;
  const next = { ...START } as unknown as Record<string, unknown>;
  const isColor = (v: unknown): v is string =>
    typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v);
  const number = (v: unknown, low: number, high: number, or: number) =>
    typeof v === "number" && Number.isFinite(v)
      ? Math.min(high, Math.max(low, v))
      : or;
  const source = (v: unknown): Source | null => {
    const s = (v ?? {}) as Record<string, unknown>;
    if (s.kind === "shape" && SHAPES.some(({ id }) => id === s.id))
      return { kind: "shape", id: String(s.id) };
    if (
      s.kind === "art" &&
      /^[a-z0-9-]{1,60}$/.test(String(s.id)) &&
      // "constructor" is not a drawing, though every object has one.
      !(String(s.id) in {})
    )
      return { kind: "art", id: String(s.id) };
    if (s.kind === "text" && typeof s.text === "string") {
      const text = [...readable(s.text)].slice(0, 4).join("");
      return text ? { kind: "text", text } : null;
    }
    if (s.kind === "image" && /^data:image\//.test(String(s.url)))
      return { kind: "image", url: String(s.url) };
    return null;
  };
  for (const key of ["fill", "second", "line", "edge", "shade", "ground"])
    if (isColor(raw[key])) next[key] = raw[key];
  const limits: Record<string, [number, number]> = {
    width: [0, 4],
    edgeWidth: [0, 4],
    shadeX: [-5, 5],
    shadeY: [-5, 5],
    turn: [-180, 180],
    scale: [0.3, 2],
    x: [-16, 16],
    y: [-16, 16],
    speed: [0.25, 3],
    size: [16, 64],
  };
  for (const [key, [low, high]] of Object.entries(limits))
    next[key] = number(raw[key], low, high, START[key as "width"]);
  next.size = Math.round(next.size as number);
  next.shadow = raw.shadow === true;
  next.flip = raw.flip === true;
  if (PATTERNS.includes(raw.pattern as Pattern)) next.pattern = raw.pattern;
  if (Object.hasOwn(MOTIONS, String(raw.motion))) next.motion = raw.motion;
  next.source = source(raw.source) ?? START.source;
  next.swaps = Array.isArray(raw.swaps)
    ? raw.swaps
        .filter(
          (pair) => Array.isArray(pair) && isColor(pair[0]) && isColor(pair[1])
        )
        .slice(0, 4)
    : [];
  if (Array.isArray(raw.aim))
    next.aim = [0, 1].map((i) =>
      number((raw.aim as unknown[])[i], -32, 64, START.aim[i])
    );
  const extra = (raw.extra ?? {}) as Record<string, unknown>;
  const item = source(extra.source);
  next.extra =
    item && item.kind !== "image"
      ? {
          source: item,
          color: isColor(extra.color) ? extra.color : START.second,
          size: number(extra.size, 6, 24, 14),
          x: number(extra.x, 0, 32, 23),
          y: number(extra.y, 0, 32, 23),
        }
      : null;
  return next as unknown as Design;
}

/** The design as a short piece of text for the end of a link. */
export function pack(design: Design) {
  const changed = Object.fromEntries(
    Object.entries(design).filter(
      ([key, value]) =>
        JSON.stringify(value) !== JSON.stringify(START[key as keyof Design])
    )
  );
  if (design.source.kind === "image") delete changed.source;
  const bytes = new TextEncoder().encode(JSON.stringify(changed));
  return btoa(String.fromCharCode(...bytes))
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

export function unpack(text: string) {
  try {
    const bytes = atob(text.replace(/-/g, "+").replace(/_/g, "/"));
    return clean(
      JSON.parse(
        new TextDecoder().decode(
          Uint8Array.from(bytes, (letter) => letter.charCodeAt(0))
        )
      )
    );
  } catch {
    return null;
  }
}
