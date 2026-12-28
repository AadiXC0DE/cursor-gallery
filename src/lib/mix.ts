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
