import type { MetadataRoute } from "next";
import { SITE } from "@/lib/site";

// Search engines and AI agents are both welcome, registry included.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: `${SITE.url}/sitemap.xml`,
    host: SITE.url,
  };
}
