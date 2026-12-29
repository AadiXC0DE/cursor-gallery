import type { Role } from "./roles";
import type { TarEntry } from "./tar";
import type { Bitmap } from "./windows";

/**
 * Xcursor files, the format X11 and Wayland desktops load pointers from.
 * Layout from "CURSOR FILES" in the Xcursor manual:
 * https://www.x.org/releases/current/doc/man/man3/Xcursor.3.xhtml
 * and the reader every desktop copies, `src/file.c` in libXcursor:
 * https://gitlab.freedesktop.org/xorg/lib/libxcursor/-/blob/master/src/file.c
 *
 *   file header   "Xcur", header bytes (16), version, number of toc entries
 *   toc entry     type, nominal size, absolute position of the chunk
 *   image chunk   header bytes (36), type, nominal size, version (1),
 *                 width, height, xhot, yhot, delay in ms, then the pixels
 *
 * Every field is a little-endian CARD32. Images that share a nominal size
 * play in the order they are listed.
 */
const FILE_HEADER = 16;
const TOC_ENTRY = 12;
const IMAGE_HEADER = 36;
const IMAGE = 0xfffd0002;
const FILE_VERSION = 0x10000;

/** Nominal sizes to ship. 24 is the usual default, 48 is that at 200%. */
export const XCURSOR_SIZES = [24, 32, 48, 64];

/**
 * The picture itself may be another size than its label, which is how sprites
 * stay on whole pixels when someone asks for 24.
 */
export type XcursorImage = Bitmap & { nominal?: number };

/** `steps` is one entry per frame, each holding every size. */
export function xcursor(steps: XcursorImage[][], fps: number) {
  const delay = steps.length > 1 ? Math.round(1000 / fps) : 0;
  // Grouped by size, so each size reads as one run of frames.
  const images = steps[0].flatMap((_, size) => steps.map((step) => step[size]));
  const start = FILE_HEADER + TOC_ENTRY * images.length;
  const out = new Uint8Array(
    images.reduce(
      (sum, { size }) => sum + IMAGE_HEADER + size * size * 4,
      start
    )
  );
  const view = new DataView(out.buffer);
  const write = (at: number, values: number[]) =>
    values.forEach((value, i) => view.setUint32(at + i * 4, value, true));

  out.set([0x58, 0x63, 0x75, 0x72]); // "Xcur"
  write(4, [FILE_HEADER, FILE_VERSION, images.length]);
  let at = start;
  images.forEach(({ size, nominal = size, hotspot, data }, i) => {
    write(FILE_HEADER + i * TOC_ENTRY, [IMAGE, nominal, at]);
    const [x, y] = hotspot.map((value) =>
      Math.max(0, Math.min(size - 1, Math.round(value)))
    );
    write(at, [IMAGE_HEADER, IMAGE, nominal, 1, size, size, x, y, delay]);
    at += IMAGE_HEADER;
    // ARGB with alpha in the high byte, which little-endian stores as BGRA.
    // X Render expects the colours already multiplied by the alpha.
    for (let p = 0; p < size * size * 4; p += 4) {
      const alpha = data[p + 3];
      out[at + p] = Math.round((data[p + 2] * alpha) / 255);
      out[at + p + 1] = Math.round((data[p + 1] * alpha) / 255);
      out[at + p + 2] = Math.round((data[p] * alpha) / 255);
      out[at + p + 3] = alpha;
    }
    at += size * size * 4;
  });
  return out;
}

/**
 * What Linux calls each pointer. The first name is the file and the rest link
 * to it: X11 cursor font names, CSS keywords, KDE's names, and the hashes old
 * toolkits make by fingerprinting a cursor's bitmap. The hashes were checked
 * against the lists two established themes ship:
 * https://github.com/ful1e5/Bibata_Cursor/blob/main/configs/normal/x.build.toml
 * https://github.com/varlesh/volantes-cursors/blob/master/src/cursorList
 */
