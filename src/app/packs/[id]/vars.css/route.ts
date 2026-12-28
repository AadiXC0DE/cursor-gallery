import { getPack, getPacks } from "@/lib/art/load";
import { packVariables } from "@/lib/art/pack-css";

export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => getPacks().map(({ id }) => ({ id }));

export async function GET(
  _: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const pack = getPack((await params).id);
  if (!pack) return new Response("Not found", { status: 404 });
  return new Response(await packVariables(pack), {
    headers: { "Content-Type": "text/css; charset=utf-8" },
  });
}
