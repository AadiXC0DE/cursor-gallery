import sharp from "sharp";
import { getCursors } from "@/lib/art/load";
import { svgFile } from "@/lib/art/render";
import { SHEET_CELL, SHEET_COLUMNS } from "@/lib/sheet";

/**
 * Every still in one picture, built ahead of time. The studio shows hundreds
 * of them at once, and as separate drawings they weighed over a megabyte.
 */
export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () => [
  { name: "all.webp" },
  { name: "pixels.webp" },
];

export async function GET(
  _: Request,
  { params }: { params: Promise<{ name: string }> }
) {
  const { name } = await params;
  // The same order as the pages list them in.
  const cursors = getCursors().filter(
    ({ pixelated }) => name === "all.webp" || pixelated
  );
  const cells = await Promise.all(
    cursors.map(async (cursor, i) => ({
      input: await sharp(Buffer.from(svgFile(cursor, { size: SHEET_CELL })))
        .resize(SHEET_CELL, SHEET_CELL)
        .png()
        .toBuffer(),
      left: (i % SHEET_COLUMNS) * SHEET_CELL,
      top: Math.floor(i / SHEET_COLUMNS) * SHEET_CELL,
    }))
  );
  const sheet = await sharp({
    create: {
      width: SHEET_COLUMNS * SHEET_CELL,
      height: Math.ceil(cursors.length / SHEET_COLUMNS) * SHEET_CELL,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 },
    },
  })
    .composite(cells)
    .webp({ quality: 60, alphaQuality: 70, effort: 6 })
    .toBuffer();
  return new Response(new Uint8Array(sheet), {
    headers: { "Content-Type": "image/webp" },
  });
}
