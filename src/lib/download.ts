import { gzipSync, zipSync, strToU8 } from "fflate";
import { frames, svgFile } from "@/lib/art/render";
import { ROLES, ROLE_IDS, type Role } from "@/lib/art/roles";
import type { Art } from "@/lib/art/types";
import { recolor } from "@/lib/color";
import { ani, cur, installInf, type Bitmap } from "@/lib/art/windows";
// Types only: the Linux and Mac writers load when someone asks for one.
import type { CapeCursor } from "@/lib/art/cape";
import type { XcursorImage } from "@/lib/art/xcursor";

/** Windows picks the closest size, so ship one for each common scale. */
const SIZES = [32, 48, 64, 96];
const FPS = 15;
const MAX_FRAMES = 45;

export type System = "windows" | "linux" | "mac";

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

/** Where the hotspot lands once the drawing is `size` pixels wide. */
const hotspotAt = (art: Art, size: number) =>
  art.hotspot.map(
    (value) => ((value + art.bleed) / (art.box + art.bleed * 2)) * size
  ) as [number, number];

/** The drawing as a .cur, or an .ani when it moves. */
export async function windowsCursor(art: Art, scale = 1) {
  const { inner, fps } = frames(art, { fps: FPS, max: MAX_FRAMES });
  // Animations carry fewer sizes, since every frame repeats all of them.
  const sizes = (inner.length > 1 ? SIZES.slice(0, 3) : SIZES).map((size) =>
    Math.round(size * scale)
  );
  const steps: Bitmap[][] = [];
  for (const frame of inner)
    steps.push(
      await Promise.all(
        sizes.map((size) =>
          rasterize(
            svgFile(art, { inner: frame, size }),
            size,
            hotspotAt(art, size)
          )
        )
      )
    );
  return steps.length > 1
    ? { type: "ani" as const, bytes: ani(steps, fps) }
    : { type: "cur" as const, bytes: cur(steps[0]) };
}

/** The drawing as an Xcursor file, for Linux. */
export async function linuxCursor(art: Art) {
  const { xcursor, XCURSOR_SIZES } = await import("@/lib/art/xcursor");
  const { inner, fps } = frames(art, { fps: FPS, max: MAX_FRAMES });
  const side = art.box + art.bleed * 2;
  const steps: XcursorImage[][] = [];
  for (const frame of inner)
    steps.push(
      await Promise.all(
        XCURSOR_SIZES.map(async (nominal) => {
          // A 16 pixel sprite can't be 24 wide without some pixels doubling.
          const size = art.pixelated
            ? side * Math.max(1, Math.round(nominal / side))
            : nominal;
          const svg = svgFile(art, { inner: frame, size });
          return {
            ...(await rasterize(svg, size, hotspotAt(art, size))),
            nominal,
          };
        })
      )
    );
  return xcursor(steps, fps);
}

