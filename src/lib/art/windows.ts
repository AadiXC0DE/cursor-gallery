import { ROLES, SCHEME_ORDER, type Role } from "./roles";

/** One rendered size of a cursor: RGBA, top row first. */
export interface Bitmap {
  size: number;
  data: Uint8Array | Uint8ClampedArray;
  hotspot: [number, number];
}

const HEADER = 40;

/** 32-bit BMP body as it appears inside a .cur: BGRA, bottom row first. */
function dib({ size, data }: Bitmap) {
  const maskStride = Math.ceil(size / 32) * 4;
  const out = new Uint8Array(HEADER + size * size * 4 + maskStride * size);
  const view = new DataView(out.buffer);
  view.setUint32(0, HEADER, true);
  view.setInt32(4, size, true);
  view.setInt32(8, size * 2, true); // Colour rows plus mask rows.
  view.setUint16(12, 1, true);
  view.setUint16(14, 32, true);
  view.setUint32(20, size * size * 4 + maskStride * size, true);
  for (let y = 0; y < size; y++) {
    const row = size - 1 - y;
    for (let x = 0; x < size; x++) {
      const from = (y * size + x) * 4;
      const to = HEADER + (row * size + x) * 4;
      out[to] = data[from + 2];
      out[to + 1] = data[from + 1];
      out[to + 2] = data[from];
      out[to + 3] = data[from + 3];
      // The 1-bit mask is a fallback for old GDI paths that ignore alpha.
      if (data[from + 3] < 128)
        out[HEADER + size * size * 4 + row * maskStride + (x >> 3)] |=
          0x80 >> (x & 7);
    }
  }
  return out;
}

/** A Windows .cur holding every size given. */
export function cur(bitmaps: Bitmap[]) {
  const images = bitmaps.map(dib);
  const head = 6 + 16 * bitmaps.length;
  const out = new Uint8Array(
    head + images.reduce((sum, image) => sum + image.length, 0)
  );
  const view = new DataView(out.buffer);
  view.setUint16(2, 2, true); // Type 2 is a cursor; 1 would be an icon.
  view.setUint16(4, bitmaps.length, true);
  let offset = head;
  bitmaps.forEach(({ size, hotspot }, i) => {
    const at = 6 + i * 16;
    out[at] = out[at + 1] = size === 256 ? 0 : size;
    view.setUint16(at + 4, Math.min(size - 1, Math.round(hotspot[0])), true);
    view.setUint16(at + 6, Math.min(size - 1, Math.round(hotspot[1])), true);
    view.setUint32(at + 8, images[i].length, true);
    view.setUint32(at + 12, offset, true);
    out.set(images[i], offset);
    offset += images[i].length;
  });
  return out;
}

const ascii = (text: string) =>
  Uint8Array.from(text, (letter) => letter.charCodeAt(0));

function chunk(id: string, body: Uint8Array) {
  // RIFF chunks are padded to an even length, but the size excludes the pad.
  const out = new Uint8Array(8 + body.length + (body.length % 2));
  out.set(ascii(id));
  new DataView(out.buffer).setUint32(4, body.length, true);
  out.set(body, 8);
  return out;
}

function concat(parts: Uint8Array[]) {
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}

/** A Windows .ani. Each frame is a complete .cur; timing is in 1/60ths. */
export function ani(steps: Bitmap[][], fps: number) {
  const header = new Uint8Array(36);
  const view = new DataView(header.buffer);
  view.setUint32(0, 36, true);
  view.setUint32(4, steps.length, true);
  view.setUint32(8, steps.length, true);
  view.setUint32(28, Math.max(1, Math.round(60 / fps)), true);
  view.setUint32(32, 1, true); // Frames are cursors, not raw bitmaps.
  return chunk(
    "RIFF",
    concat([
      ascii("ACON"),
      chunk("anih", header),
      chunk(
        "LIST",
        concat([
          ascii("fram"),
          ...steps.map((step) => chunk("icon", cur(step))),
        ])
      ),
    ])
  );
}

export interface SchemeFile {
  role: Role;
  file: string;
}

/**
 * The install.inf Windows runs from the right-click menu. It copies the files
 * to %SystemRoot%\Cursors and registers them as a named scheme.
 */
export function installInf(name: string, files: SchemeFile[]) {
  const folder = name.replace(/[^\w ]/g, "");
  const path = (role: Role) => {
    const match = files.find((file) => file.role === role);
    return match ? `%10%\\%CUR_DIR%\\${match.file}` : "";
  };
  const values = files
    .filter(({ role }) => ROLES[role].windows)
    .map(
      ({ role, file }) =>
        `HKCU,"Control Panel\\Cursors","${ROLES[role].windows}",0x00020000,"%10%\\%CUR_DIR%\\${file}"`
    );
  return [
    `; ${name}, from Cursor Gallery (MIT)`,
    `; Right-click this file and choose Install, then sign out and back in`,
    `; or reopen Mouse Properties > Pointers.`,
    ``,
    `[Version]`,
    `signature="$CHICAGO$"`,
    ``,
    `[DefaultInstall]`,
    `CopyFiles = Scheme.Cur`,
    `AddReg = Scheme.Reg, Apply.Reg`,
    ``,
    `[DestinationDirs]`,
    `Scheme.Cur = 10,"%CUR_DIR%"`,
    ``,
    `[Scheme.Reg]`,
    `HKCU,"Control Panel\\Cursors\\Schemes","%SCHEME_NAME%",0x00020000,"${SCHEME_ORDER.map(path).join(",")}"`,
    ``,
    `[Apply.Reg]`,
    `HKCU,"Control Panel\\Cursors",,0x00020000,"%SCHEME_NAME%"`,
    ...values,
    ``,
    `[Scheme.Cur]`,
    ...files.map(({ file }) => `"${file}"`),
    ``,
    `[Strings]`,
    `CUR_DIR = "Cursors\\${folder}"`,
    `SCHEME_NAME = "${name}"`,
    ``,
  ].join("\r\n");
}
