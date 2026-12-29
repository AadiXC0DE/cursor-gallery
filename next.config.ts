import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  // Marks files that must match the page that asks for them.
  env: {
    BUILD: process.env.VERCEL_GIT_COMMIT_SHA?.slice(0, 8) ?? "local",
  },
  pageExtensions: ["ts", "tsx", "mdx"],
  serverExternalPackages: ["esbuild", "sharp"],
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
        ],
      },
      // Drawings, pack styles and registry items are meant to be hotlinked.
      ...[
        "/art/:path*",
        "/packs/:id/:file.css",
        "/r/:path*",
        "/cursors.json",
        "/snippet/:path*",
      ].map((source) => ({
        source,
        headers: [
          { key: "Access-Control-Allow-Origin", value: "*" },
          {
            key: "Cache-Control",
            value: "public, max-age=3600, stale-while-revalidate=604800",
          },
        ],
      })),
    ];
  },
};

export default createMDX({
  // Named rather than imported, so Turbopack can load it.
  options: { remarkPlugins: ["remark-gfm"] },
})(nextConfig);
