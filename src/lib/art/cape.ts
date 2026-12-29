import type { Role } from "./roles";

/**
 * A `.cape`, the theme file Mousecape opens on a Mac: an XML property list
 * with PNGs inside. The keys come from `MCDefs.m`, and what is required from
 * `_readFromDictionary` in `MCCursorLibrary.m` and `MCCursor.m`:
 * https://github.com/alexzielenski/Mousecape/blob/master/Mousecape/mousecloak/MCDefs.m
 * https://github.com/alexzielenski/Mousecape/blob/master/Mousecape/Mousecape/src/models/MCCursor.m
 * Mousecape-swiftUI (https://github.com/sdmj76/Mousecape-swiftUI) keeps both.
 */
const VERSION = 2;

/** `apply.m` refuses a cursor with more frames than this. */
export const CAPE_FRAMES = 24;
/** Width and height in points, the size of an ordinary pointer's canvas. */
export const CAPE_POINTS = 32;
/** One picture for plain screens and one for Retina. */
export const CAPE_SCALES = [1, 2];

/**
 * Which of Apple's cursors each role replaces, by the names in `cursorMap`
 * in `MCDefs.m`. macOS has nothing for handwriting or the alternate arrow.
 */
export const CAPE_NAMES: Record<Role, string[]> = {
  arrow: [
    "com.apple.coregraphics.Arrow",
    "com.apple.coregraphics.ArrowCtx",
    "com.apple.cursor.24", // Ctx Menu
  ],
  hand: ["com.apple.cursor.13"], // Pointing
  text: ["com.apple.coregraphics.IBeam", "com.apple.coregraphics.IBeamXOR"],
  wait: [
    "com.apple.coregraphics.Wait",
    "com.apple.cursor.14", // Counting Up
    "com.apple.cursor.15", // Counting Down
    "com.apple.cursor.16", // Counting Up/Down
  ],
  progress: ["com.apple.cursor.4"], // Busy
  help: ["com.apple.cursor.40"],
  crosshair: ["com.apple.cursor.7", "com.apple.cursor.8"],
  "not-allowed": ["com.apple.cursor.3"], // Forbidden
  move: [
    "com.apple.coregraphics.Move",
    "com.apple.cursor.39", // Resize Square
  ],
  "ns-resize": [
    "com.apple.cursor.21", // Resize N
    "com.apple.cursor.22", // Resize S
    "com.apple.cursor.23", // Resize N-S
    "com.apple.cursor.31", // Window N
    "com.apple.cursor.32", // Window N-S
    "com.apple.cursor.36", // Window S
  ],
  "ew-resize": [
    "com.apple.cursor.17", // Resize W
    "com.apple.cursor.18", // Resize E
    "com.apple.cursor.19", // Resize W-E
    "com.apple.cursor.27", // Window E
    "com.apple.cursor.28", // Window E-W
    "com.apple.cursor.38", // Window W
  ],
  "nwse-resize": [
    "com.apple.cursor.33", // Window NW
    "com.apple.cursor.34", // Window NW-SE
    "com.apple.cursor.35", // Window SE
  ],
  "nesw-resize": [
    "com.apple.cursor.29", // Window NE
    "com.apple.cursor.30", // Window NE-SW
    "com.apple.cursor.37", // Window SW
  ],
  grab: ["com.apple.cursor.12"], // Open
  grabbing: ["com.apple.cursor.11"], // Closed
  pen: [],
  up: [],
};

export interface CapeCursor {
  role: Role;
  frames: number;
  fps: number;
  /** In points, from the top left of a frame. */
  hotspot: [number, number];
  /** A PNG per scale, with the first frame at the top and the rest below. */
  images: Uint8Array[];
}

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function base64(bytes: Uint8Array) {
  let text = "";
  // In slices, because every byte is an argument and the stack has a limit.
  for (let i = 0; i < bytes.length; i += 0x8000)
    text += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(text);
}

const real = (key: string, value: number) =>
  `<key>${key}</key><real>${Number(value.toFixed(6))}</real>`;
const string = (key: string, value: string) =>
  `<key>${key}</key><string>${escape(value)}</string>`;

function cursor({ frames, fps, hotspot, images }: CapeCursor) {
  if (frames < 1 || frames > CAPE_FRAMES)
    throw new Error(`Mousecape takes 1 to ${CAPE_FRAMES} frames`);
  const [x, y] = hotspot.map((value) =>
    Math.max(0, Math.min(CAPE_POINTS - 1, value))
  );
  return [
    "<dict>",
    `<key>FrameCount</key><integer>${frames}</integer>`,
    real("FrameDuration", frames > 1 ? 1 / fps : 1), // Seconds per frame.
    real("HotSpotX", x),
    real("HotSpotY", y),
    real("PointsHigh", CAPE_POINTS),
    real("PointsWide", CAPE_POINTS),
    "<key>Representations</key>",
    "<array>",
    ...images.map((image) => `<data>${base64(image)}</data>`),
    "</array>",
    "</dict>",
  ].join("\n");
}

/** `id` tells one cape from another in Mousecape's library. */
export function cape(id: string, name: string, cursors: CapeCursor[]) {
  return [
    `<?xml version="1.0" encoding="UTF-8"?>`,
    `<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">`,
    `<plist version="1.0">`,
    "<dict>",
    string("Author", "Cursor Gallery"),
    string("CapeName", name),
    real("CapeVersion", 1),
    "<key>Cloud</key><false/>",
    "<key>Cursors</key>",
    "<dict>",
    ...cursors.flatMap((item) => {
      const names = CAPE_NAMES[item.role];
      if (!names.length) return [];
      const body = cursor(item);
      return names.map((key) => `<key>${key}</key>\n${body}`);
    }),
    "</dict>",
    "<key>HiDPI</key><true/>",
    string("Identifier", `app.vercel.cursor-gallery.${id}`),
    real("MinimumVersion", VERSION),
    real("Version", VERSION),
    "</dict>",
    "</plist>",
    "",
  ].join("\n");
}
