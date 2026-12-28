import sharp from "sharp";
import { ROLES, ROLE_IDS, type Role } from "./roles";
import { stillMarkup, svgFile } from "./render";
import type { Pack } from "./load";
import type { Art } from "./types";

const FALLBACK: Partial<Record<Role, string>> = {
  arrow: "default",
  hand: "pointer",
  pen: "crosshair",
  up: "default",
};
const fallback = (role: Role) => FALLBACK[role] ?? role;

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

/** Which elements get which pointer when a pack covers a whole site. */
const SELECTORS: [Role, string][] = [
  ["arrow", "html"],
  ["text", "p, h1, h2, h3, h4, h5, h6, li, blockquote, td, th, dd, dt"],
  [
    "text",
    'input:not([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"]), textarea, [contenteditable="true"]',
  ],
  [
    "hand",
    'a[href], a[href] *, button, button *, select, summary, label, [role="button"], input:is([type="button"], [type="submit"], [type="reset"], [type="checkbox"], [type="radio"], [type="range"], [type="color"], [type="file"])',
  ],
  ["progress", '[aria-busy="true"]'],
  ["not-allowed", ':disabled, :disabled *, [aria-disabled="true"]'],
];

export async function packCss(pack: Pack) {
  const variables = await packVariables(pack);
  const rules = SELECTORS.filter(([role]) => pack.roles[role]).map(
    ([role, selector]) =>
      `${selector} {\n  cursor: var(--${pack.id}-${role});\n}`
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
${rules.join("\n").replace(/^/gm, "  ")}
}
`;
}
