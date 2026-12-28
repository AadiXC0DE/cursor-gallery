import { allRegistryNames, resolveRegistry } from "@/lib/registry";

// The shadcn convention: /r/<name>.json for items and /r/registry.json for
// the index. Namespaced installs (@cursor-gallery/<name>) resolve here.
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () =>
  allRegistryNames().map((name) => ({ name: `${name}.json` }));

export async function GET(
  _: Request,
  { params }: { params: Promise<{ name: string }> }
) {
  const name = (await params).name.replace(/\.json$/, "");
  const item = await resolveRegistry(name, "/r");
  return item
    ? Response.json(item)
    : Response.json({ error: "Not found" }, { status: 404 });
}
