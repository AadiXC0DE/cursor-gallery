/**
 * Redraws the pictures in the README from the current drawings.
 *
 *   npx tsx tools/readme-images.ts
 *
 * The banner's lettering uses Segoe UI, so run it on Windows.
 */
import sharp from "sharp";
import { GROUNDS } from "../src/lib/art/grounds";
import { getCursor, getPacks } from "../src/lib/art/load";
import { stillMarkup } from "../src/lib/art/render";
import type { Art } from "../src/lib/art/types";
import { WALL } from "../src/lib/featured";

const nested = (art: Art, x: number, y: number, size: number) =>
  `<svg x="${x}" y="${y}" width="${size}" height="${size}" viewBox="0 0 ${art.box} ${art.box}" fill="none" overflow="visible">${stillMarkup(art)}</svg>`;

const save = async (name: string, w: number, h: number, body: string) => {
  await sharp(
    Buffer.from(
      `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">${body}</svg>`
    )
  )
    .png({ palette: true, colors: 256 })
    .toFile(`docs/${name}.png`);
  console.log(`docs/${name}.png`);
};

const tile = (art: Art, ground: string, x: number, y: number, size: number) =>
  `<rect x="${x}" y="${y}" width="${size}" height="${size}" fill="${ground}"/>${nested(art, x + size * 0.21, y + size * 0.21, size * 0.58)}`;

async function main() {
  const wall = WALL.flatMap((id) => getCursor(id) ?? []);

  const side = 160;
  const strip = wall.slice(0, 10);
  const word = (text: string, y: number, fill: string) =>
    `<text x="800" y="${y}" text-anchor="middle" font-family="Segoe UI" font-weight="900" font-style="italic" font-size="128" letter-spacing="-6" fill="${fill}">${text}</text>`;
  await save(
    "banner",
    1600,
    side * 2 + 340,
    `<rect width="1600" height="100%" fill="#070707"/>
    ${strip.map((c, i) => tile(c, GROUNDS[c.ground], i * side, 0, side)).join("")}
    ${word("CURSORS THAT", side + 150, "#fafafa")}${word("COMMAND ATTENTION", side + 270, "#9a9a9a")}
    ${wall
      .slice(10, 20)
      .map((c, i) => tile(c, GROUNDS[c.ground], i * side, side + 340, side))
      .join("")}`
  );

  const size = 200;
  await save(
    "cursors",
    size * 8,
    size * 4,
    wall
      .slice(0, 32)
      .map((c, i) =>
        tile(
          c,
          GROUNDS[c.ground],
          (i % 8) * size,
          Math.floor(i / 8) * size,
          size
        )
      )
      .join("")
  );

  const packs = getPacks();
  const faces = ["arrow", "hand", "wait", "grab", "pen"] as const;
  const wide = 800;
  const tall = 190;
  await save(
    "packs",
    wide * 2,
    Math.ceil(packs.length / 2) * tall,
    packs
      .map((pack, i) => {
        // An odd one out gets the whole row.
        const full = i === packs.length - 1 && packs.length % 2 === 1;
        const x = (i % 2) * wide;
        const y = Math.floor(i / 2) * tall;
        const step = (full ? wide * 2 : wide) / faces.length;
        return `<rect x="${x}" y="${y}" width="${full ? wide * 2 : wide}" height="${tall}" fill="${GROUNDS[pack.ground]}"/>${faces
          .map((role, n) => {
            const art = pack.roles[role];
            return art
              ? nested(art, x + step * n + (step - 104) / 2, y + 43, 104)
              : "";
          })
          .join("")}`;
      })
      .join("")
  );
}

void main();
