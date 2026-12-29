import fs from "fs";
import path from "path";
import { parseArt, parseSprite, pressable } from "./parse";
import { ROLE_IDS, type Role } from "./roles";
import type { Ground } from "./grounds";
import type { Art } from "./types";

const ROOT = path.join(process.cwd(), "art");

export interface Cursor extends Art {
  name: string;
  about: string;
  tags: string[];
  ground: Ground;
  added: string;
}

export interface Pack {
  id: string;
  name: string;
  about: string;
  tags: string[];
  ground: Ground;
  added: string;
  /** Colours that can be swapped, by name. Each appears literally in the art. */
  colors: Record<string, string>;
  roles: Partial<Record<Role, Art>>;
}

function read(file: string, id: string): Art {
  const source = fs.readFileSync(file, "utf-8");
  return file.endsWith(".pix") ? parseSprite(id, source) : parseArt(id, source);
}

const isArt = (file: string) => /\.(svg|pix)$/.test(file);

function once<T>(load: () => T) {
  let value: T | undefined;
  // Read again on every request while developing, so edits show up.
  return () =>
    process.env.NODE_ENV === "development" ? load() : (value ??= load());
}

export const getCursors = once((): Cursor[] => {
  const folder = path.join(ROOT, "cursors");
  return fs
    .readdirSync(folder)
    .filter(isArt)
    .map((file) => {
      const drawn = read(path.join(folder, file), file.replace(/\.\w+$/, ""));
      const art = drawn.pixelated ? pressable(drawn) : drawn;
      const { meta } = art;
      return {
        ...art,
        name: meta.name,
        about: meta.about,
        tags: (meta.tags ?? "").split(/\s+/).filter(Boolean),
        ground: (meta.ground ?? "ink") as Ground,
        added: meta.added ?? "2026-01-12",
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
});

export const getPacks = once((): Pack[] => {
  const folder = path.join(ROOT, "packs");
  if (!fs.existsSync(folder)) return [];
  return fs
    .readdirSync(folder, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => {
      const dir = path.join(folder, entry.name);
      const info = JSON.parse(
        fs.readFileSync(path.join(dir, "pack.json"), "utf-8")
      );
      const roles: Pack["roles"] = {};
      for (const role of ROLE_IDS) {
        const file = [`${role}.svg`, `${role}.pix`].find((name) =>
          fs.existsSync(path.join(dir, name))
        );
        if (file)
          roles[role] = read(path.join(dir, file), `${entry.name}-${role}`);
      }
      return { id: entry.name, ...info, roles };
    });
});

export const getCursor = (id: string) =>
  getCursors().find((cursor) => cursor.id === id);
export const getPack = (id: string) =>
  getPacks().find((pack) => pack.id === id);

/** Drawings for the museum and the games, not in the gallery. */
export const getExtras = once((): Art[] => {
  const folder = path.join(ROOT, "extras");
  return fs
    .readdirSync(folder)
    .filter(isArt)
    .map((file) =>
      read(path.join(folder, file), `extras-${file.replace(/\.\w+$/, "")}`)
    );
});

/** Any drawing by its address: `penguin`, `arcade~hand` or `extras~alto`. */
export function findArt(address: string): Art | undefined {
  const [first, second] = address.split("~");
  if (!second) return getCursor(first);
  if (first === "extras")
    return getExtras().find(({ id }) => id === `extras-${second}`);
  return getPack(first)?.roles[second as Role];
}

export const allArt = () => [
  ...getCursors().map(({ id }) => id),
  ...getPacks().flatMap((pack) =>
    Object.keys(pack.roles).map((role) => `${pack.id}~${role}`)
  ),
  ...getExtras().map(({ id }) => id.replace("extras-", "extras~")),
];
