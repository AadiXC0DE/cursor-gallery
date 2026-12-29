/**
 * Just enough tar to ship a Linux cursor theme: folders, files and symbolic
 * links, in the POSIX ustar layout.
 * https://pubs.opengroup.org/onlinepubs/9699919799/utilities/pax.html#tag_20_92_13_06
 */
export type TarEntry =
  | { path: string; type: "folder" }
  | { path: string; type: "file"; bytes: Uint8Array }
  /** `target` is relative to the folder the link sits in. */
  | { path: string; type: "link"; target: string };

const BLOCK = 512;
const FLAG = { file: "0", link: "2", folder: "5" };
const MODE = { file: 0o644, link: 0o777, folder: 0o755 };

const encoder = new TextEncoder();

function header(entry: TarEntry, size: number, seconds: number) {
  const out = new Uint8Array(BLOCK);
  const text = (at: number, length: number, value: string) => {
    const bytes = encoder.encode(value);
    if (bytes.length > length)
      throw new Error(`Too long for a tar header: ${value}`);
    out.set(bytes, at);
  };
  // Numbers are octal digits with a NUL after them.
  const octal = (at: number, length: number, value: number) =>
    text(at, length, value.toString(8).padStart(length - 1, "0"));

  text(0, 100, entry.path);
  octal(100, 8, MODE[entry.type]);
  octal(108, 8, 0);
  octal(116, 8, 0);
  octal(124, 12, size);
  octal(136, 12, seconds);
  text(148, 8, " ".repeat(8)); // The checksum counts itself as spaces.
  text(156, 1, FLAG[entry.type]);
  if (entry.type === "link") text(157, 100, entry.target);
  text(257, 6, "ustar");
  text(263, 2, "00");
  const sum = out.reduce((total, byte) => total + byte, 0);
  text(148, 8, `${sum.toString(8).padStart(6, "0")}\0 `);
  return out;
}

export function tar(entries: TarEntry[], date = new Date()) {
  const seconds = Math.floor(date.getTime() / 1000);
  const parts: Uint8Array[] = [];
  for (const entry of entries) {
    const bytes = entry.type === "file" ? entry.bytes : new Uint8Array();
    parts.push(header(entry, bytes.length, seconds), bytes);
    const spare = bytes.length % BLOCK;
    if (spare) parts.push(new Uint8Array(BLOCK - spare));
  }
  parts.push(new Uint8Array(BLOCK * 2)); // Two empty blocks end the archive.
  const out = new Uint8Array(parts.reduce((sum, p) => sum + p.length, 0));
  let offset = 0;
  for (const part of parts) {
    out.set(part, offset);
    offset += part.length;
  }
  return out;
}
