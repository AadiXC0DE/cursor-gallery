import type { TileCursor } from "@/components/hand/tile";
import type { PackSummary } from "@/components/packs/specimen";
import { getCursor, getCursors, type Cursor, type Pack } from "@/lib/art/load";
import type { Role } from "@/lib/art/roles";

/** Just what the browser needs, so drawings stay on the server. */
export const summarizeCursor = ({ id, name, ground }: Cursor): TileCursor => ({
  id,
  name,
  ground,
});

export const summarizePack = (pack: Pack): PackSummary => ({
  id: pack.id,
  name: pack.name,
  about: pack.about,
  ground: pack.ground,
  colors: pack.colors,
  roles: Object.keys(pack.roles) as Role[],
});

/** Tiles for a list of ids, skipping any that don't exist. */
export const tilesFor = (ids: string[]) =>
  ids.flatMap((id) => {
    const cursor = getCursor(id);
    return cursor ? [summarizeCursor(cursor)] : [];
  });

/** What the gallery filters by. */
export const browserEntries = () =>
  getCursors().map((cursor) => ({
    ...summarizeCursor(cursor),
    about: cursor.about,
    tags: cursor.tags,
  }));
