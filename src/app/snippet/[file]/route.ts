import { htmlSource } from "@/lib/art/html";
import { getCursor, getCursors } from "@/lib/art/load";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () =>
  getCursors().map(({ id }) => ({ file: `${id}.txt` }));

/** The HTML snippet on its own, for the picker and for agents. */
export async function GET(
  _: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const cursor = getCursor((await params).file.replace(/\.txt$/, ""));
  if (!cursor) return new Response("Not found", { status: 404 });
  return new Response(htmlSource(cursor, cursor.pixelated ? 32 : 34), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
