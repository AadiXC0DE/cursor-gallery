/** The little pictures in the studio's libraries come as one file each. */
export const SHEET_COLUMNS = 20;
/** Twice the size they are shown at. */
export const SHEET_CELL = 72;

export type SheetName = "all" | "pixels";

export const sheetUrl = (name: SheetName) => `/sheets/${name}.webp`;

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
