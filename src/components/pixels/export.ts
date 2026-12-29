import { parseSprite } from "@/lib/art/parse";
import { svgFile } from "@/lib/art/render";
import { ani, cur } from "@/lib/art/windows";
import { rasterize } from "@/lib/download";
import { holdsOf, toSprite, type Drawing, type Frame } from "./model";

const known = new WeakMap<Frame, string>();

/** One frame as an SVG with hard edges. */
export const frameSvg = (frame: Frame, size: number) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${size * 8}" height="${size * 8}" viewBox="0 0 ${size} ${size}" shape-rendering="crispEdges">${frame
    .map((color, i) =>
      color
        ? `<path fill="${color}" d="M${i % size} ${Math.floor(i / size)}h1v1h-1z"/>`
        : ""
    )
    .join("")}</svg>`;

export function frameUrl(frame: Frame, size: number) {
  let url = known.get(frame);
  if (!url) {
    url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(frameSvg(frame, size))}`;
    known.set(frame, url);
  }
  return url;
}

export const stillSvg = (drawing: Drawing, size: number) =>
  svgFile(parseSprite("my-cursor", toSprite(drawing)), { size });

/** Adds the chunk that lets each frame of an .ani last as long as it likes. */
export function withRates(bytes: Uint8Array, rates: number[]) {
  // RIFF, size and ACON take 12 bytes, and the anih chunk the next 44.
  const at = 56;
  const extra = 8 + rates.length * 4;
  const out = new Uint8Array(bytes.length + extra);
  out.set(bytes.subarray(0, at));
  out.set(bytes.subarray(at), at + extra);
  out.set(new TextEncoder().encode("rate"), at);
  const view = new DataView(out.buffer);
  view.setUint32(at + 4, rates.length * 4, true);
  rates.forEach((rate, i) => view.setUint32(at + 8 + i * 4, rate, true));
  view.setUint32(4, out.length - 8, true);
  return out;
}

/** A .cur for one frame, an .ani for more. */
export async function windowsFile(drawing: Drawing) {
  const { size: box, frames, fps, hotspot } = drawing;
  const moves = frames.length > 1;
  const sizes = moves ? [32, 48, 64] : [32, 48, 64, 96];
  const steps = await Promise.all(
    frames.map((frame) =>
      Promise.all(
        sizes.map((size) =>
          rasterize(frameSvg(frame, box), size, [
            Math.floor(((hotspot[0] + 0.5) / box) * size),
            Math.floor(((hotspot[1] + 0.5) / box) * size),
          ])
        )
      )
    )
  );
  if (!moves) return { type: "cur" as const, bytes: cur(steps[0]) };
  const rates = holdsOf(drawing).map((hold) =>
    Math.max(1, Math.round((60 / fps) * hold))
  );
  return { type: "ani" as const, bytes: withRates(ani(steps, fps), rates) };
}
