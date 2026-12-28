import type { Role } from "./roles";

/** Which elements get which pointer when a pack covers a whole page. */
export const PACK_RULES: [Role, string][] = [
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

/** `cursor` rules for a page, given what each role should be set to. */
export const packRules = (value: (role: Role) => string | undefined) =>
  PACK_RULES.flatMap(([role, selector]) => {
    const cursor = value(role);
    return cursor ? [`${selector} {\n  cursor: ${cursor};\n}`] : [];
  }).join("\n");

/** What to fall back to while an image loads, or if it never does. */
export const fallback = (role: Role) =>
  ({ arrow: "default", hand: "pointer", pen: "crosshair", up: "default" })[
    role as string
  ] ?? role;
