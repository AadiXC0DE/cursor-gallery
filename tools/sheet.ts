/**
 * Renders drawings to a PNG so you can look at them without a browser.
 *
 *   npx tsx tools/sheet.ts cursors [id ...] [--out sheet.png]
 *   npx tsx tools/sheet.ts pack <id> [--out sheet.png]
 *   npx tsx tools/sheet.ts frames <id | pack/role> [--hover] [--out sheet.png]
 *
 * Every drawing appears large on its ground colour and at real size (32px) on
 * white and on black, which is where most of them will actually be seen.
 */
import sharp from "sharp";
import { GROUNDS } from "../src/lib/art/grounds";
import { getCursors, getPack } from "../src/lib/art/load";
import { frames, stillMarkup } from "../src/lib/art/render";
import type { Art } from "../src/lib/art/types";

const args = process.argv.slice(2);
const flag = (name: string) => {
  const at = args.indexOf(`--${name}`);
  if (at < 0) return undefined;
  return args.splice(at, name === "out" ? 2 : 1)[1] ?? "yes";
};
const out = flag("out") ?? "sheet.png";
const hover = flag("hover") !== undefined;
const [mode, ...ids] = args;

const CELL = 168;
const cell = (art: Art, ground: string, label: string, inner: string) => {
  const nested = (x: number, y: number, size: number) =>
    `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 ${art.box} ${art.box}" fill="none" overflow="visible">${inner}</svg>`;
  const [hx, hy] = art.hotspot.map((v) => (v / art.box) * 96);
  return `<rect width="${CELL}" height="${CELL}" fill="${ground}"/>
    ${nested(8, 8, 96)}
    <circle cx="${8 + hx}" cy="${8 + hy}" r="2.5" fill="none" stroke="#f0f" stroke-width="1"/>
    <rect x="116" y="8" width="44" height="58" fill="#fff"/><rect x="116" y="70" width="44" height="58" fill="#0a0a0a"/>
    ${nested(122, 21, 32)}${nested(122, 83, 32)}
    <rect y="${CELL - 22}" width="${CELL}" height="22" fill="#000"/>
    <text x="8" y="${CELL - 7}" font-family="Segoe UI, sans-serif" font-size="12" fill="#fff">${label}</text>`;
};

async function main() {
  let cells: string[] = [];
  if (mode === "frames") {
    const [id, role] = ids[0].split("/");
    const art = role
      ? getPack(id)?.roles[role as "arrow"]
      : getCursors().find((cursor) => cursor.id === id);
    if (!art) throw new Error(`Nothing called ${ids[0]}`);
    const set = frames(art, { fps: 10, max: 30, hover });
    cells = set.inner.map((inner, i) =>
      cell(art, "#8a8f98", `${ids[0]} ${i + 1}/${set.inner.length}`, inner)
    );
  } else if (mode === "pack") {
    const pack = getPack(ids[0]);
    if (!pack) throw new Error(`No pack called ${ids[0]}`);
    cells = Object.entries(pack.roles).map(([role, art]) =>
      cell(art, GROUNDS[pack.ground], role, stillMarkup(art))
    );
  } else {
    cells = getCursors()
      .filter((cursor) => !ids.length || ids.includes(cursor.id))
      .map((cursor) =>
        cell(cursor, GROUNDS[cursor.ground], cursor.id, stillMarkup(cursor))
      );
  }
  const columns = Math.min(8, cells.length);
  const width = columns * (CELL + 4);
  const height = Math.ceil(cells.length / columns) * (CELL + 4);
  const body = cells
    .map(
      (inner, i) =>
        `<g transform="translate(${(i % columns) * (CELL + 4)} ${Math.floor(i / columns) * (CELL + 4)})">${inner}</g>`
    )
    .join("");
  await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}"><rect width="100%" height="100%" fill="#333"/>${body}</svg>`
    )
  )
    .png()
    .toFile(out);
  console.log(`${cells.length} drawings, ${width} by ${height}, ${out}`);
}

void main();
