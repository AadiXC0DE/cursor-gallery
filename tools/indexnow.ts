/**
 * Tells Bing, Yandex and the others that share IndexNow what has changed, so
 * new cursors show up in hours instead of weeks. Runs after each deployment.
 *
 *   npx tsx tools/indexnow.ts [--dry]
 *
 * The key is public by design: it only proves we control the site, by being
 * served from it.
 */
import { SITE } from "../src/lib/site";

const KEY = "5619c4ae7444af3792de4e7fdda6f305";

async function main() {
  const sitemap = await (await fetch(`${SITE.url}/sitemap.xml`)).text();
  const urlList = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map(
    ([, url]) => url
  );
  console.log(`${urlList.length} pages`);
  if (process.argv.includes("--dry")) return;
  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({
      host: new URL(SITE.url).host,
      key: KEY,
      keyLocation: `${SITE.url}/${KEY}.txt`,
      urlList,
    }),
  });
  console.log(`IndexNow answered ${response.status}`);
  if (!response.ok) process.exit(1);
}

void main();
