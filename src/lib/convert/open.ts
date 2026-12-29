import type { Bitmap } from "@/lib/art/windows";
import { isPng, readAni, readCur, sniff, type Entry } from "./read";

export interface Frame {
  ms: number;
  /** Largest first. */
  bitmaps: Bitmap[];
}

export interface Opened {
  name: string;
  /** What it was, in words for people. */
  kind: string;
  frames: Frame[];
  /** The sizes stored in the file, when it is a format that stores several. */
  sizes: number[];
  notes: string[];
}

const LONGEST = 240;

function canvasOf(size: number) {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  return [
    canvas,
    canvas.getContext("2d", { willReadFrequently: true })!,
  ] as const;
}

/** Any picture, fitted into the middle of a square. */
function toBitmap(
  source: CanvasImageSource,
  width: number,
  height: number,
  size: number
): Bitmap {
  const [, context] = canvasOf(size);
  const scale = size / Math.max(width, height);
  const w = width * scale;
  const h = height * scale;
  context.imageSmoothingQuality = "high";
  context.drawImage(source, (size - w) / 2, (size - h) / 2, w, h);
  return {
    size,
    hotspot: [0, 0],
    data: context.getImageData(0, 0, size, size).data,
  };
}

async function loadImage(blob: Blob) {
  const image = new Image();
  const url = URL.createObjectURL(blob);
  try {
    image.src = url;
    await image.decode();
    return image;
  } catch {
    throw new Error("Your browser can't open that picture.");
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

async function solid(entries: Entry[]): Promise<Bitmap[]> {
  const bitmaps = await Promise.all(
    entries.map(async (entry) => {
      if (!isPng(entry)) return entry;
      const image = await loadImage(
        new Blob([entry.png as BlobPart], { type: "image/png" })
      );
      // From the top left, where the hotspot is measured from.
      const [, context] = canvasOf(entry.size);
      context.drawImage(image, 0, 0);
      return {
        size: entry.size,
        hotspot: entry.hotspot,
        data: context.getImageData(0, 0, entry.size, entry.size).data,
      };
    })
  );
  // The same size can be stored at several colour depths. Keep the last, best.
  const best = new Map(bitmaps.map((bitmap) => [bitmap.size, bitmap]));
  return [...best.values()].sort((a, b) => b.size - a.size);
}

async function openPicture(file: File, notes: string[]): Promise<Frame[]> {
  const type = file.type || "image/png";
  const mayMove = /gif|webp|apng|png|avif/.test(type);
  if (mayMove && "ImageDecoder" in window) {
    try {
      const decoder = new ImageDecoder({
        data: await file.arrayBuffer(),
        type,
      });
      await decoder.tracks.ready;
      await decoder.completed;
      const count = decoder.tracks.selectedTrack?.frameCount ?? 1;
      if (count > 1) {
        const frames: Frame[] = [];
        for (let i = 0; i < Math.min(count, LONGEST); i++) {
          const { image } = await decoder.decode({ frameIndex: i });
          const { displayWidth: w, displayHeight: h } = image;
          frames.push({
            // Browsers treat a delay of nearly nothing as a tenth of a second.
            ms: (image.duration ?? 0) > 10_000 ? image.duration! / 1000 : 100,
            bitmaps: [toBitmap(image, w, h, Math.min(128, Math.max(w, h)))],
          });
          image.close();
        }
        decoder.close();
        if (count > LONGEST)
          notes.push(`It has ${count} frames. The first ${LONGEST} are here.`);
        return frames;
      }
      decoder.close();
    } catch {
      // Not a type it knows. The ordinary way still gets the first frame.
    }
  } else if (type === "image/gif")
    notes.push(
      "This browser can't take a GIF apart, so you get its first frame only. A current Chrome, Edge or Firefox can do the rest."
    );
  const image = await loadImage(file);
  const w = image.naturalWidth || 256;
  const h = image.naturalHeight || 256;
  const size = type.includes("svg") ? 256 : Math.min(256, Math.max(w, h));
  return [{ ms: 100, bitmaps: [toBitmap(image, w, h, size)] }];
}

/** One file, or several pictures that become the frames of one cursor. */
export async function openFiles(files: File[]): Promise<Opened> {
  const [first] = files;
  const name = first.name.replace(/\.\w+$/, "") || "cursor";
  const notes: string[] = [];
  if (files.length === 1) {
    const bytes = new Uint8Array(await first.arrayBuffer());
    const kind = sniff(bytes);
    if (kind === "ani") {
      const file = readAni(bytes);
      const stored = await Promise.all(file.frames.map(solid));
      const by = [file.title, file.author && `by ${file.author}`]
        .filter(Boolean)
        .join(" ");
      if (by) notes.push(`Signed: ${by}.`);
      return {
        name,
        kind: "Windows animated cursor",
        frames: file.steps.map(({ frame, ms }) => ({
          ms,
          bitmaps: stored[frame],
        })),
        sizes: stored[0].map(({ size }) => size),
        notes,
      };
    }
    if (kind === "cur" || kind === "ico") {
      const bitmaps = await solid(readCur(bytes));
      if (kind === "ico")
        notes.push("Icons have no hotspot, so it starts in the corner.");
      return {
        name,
        kind: kind === "cur" ? "Windows cursor" : "Windows icon",
        frames: [{ ms: 100, bitmaps }],
        sizes: bitmaps.map(({ size }) => size),
        notes,
      };
    }
  }
  const sorted = [...files].sort((a, b) =>
    a.name.localeCompare(b.name, undefined, { numeric: true })
  );
  const frames: Frame[] = [];
  for (const file of sorted) {
    const type = file.type || file.name;
    if (!/image\/|\.(png|svg|jpe?g|webp|gif)$/i.test(type))
      throw new Error(`${file.name} is not a picture or a cursor.`);
    const opened = await openPicture(file, notes);
    frames.push(...(files.length > 1 ? opened.slice(0, 1) : opened));
  }
  return {
    name,
    kind:
      files.length > 1
        ? `${files.length} pictures as frames`
        : `${frames.length > 1 ? "Animated " : ""}${(first.type.split("/")[1] ?? "picture").replace("svg+xml", "svg").toUpperCase()}`,
    frames,
    sizes: [],
    notes,
  };
}

/**
 * The frame at any size: the stored one if there is one, or a clean resize.
 * A `hotspot` counts in pixels of a picture `grid` wide, because the frames of
 * one cursor don't have to be the same size.
 */
export function atSize(
  frame: Frame,
  size: number,
  crisp: boolean,
  hotspot?: [number, number],
  grid = frame.bitmaps[0].size
): Bitmap {
  const largest = frame.bitmaps[0];
  const exact = frame.bitmaps.find((bitmap) => bitmap.size === size);
  // Shrink from the nearest larger one, so small sizes keep their detail.
  const from =
    exact ?? frame.bitmaps.findLast((bitmap) => bitmap.size > size) ?? largest;
  const spot: [number, number] = hotspot
    ? [
        Math.floor(((hotspot[0] + 0.5) / grid) * size),
        Math.floor(((hotspot[1] + 0.5) / grid) * size),
      ]
    : [
        Math.floor((from.hotspot[0] / from.size) * size),
        Math.floor((from.hotspot[1] / from.size) * size),
      ];
  if (exact) return { ...exact, hotspot: spot };
  const [, context] = canvasOf(size);
  context.imageSmoothingEnabled = !crisp;
  context.imageSmoothingQuality = "high";
  context.drawImage(toCanvas(from), 0, 0, size, size);
  return {
    size,
    hotspot: spot,
    data: context.getImageData(0, 0, size, size).data,
  };
}

export function toCanvas({ size, data }: Bitmap) {
  const [canvas, context] = canvasOf(size);
  context.putImageData(
    new ImageData(new Uint8ClampedArray(data), size, size),
    0,
    0
  );
  return canvas;
}

export async function pngBytes(canvas: HTMLCanvasElement) {
  const blob = await new Promise<Blob | null>((done) =>
    canvas.toBlob(done, "image/png")
  );
  if (!blob) throw new Error("The browser refused to write that PNG.");
  return new Uint8Array(await blob.arrayBuffer());
}