export const XCURSOR_NAMES: Record<Role, string[]> = {
  arrow: [
    "left_ptr",
    "default",
    "arrow",
    "top_left_arrow",
    "context-menu",
    "copy",
    "alias",
    "link",
    "1081e37283d90000800003c07f3ef6bf",
    "6407b0e94181790501fd1e167b474872",
    "3085a0e285430894940527032f8b26df",
    "640fb0e74195791501fd1ed57b41487f",
  ],
  hand: [
    "hand2",
    "pointer",
    "hand",
    "hand1",
    "pointing_hand",
    "9d800788f1b08800ae810202380a0822",
    "e29285e634086352946a0e7090d73106",
  ],
  text: ["xterm", "text", "ibeam", "vertical-text"],
  wait: ["watch", "wait"],
  progress: [
    "left_ptr_watch",
    "progress",
    "half-busy",
    "00000000000000020006000e7e9ffc3f",
    "08e8e1c95fe2fc01f976f1e063a24ccd",
    "3ecb610c1bf2410f44200f48c40d3599",
  ],
  help: [
    "question_arrow",
    "help",
    "whats_this",
    "left_ptr_help",
    "dnd-ask",
    "5c6cd98b3f3ebcb1f9c7f1c204630408",
    "d9ce0ab605698f320427677b458ad60b",
  ],
  crosshair: [
    "crosshair",
    "cross",
    "tcross",
    "cross_reverse",
    "diamond_cross",
    "cell",
    "plus",
    "color-picker",
  ],
  "not-allowed": [
    "crossed_circle",
    "not-allowed",
    "no-drop",
    "forbidden",
    "circle",
    "dnd-no-drop",
    "03b6e0fcb3499374a867c041f52298f0",
  ],
  move: [
    "fleur",
    "move",
    "all-scroll",
    "size_all",
    "4498f0e0c1937ffe01fd06f973665830",
    "9081237383d90e509aa00f00170e968f",
  ],
  "ns-resize": [
    "sb_v_double_arrow",
    "ns-resize",
    "n-resize",
    "s-resize",
    "row-resize",
    "v_double_arrow",
    "double_arrow",
    "top_side",
    "bottom_side",
    "size_ver",
    "split_v",
    "00008160000006810000408080010102",
    "2870a09082c103050810ffdffffe0204",
  ],
  "ew-resize": [
    "sb_h_double_arrow",
    "ew-resize",
    "e-resize",
    "w-resize",
    "col-resize",
    "h_double_arrow",
    "left_side",
    "right_side",
    "size_hor",
    "split_h",
    "028006030e0e7ebffc7f7070c0600140",
    "14fef782d02440884392942c11205230",
  ],
  "nwse-resize": [
    "bd_double_arrow",
    "nwse-resize",
    "nw-resize",
    "se-resize",
    "top_left_corner",
    "bottom_right_corner",
    "size_fdiag",
    "c7088f0f3e6c8088236ef8e1e3e70000",
  ],
  "nesw-resize": [
    "fd_double_arrow",
    "nesw-resize",
    "ne-resize",
    "sw-resize",
    "top_right_corner",
    "bottom_left_corner",
    "size_bdiag",
    "fcf1c3c7cd4491d801f1e1c78f100000",
  ],
  grab: ["openhand", "grab"],
  grabbing: [
    "closedhand",
    "grabbing",
    "dnd-move",
    "dnd-none",
    "dnd-copy",
    "dnd-link",
    "fcf21c00b30f7e3f83fe0dfd12e71cff",
    "b66166c04f8c3109214a4fbd64a50fc8",
    "a2a266d0498c3104214a47bd64ab0fc8",
  ],
  pen: ["pencil", "draft", "draft_large", "draft_small"],
  up: ["center_ptr", "up_arrow", "up-arrow", "sb_up_arrow"],
};

/** The theme's folder, which is also what `gsettings` calls it. */
export const themeFolder = (name: string) =>
  name
    .normalize("NFKD")
    .replace(/[^\w -]/g, "")
    .trim()
    .replace(/\s+/g, "-") || "Cursor";

/** A theme folder as tar entries, ready to unpack into ~/.icons. */
export function xcursorTheme(
  name: string,
  cursors: { role: Role; bytes: Uint8Array }[],
  readme: string
): TarEntry[] {
  const folder = themeFolder(name);
  const encoder = new TextEncoder();
  // Anything this theme doesn't draw comes from the one it inherits.
  const index = `[Icon Theme]
Name=${name.replace(/[\r\n]+/g, " ")}
Comment=From Cursor Gallery (MIT)
Inherits=Adwaita
`;
  return [
    { path: `${folder}/`, type: "folder" },
    {
      path: `${folder}/index.theme`,
      type: "file",
      bytes: encoder.encode(index),
    },
    {
      path: `${folder}/README.txt`,
      type: "file",
      bytes: encoder.encode(readme),
    },
    { path: `${folder}/cursors/`, type: "folder" },
    ...cursors.flatMap(({ role, bytes }): TarEntry[] => {
      const [file, ...aliases] = XCURSOR_NAMES[role];
      return [
        { path: `${folder}/cursors/${file}`, type: "file", bytes },
        ...aliases.map(
          (alias): TarEntry => ({
            path: `${folder}/cursors/${alias}`,
            type: "link",
            target: file,
          })
        ),
      ];
    }),
  ];
}
