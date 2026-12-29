/** The little pictures in the studio's libraries come as one file each. */
export const SHEET_COLUMNS = 20;
/** Twice the size they are shown at. */
export const SHEET_CELL = 72;

export type SheetName = "all" | "pixels" | "packs";

/** On the packs' sheet: a column for each role and a row for each pack. */
export const PACK_CELL = 64;

/** Named after the build, so a cached sheet never meets newer positions. */
export const sheetUrl = (name: SheetName) =>
  `/sheets/${name}.webp?v=${process.env.BUILD}`;

/** Where picture `at` of `count` sits, as a CSS background. */
export function sheetCell(at: number, count: number) {
  const rows = Math.ceil(count / SHEET_COLUMNS);
  const x = (at % SHEET_COLUMNS) / (SHEET_COLUMNS - 1);
  const y = Math.floor(at / SHEET_COLUMNS) / Math.max(1, rows - 1);
  return {
    backgroundImage: "var(--sheet)",
    backgroundSize: `${SHEET_COLUMNS * 100}% ${rows * 100}%`,
    backgroundPosition: `${x * 100}% ${y * 100}%`,
  };
}

/**
 * How far down the packs' sheet pack number `at` sits. The picture repeats, so
 * counting past the last pack comes round to the first, like a reel.
 */
export const packRow = (at: number, packs: number) =>
  `${(at / Math.max(1, packs - 1)) * 100}%`;

/** One role of one pack, by their places in the lists, as a CSS background. */
export const packCell = (
  role: number,
  pack: number,
  roles: number,
  packs: number
) => ({
  backgroundImage: `url("${sheetUrl("packs")}")`,
  backgroundSize: `${roles * 100}% ${packs * 100}%`,
  backgroundPositionX: `${(role / Math.max(1, roles - 1)) * 100}%`,
  backgroundPositionY: packRow(pack, packs),
});
