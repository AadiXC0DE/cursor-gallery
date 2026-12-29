import { execFileSync } from "child_process";
import fs from "fs";
import os from "os";
import path from "path";
import { gunzipSync, gzipSync } from "fflate";
import { describe, expect, it } from "vitest";
import { tar, type TarEntry } from "./tar";

const text = (bytes: Uint8Array) =>
  new TextDecoder().decode(bytes).replace(/\0[^]*$/, "");

const ENTRIES: TarEntry[] = [
  { path: "Arcade/", type: "folder" },
  {
    path: "Arcade/index.theme",
    type: "file",
    bytes: new TextEncoder().encode("[Icon Theme]\n"),
  },
  { path: "Arcade/full", type: "file", bytes: new Uint8Array(512).fill(7) },
  { path: "Arcade/default", type: "link", target: "full" },
];

/** Reads an archive back without sharing any code with the writer. */
function untar(bytes: Uint8Array) {
  const found = [];
  let at = 0;
  while (bytes[at]) {
    const block = bytes.slice(at, at + 512);
    const octal = (from: number, length: number) =>
      parseInt(text(block.slice(from, from + length)), 8);
    const sum = block.reduce(
      (total, byte, i) => total + (i >= 148 && i < 156 ? 32 : byte),
      0
    );
    const size = octal(124, 12);
    found.push({
      path: text(block.slice(0, 100)),
      mode: octal(100, 8),
      size,
      checksum: octal(148, 8) === sum,
      flag: text(block.slice(156, 157)),
      target: text(block.slice(157, 257)),
      magic: text(block.slice(257, 263)),
      bytes: bytes.slice(at + 512, at + 512 + size),
    });
    at += 512 + Math.ceil(size / 512) * 512;
  }
  return { found, end: at };
}

describe("tar", () => {
  const archive = tar(ENTRIES, new Date(1_700_000_000_000));

  it("reads back with every checksum right", () => {
    const { found } = untar(gunzipSync(gzipSync(archive)));
    expect(found.map(({ path, flag }) => [path, flag])).toEqual([
      ["Arcade/", "5"],
      ["Arcade/index.theme", "0"],
      ["Arcade/full", "0"],
      ["Arcade/default", "2"],
    ]);
    for (const entry of found) {
      expect(entry.checksum).toBe(true);
      expect(entry.magic).toBe("ustar");
    }
    expect(text(found[1].bytes)).toBe("[Icon Theme]\n");
    expect(found[2].size).toBe(512);
    expect(found[3]).toMatchObject({ target: "full", size: 0 });
  });

  it("ends in two empty blocks", () => {
    const { end } = untar(archive);
    expect(archive.length).toBe(end + 1024);
    expect(archive.slice(end).every((byte) => byte === 0)).toBe(true);
  });

  it("refuses a path that doesn't fit", () => {
    expect(() => tar([{ path: "x".repeat(101), type: "folder" }])).toThrow();
  });

  it("is an archive the system's own tar can list", () => {
    const folder = fs.mkdtempSync(path.join(os.tmpdir(), "tar-"));
    try {
      fs.writeFileSync(path.join(folder, "a.tar.gz"), gzipSync(archive));
      const list = execFileSync("tar", ["-tzf", "a.tar.gz"], {
        cwd: folder,
        encoding: "utf8",
      });
      expect(list.trim().split(/\r?\n/)).toEqual(
        ENTRIES.map((entry) => entry.path)
      );
    } finally {
      fs.rmSync(folder, { recursive: true });
    }
  });
});