/** The drawing as one entry in a Mousecape cape. */
export async function macCursor(art: Art, role: Role): Promise<CapeCursor> {
  const { CAPE_FRAMES, CAPE_POINTS, CAPE_SCALES } =
    await import("@/lib/art/cape");
  let { inner, fps } = frames(art, { fps: FPS, max: MAX_FRAMES });
  // Mousecape stops at 24 frames, so a long loop gets slower ones instead of
  // being cut short or hurried along.
  if (inner.length > CAPE_FRAMES)
    ({ inner, fps } = frames(art, {
      fps: (FPS * CAPE_FRAMES) / inner.length,
      max: CAPE_FRAMES,
    }));
  const images: Uint8Array[] = [];
  for (const scale of CAPE_SCALES) {
    const size = CAPE_POINTS * scale;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size * inner.length;
    const context = canvas.getContext("2d")!;
    const pictures = await Promise.all(
      inner.map((frame) =>
        rasterize(svgFile(art, { inner: frame, size }), size)
      )
    );
    pictures.forEach(({ data }, i) =>
      context.putImageData(
        new ImageData(new Uint8ClampedArray(data), size, size),
        0,
        i * size
      )
    );
    const blob = await new Promise<Blob | null>((done) =>
      canvas.toBlob(done, "image/png")
    );
    if (!blob) throw new Error("The browser refused to write that PNG");
    images.push(new Uint8Array(await blob.arrayBuffer()));
  }
  return {
    role,
    frames: inner.length,
    fps,
    hotspot: hotspotAt(art, CAPE_POINTS),
    images,
  };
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
`;

/** Every role as a Windows cursor, plus the installer and a readme. */
export async function packZip(
  pack: Pack,
  colors: [string, string][] = [],
  onProgress?: Progress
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

const LINUX_README = (name: string, folder: string) => `${name}
From Cursor Gallery (https://cursor-gallery.vercel.app)
MIT licensed. Use it anywhere.

LINUX
1. Put this folder in ~/.icons, so that ~/.icons/${folder}/index.theme exists.
2. Choose "${name}" in GNOME Tweaks under Appearance, or in Plasma's System
   Settings under Cursors. GNOME can also do it from a terminal:
   gsettings set org.gnome.desktop.interface cursor-theme '${folder}'
3. Sign out and back in if some apps keep the old pointer.

To go back, choose the theme you had before. GNOME's is called Adwaita.
`;

type Pack = {
  name: string;
  /** The drawing to use for each role, as in /art/<id>.svg. */
  art: Partial<Record<Role, string>>;
};
type Progress = (done: number, total: number) => void;

/** A Linux cursor theme, ready to unpack into ~/.icons. */
export async function packTarGz(
  pack: Pack,
  colors: [string, string][] = [],
  onProgress?: Progress
) {
  const [{ tar }, { themeFolder, xcursorTheme }] = await Promise.all([
    import("@/lib/art/tar"),
    import("@/lib/art/xcursor"),
  ]);
  const roles = ROLE_IDS.filter((role) => pack.art[role]);
  const cursors = [];
  for (const [i, role] of roles.entries()) {
    onProgress?.(i, roles.length);
    const art = await fetchArt(pack.art[role]!, colors);
    cursors.push({ role, bytes: await linuxCursor(art) });
  }
  const readme = LINUX_README(pack.name, themeFolder(pack.name));
  return gzipSync(tar(xcursorTheme(pack.name, cursors, readme)));
}

/** A cape for Mousecape. `id` names it in the app's library. */
export async function packCape(
  id: string,
  pack: Pack,
  colors: [string, string][] = [],
  onProgress?: Progress
) {
  const { cape, CAPE_NAMES } = await import("@/lib/art/cape");
  const roles = ROLE_IDS.filter(
    (role) => pack.art[role] && CAPE_NAMES[role].length
  );
  const cursors = [];
  for (const [i, role] of roles.entries()) {
    onProgress?.(i, roles.length);
    const art = await fetchArt(pack.art[role]!, colors);
    cursors.push(await macCursor(art, role));
  }
  return cape(id, pack.name, cursors);
}

/** Makes a whole pack for one system and saves it as `file`. */
export async function savePack(
  system: System,
  file: string,
  pack: Pack,
  colors: [string, string][] = [],
  onProgress?: Progress
) {
  if (system === "linux")
    save(
      `${file}.tar.gz`,
      await packTarGz(pack, colors, onProgress),
      "application/gzip"
    );
  else if (system === "mac")
    save(
      `${file}.cape`,
      await packCape(file, pack, colors, onProgress),
      "application/octet-stream"
    );
  else
    save(
      `${file}.zip`,
      await packZip(pack, colors, onProgress),
      "application/zip"
    );
}

const title = (id: string) =>
  id.replace(
    /(^|-)(\w)/g,
    (_, dash, letter) => `${dash && " "}${letter.toUpperCase()}`
  );

/**
 * One cursor. Linux and Mac load themes rather than loose files, so there it
 * is a theme that only changes the arrow.
 */
export async function saveCursor(system: System, id: string) {
  if (system !== "windows")
    return savePack(system, id, { name: title(id), art: { arrow: id } });
  const { type, bytes } = await windowsCursor(await fetchArt(id));
  save(`${id}.${type}`, bytes, "application/octet-stream");
}

/** Several cursors in one download, to choose between by hand. */
export async function saveCursors(
  system: System,
  file: string,
  ids: string[],
  onProgress?: (done: number) => void
) {
  if (system === "windows")
    return save(
      `${file}.zip`,
      await cursorZip(ids, onProgress),
      "application/zip"
    );
  if (system === "mac") {
    const files: Record<string, Uint8Array> = {};
    for (const [i, id] of ids.entries()) {
      onProgress?.(i + 1);
      files[`${id}.cape`] = strToU8(
        await packCape(id, { name: title(id), art: { arrow: id } })
      );
    }
    return save(`${file}.zip`, zipSync(files, { level: 6 }), "application/zip");
  }
  const [{ tar }, { themeFolder, xcursorTheme }] = await Promise.all([
    import("@/lib/art/tar"),
    import("@/lib/art/xcursor"),
  ]);
  const entries = [];
  for (const [i, id] of ids.entries()) {
    onProgress?.(i + 1);
    const name = title(id);
    entries.push(
      ...xcursorTheme(
        name,
        [{ role: "arrow", bytes: await linuxCursor(await fetchArt(id)) }],
        LINUX_README(name, themeFolder(name))
      )
    );
  }
  save(`${file}.tar.gz`, gzipSync(tar(entries)), "application/gzip");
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
