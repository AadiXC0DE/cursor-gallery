import { zipSync, strToU8 } from "fflate";
import { frames, svgFile } from "@/lib/art/render";
import { ROLES, ROLE_IDS, type Role } from "@/lib/art/roles";
import type { Art } from "@/lib/art/types";
import { recolor } from "@/lib/color";
import { ani, cur, installInf, type Bitmap } from "@/lib/art/windows";

/** Windows picks the closest size, so ship one for each common scale. */
const SIZES = [32, 48, 64, 96];
const FPS = 15;

export async function rasterize(
  svg: string,
  size: number,
  hotspot: [number, number] = [0, 0]
): Promise<Bitmap> {
  const image = new Image();
  image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  await image.decode();
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  const context = canvas.getContext("2d", { willReadFrequently: true })!;
  context.drawImage(image, 0, 0, size, size);
  return { size, hotspot, data: context.getImageData(0, 0, size, size).data };
}

/** The drawing as a .cur, or an .ani when it moves. */
export async function windowsCursor(art: Art, scale = 1) {
  const { inner, fps } = frames(art, { fps: FPS, max: 45 });
  // Animations carry fewer sizes, since every frame repeats all of them.
  const sizes = (inner.length > 1 ? SIZES.slice(0, 3) : SIZES).map((size) =>
    Math.round(size * scale)
  );
  const steps: Bitmap[][] = [];
  for (const frame of inner)
    steps.push(
      await Promise.all(
        sizes.map((size) =>
          rasterize(svgFile(art, { inner: frame, size }), size, [
            ((art.hotspot[0] + art.bleed) / (art.box + art.bleed * 2)) * size,
            ((art.hotspot[1] + art.bleed) / (art.box + art.bleed * 2)) * size,
          ])
        )
      )
    );
  return steps.length > 1
    ? { type: "ani" as const, bytes: ani(steps, fps) }
    : { type: "cur" as const, bytes: cur(steps[0]) };
}

export async function fetchArt(
  id: string,
  colors: [from: string, to: string][] = []
): Promise<Art> {
  const response = await fetch(`/art/${id}.art.json`);
  if (!response.ok) throw new Error(`No drawing called ${id}`);
  const text = await response.text();
  return JSON.parse(colors.length ? recolor(text, colors) : text);
}

export function save(name: string, bytes: Uint8Array | string, type: string) {
  const blob = new Blob([bytes as BlobPart], { type });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}

const README = (name: string) => `${name}
A pointer pack from Cursor Gallery (https://cursor-gallery.vercel.app)
MIT licensed. Use it anywhere.

WINDOWS
1. Unzip this folder somewhere.
2. Right-click install.inf and choose Install. On Windows 11 it is under
   "Show more options".
3. Open Settings > Bluetooth & devices > Mouse > Additional mouse settings
   > Pointers, pick "${name}" under Scheme and press OK.

To go back, choose "Windows Default" in the same place.

MACOS AND LINUX
macOS has no built-in way to install pointers. The free app Mousecape-swiftUI
(github.com/sdmj76/Mousecape-swiftUI, macOS 14 or later) imports .cur and
.ani files. On Linux, win2xcur (github.com/quantum5/win2xcur) turns them into
an Xcursor theme.
`;

/** Every role as a Windows cursor, plus the installer and a readme. */
export async function packZip(
  pack: {
    name: string;
    /** The drawing to use for each role, as in /art/<id>.svg. */
    art: Partial<Record<Role, string>>;
  },
  colors: [string, string][] = [],
  onProgress?: (done: number, total: number) => void
) {
  const roles = ROLE_IDS.filter((role) => pack.art[role]);
  const files: Record<string, Uint8Array> = {};
  const installed: { role: Role; file: string }[] = [];
  for (const [i, role] of roles.entries()) {
    onProgress?.(i, roles.length);
    const art = await fetchArt(pack.art[role]!, colors);
    const { type, bytes } = await windowsCursor(art);
    const file = `${role}.${type}`;
    files[file] = bytes;
    if (ROLES[role].windows) installed.push({ role, file });
  }
  files["install.inf"] = strToU8(installInf(pack.name, installed));
  files["README.txt"] = strToU8(README(pack.name).replace(/\n/g, "\r\n"));
  return zipSync(files, { level: 6 });
}

/** Several cursors in one zip, for choosing by hand in Mouse settings. */
export async function cursorZip(
  ids: string[],
  onProgress?: (done: number) => void
) {
  const files: Record<string, Uint8Array> = {};
  for (const [i, id] of ids.entries()) {
    onProgress?.(i + 1);
    const { type, bytes } = await windowsCursor(await fetchArt(id));
    files[`${id}.${type}`] = bytes;
  }
  files["README.txt"] = strToU8(
    `From Cursor Gallery (https://cursor-gallery.vercel.app). MIT licensed.

On Windows, open Settings > Bluetooth & devices > Mouse > Additional mouse
settings > Pointers. Choose a pointer in the list, press Browse and pick one
of these files.
`.replace(/\n/g, "\r\n")
  );
  return zipSync(files, { level: 6 });
}
