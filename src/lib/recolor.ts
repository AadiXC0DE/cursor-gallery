import type { PackSummary } from "@/components/packs/specimen";
import { stillMarkup, svgFile } from "@/lib/art/render";
import type { Role } from "@/lib/art/roles";

/** Brings a zip library with it, so it waits until something needs drawing. */
const files = () => import("@/lib/download");

/** Bitmap to a PNG data address, which every browser accepts as a cursor. */
export async function pngUrl(svg: string, size: number) {
  const { rasterize } = await files();
  const { data } = await rasterize(svg, size);
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = size;
  canvas
    .getContext("2d")!
    .putImageData(new ImageData(new Uint8ClampedArray(data), size, size), 0, 0);
  return canvas.toDataURL("image/png");
}

export async function recolorRoles(
  pack: PackSummary,
  colors: [string, string][]
) {
  const { fetchArt } = await files();
  const entries = await Promise.all(
    pack.roles.map(async (role) => {
      const art = await fetchArt(`${pack.id}~${role}`, colors);
      const moving = role === "wait" || role === "progress";
      const image = svgFile(art, { motion: moving, size: 160 });
      const still = svgFile(art, { inner: stillMarkup(art), size: 64 });
      const [x, y] = art.hotspot.map((v) => Math.round((v / art.box) * 32));
      return [
        role,
        {
          image: `data:image/svg+xml;charset=utf-8,${encodeURIComponent(image)}`,
          cursor: `image-set(url("${await pngUrl(still, 32)}") 1x, url("${await pngUrl(still, 64)}") 2x) ${x} ${y}, auto`,
        },
      ] as const;
    })
  );
  return Object.fromEntries(entries) as Partial<
    Record<Role, { image: string; cursor: string }>
  >;
}
