import sharp from "sharp";
import { fallback, packRules } from "./pack-rules";
import { ROLES, ROLE_IDS } from "./roles";
import { stillMarkup, svgFile } from "./render";
import type { Pack } from "./load";
import type { Art } from "./types";

/** PNG instead of SVG, which Safari draws blurry on dense screens. */
async function png(art: Art, size: number) {
  const data = await sharp(
    Buffer.from(svgFile(art, { inner: stillMarkup(art), size }))
  )
    .png({ compressionLevel: 9, palette: true })
    .toBuffer();
  return `url("data:image/png;base64,${data.toString("base64")}")`;
}

/** `--gallery-arrow: …` and friends, one custom property per role. */
export async function packVariables(pack: Pack, size = 32) {
  const lines = await Promise.all(
    ROLE_IDS.map(async (role) => {
      const art = pack.roles[role];
      if (!art) return "";
      const [x, y] = art.hotspot.map((v) => Math.round((v / art.box) * size));
      const [one, two] = await Promise.all([
        png(art, size),
        png(art, size * 2),
      ]);
      return `  --${pack.id}-${role}: image-set(${one} 1x, ${two} 2x) ${x} ${y}, ${fallback(role)};`;
    })
  );
  return `:root {\n${lines.filter(Boolean).join("\n")}\n}\n`;
}

export async function packCss(pack: Pack) {
  const variables = await packVariables(pack);
  const rules = packRules((role) =>
    pack.roles[role] ? `var(--${pack.id}-${role})` : undefined
  );
  const usage = ROLE_IDS.filter((role) => pack.roles[role])
    .map((role) => ` *   --${pack.id}-${role}`.padEnd(34) + ROLES[role].label)
    .join("\n");
  return `/**
 * ${pack.name}, a pointer pack from Cursor Gallery. MIT licensed.
 *
 * Import it once and the whole page uses it. For your own elements, use the
 * variables: .handle { cursor: var(--${pack.id}-grab); }
 *
${usage}
 */
${variables}
/* Touch screens have no pointer, and forced colors means someone chose theirs. */
@media (hover: hover) and (forced-colors: none) {
${rules.replace(/^/gm, "  ")}
}
`;
}
