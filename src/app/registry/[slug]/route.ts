import { allRegistryNames, resolveRegistry } from "@/lib/registry";

// Short install addresses, kept from version 1: /registry/<name>
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () =>
  allRegistryNames().map((slug) => ({ slug }));

export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string }> }
) {
  const item = await resolveRegistry((await params).slug, "/registry");
  return item
    ? Response.json(item)
    : Response.json({ error: "Not found" }, { status: 404 });
}
