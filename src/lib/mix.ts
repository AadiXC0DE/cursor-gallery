import { ROLE_IDS, type Role } from "@/lib/art/roles";

/** Which pack each pointer comes from. */
export type Mix = Record<Role, string>;

/** "arcade.whiskers.arcade…", in role order, so a mix fits in a link. */
export const encodeMix = (mix: Mix) =>
  ROLE_IDS.map((role) => mix[role]).join(".");

/** Reads a link. Anything missing or misspelt falls back to the house pack. */
export function decodeMix(text: string, packs?: string[]): Mix {
  const parts = text.split(".");
  return Object.fromEntries(
    ROLE_IDS.map((role, i) => {
      const pack = parts[i];
      const known = /^[a-z0-9-]+$/.test(pack ?? "");
      return [
        role,
        known && (!packs || packs.includes(pack)) ? pack : "gallery",
      ];
    })
  ) as Mix;
}

export const NAME_LENGTH = 32;

/** One line, no control characters, short enough for a file name. */
export const cleanName = (name: string) =>
  name
    .replace(/[\s\p{C}]+/gu, " ")
    .trimStart()
    .slice(0, NAME_LENGTH);

/** The link to a mix. `set` is all it needs; the name comes along if there is one. */
export const mixQuery = (mix: Mix, name = "") => {
  const tidy = cleanName(name).trim();
  return `?set=${encodeMix(mix)}${tidy ? `&name=${encodeURIComponent(tidy)}` : ""}`;
};

/** What a link says, or null if it isn't a link to a mix. */
export function readMixLink(search: string, packs?: string[]) {
  const query = new URLSearchParams(search);
  const set = query.get("set");
  if (!set) return null;
  return {
    mix: decodeMix(set, packs),
    name: cleanName(query.get("name") ?? "").trim(),
  };
}
