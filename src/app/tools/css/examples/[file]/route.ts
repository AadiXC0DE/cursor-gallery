import { findArt } from "@/lib/art/load";
import { svgFile } from "@/lib/art/render";

/** Small cursors for the CSS checker's examples. The ones in /art are 240 wide. */
const SIZES: Record<string, [art: string, size: number]> = {
  "sword.svg": ["sword", 32],
  "penguin.svg": ["penguin", 32],
  "wand.svg": ["wand", 64],
};

export const dynamic = "force-static";
export const dynamicParams = false;

export const generateStaticParams = () =>
  Object.keys(SIZES).map((file) => ({ file }));

export async function GET(
  _: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const [id, size] = SIZES[(await params).file] ?? [];
  const art = id && findArt(id);
  if (!art) return new Response("Not found", { status: 404 });
  return new Response(svgFile(art, { size }), {
    headers: { "Content-Type": "image/svg+xml; charset=utf-8" },
  });
}
