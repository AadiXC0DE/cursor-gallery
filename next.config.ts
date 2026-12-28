import createMDX from "@next/mdx";
import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactCompiler: true,
  pageExtensions: ["ts", "tsx", "mdx"],
  serverExternalPackages: ["esbuild", "sharp"],
  async headers() {
    // Drawings, pack styles and registry items are meant to be hotlinked.
    return ["/art/:path*", "/packs/:id/:file.css", "/r/:path*"].map(
      (source) => ({
        source,
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      })
    );
  },
};

export default createMDX({
  // Named rather than imported, so Turbopack can load it.
  options: { remarkPlugins: ["remark-gfm"] },
})(nextConfig);
