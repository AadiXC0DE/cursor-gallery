/**
 * Crawls a running build and complains about anything a search engine, an
 * answer engine or a visitor would trip over.
 *
 *   npm run build && npm start &
 *   npx tsx tools/audit.ts http://localhost:3000
 *
 * Exits with 1 when something is wrong, so CI can hold the line.
 */
const base = (process.argv[2] ?? "http://localhost:3000").replace(/\/$/, "");
const SITE =
  process.env.NEXT_PUBLIC_SITE_URL ?? "https://cursor-gallery.vercel.app";

const problems: string[] = [];
const report = (page: string, text: string) =>
  problems.push(`${page.padEnd(42)} ${text}`);

const decode = (text: string) =>
  text
    .replace(/&amp;/g, "&")
    .replace(/&#x27;|&#39;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

const pick = (html: string, pattern: RegExp) => {
  const match = html.match(pattern)?.[1];
  return match === undefined ? undefined : decode(match).trim();
};

async function pool<T>(
  items: T[],
  size: number,
  work: (item: T) => Promise<unknown>
) {
  const queue = [...items];
  await Promise.all(
    Array.from({ length: size }, async () => {
      for (let item = queue.shift(); item !== undefined; item = queue.shift())
        await work(item);
    })
  );
}

async function main() {
  const sitemap = await (await fetch(`${base}/sitemap.xml`)).text();
  const paths = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => url.replace(SITE, "") || "/"
  );
  const titles = new Map<string, string>();
  const descriptions = new Map<string, string>();
  const links = new Map<string, string>();
  const incoming = new Set<string>(["/"]);
  const types = new Map<string, number>();

  await pool(paths, 8, async (path) => {
    const response = await fetch(base + path, { redirect: "manual" });
    if (response.status !== 200) return report(path, `is a ${response.status}`);
    const html = await response.text();

    const title = pick(html, /<title>([^<]*)<\/title>/) ?? "";
    if (title.length < 15 || title.length > 75)
      report(path, `title is ${title.length} long: ${title}`);
    if (titles.has(title))
      report(path, `shares a title with ${titles.get(title)}`);
    titles.set(title, path);

    const description =
      pick(html, /<meta name="description" content="([^"]*)"/) ?? "";
    if (description.length < 50 || description.length > 200)
      report(path, `description is ${description.length} long`);
    if (descriptions.has(description))
      report(
        path,
        `shares a description with ${descriptions.get(description)}`
      );
    descriptions.set(description, path);

    const canonical = pick(html, /<link rel="canonical" href="([^"]*)"/);
    if (canonical?.replace(/\/$/, "") !== (SITE + path).replace(/\/$/, ""))
      report(path, `canonical is ${canonical}`);
    if (/<meta name="robots" content="[^"]*noindex/.test(html))
      report(path, "is in the sitemap but asks not to be indexed");
    if (!/property="og:image" content="/.test(html))
      report(path, "has no share image");

    const headings = html.match(/<h1[\s>]/g)?.length ?? 0;
    if (headings !== 1) report(path, `has ${headings} h1 elements`);
    for (const [tag] of html.matchAll(/<img\b[^>]*>/g))
      if (!/\balt=/.test(tag))
        report(path, `image without alt: ${tag.slice(0, 80)}`);

    for (const [, json] of html.matchAll(
      /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g
    )) {
      try {
        const data = JSON.parse(json);
        for (const item of data["@graph"] ?? [data])
          types.set(item["@type"], (types.get(item["@type"]) ?? 0) + 1);
      } catch {
        report(path, "has structured data that isn't valid JSON");
      }
    }

    for (const [, href] of html.matchAll(
      /<a\b[^>]*\shref="(\/[^"#?]*)[^"]*"/g
    )) {
      const target = decode(href).replace(/(.)\/$/, "$1");
      if (!links.has(target)) links.set(target, path);
      if (target !== path) incoming.add(target);
    }
  });

  const known = new Set(paths);
  await pool(
    [...links].filter(([target]) => !known.has(target)),
    8,
    async ([target, from]) => {
      const { status } = await fetch(base + target, { method: "HEAD" });
      if (status >= 400) report(from, `links to ${target}, a ${status}`);
    }
  );
  for (const path of paths)
    if (!incoming.has(path)) report(path, "has no links pointing to it");

  for (const path of [
    "/llms.txt",
    "/llms-full.txt",
    "/robots.txt",
    "/cursors.json",
    "/search.json",
    "/r/registry.json",
    "/r/penguin.json",
    "/registry/pack-gallery",
    "/registry/effect-silk",
    "/packs/gallery/cursors.css",
    "/art/penguin.live.svg",
    "/snippet/penguin.txt",
    "/journal/feed.xml",
    // Version 1 addresses that are out in the world.
    "/registry/dot-ring",
    "/registry/custom-cursor",
  ]) {
    const { status } = await fetch(base + path);
    if (status !== 200) report(path, `is a ${status}`);
  }

  console.log(`${paths.length} pages, ${links.size} distinct internal links`);
  console.log(
    `Structured data: ${[...types].map(([type, count]) => `${type} ${count}`).join(", ")}`
  );
  if (problems.length) {
    console.error(
      `\n${problems.length} problems\n${problems.sort().join("\n")}`
    );
    process.exit(1);
  }
  console.log("Nothing to complain about.");
}

void main();
