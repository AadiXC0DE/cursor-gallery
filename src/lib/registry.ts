import fs from "fs";
import path from "path";
import { getCursor, getCursors, getPack, getPacks } from "@/lib/art/load";
import { packCss } from "@/lib/art/pack-css";
import { componentName, reactSource } from "@/lib/art/react";
import { effectSource } from "@/lib/effects";
import { SITE } from "@/lib/site";
import { EFFECTS } from "@/registry/effects";

const ITEM = "https://ui.shadcn.com/schema/registry-item.json";
const REGISTRY = path.join(process.cwd(), "src", "registry");
const LEGACY = path.join(REGISTRY, "legacy");

export const HOST = "custom-cursor";
export const EFFECT_HOST = "cursor-effect";

const read = (file: string) =>
  fs.readFileSync(path.join(REGISTRY, file), "utf-8");

// `@components/` resolves to the components alias in the visitor's
// components.json, so files land next to their other components.
const file = (target: string, content: string) => ({
  path: `registry/${target}`,
  type: "registry:component",
  target: `@components/cursor/${target}`,
  content,
});

interface Item {
  name: string;
  title: string;
  description: string;
  docs?: string;
  categories?: string[];
  registryDependencies?: string[];
  dependencies?: string[];
  files: ReturnType<typeof file>[];
}

const legacyIds = () =>
  fs.existsSync(LEGACY)
    ? fs.readdirSync(LEGACY).map((name) => name.replace(/\.tsx$/, ""))
    : [];

const mountCursor = (component: string, id: string, extra = "") =>
  `Mount it once in your root layout, inside <body>:

import { CustomCursor } from "@/components/cursor/custom-cursor";
import ${component} from "@/components/cursor/${id}";

<CustomCursor cursor={${component}}${extra} />`;

/** One installable item, or null. `base` is the endpoint it was asked for on. */
async function buildItem(name: string, base: string): Promise<Item | null> {
  const dependency = (id: string) =>
    `${SITE.url}${base}/${id}${base === "/r" ? ".json" : ""}`;

  if (name === HOST)
    return {
      name,
      title: "Custom Cursor",
      description: "Follows the pointer and draws a cursor in its place.",
      files: [file(`${HOST}.tsx`, read("custom-cursor.tsx"))],
    };
  if (name === EFFECT_HOST)
    return {
      name,
      title: "Cursor Effect",
      description: "Runs a cursor effect for as long as it is mounted.",
      files: [
        file(`${EFFECT_HOST}.tsx`, read("cursor-effect.tsx")),
        file("effects/stage.ts", read("effects/stage.ts")),
      ],
    };

  const cursor = getCursor(name);
  if (cursor)
    return {
      name,
      title: cursor.name,
      description: cursor.about,
      categories: cursor.tags,
      docs: mountCursor(componentName(name), name),
      registryDependencies: [dependency(HOST)],
      files: [file(`${name}.tsx`, reactSource(cursor))],
    };

  const pack = name.startsWith("pack-") ? getPack(name.slice(5)) : undefined;
  if (pack)
    return {
      name,
      title: `${pack.name} pointer pack`,
      description: pack.about,
      categories: ["pack", ...pack.tags],
      docs: `Import it once in your root layout:

import "@/components/cursor/packs/${pack.id}.css";`,
      files: [file(`packs/${pack.id}.css`, await packCss(pack))],
    };

  const effect = EFFECTS.find(({ id }) => `effect-${id}` === name);
  if (effect)
    return {
      name,
      title: effect.name,
      description: effect.about,
      categories: ["effect", effect.kind, ...effect.tags],
      docs: `Mount it anywhere. It covers the page by default:

import { CursorEffect } from "@/components/cursor/cursor-effect";
import { ${effect.fn} } from "@/components/cursor/effects/${effect.id}";

<CursorEffect effect={${effect.fn}} />`,
      registryDependencies: [dependency(EFFECT_HOST)],
      files: [file(`effects/${effect.id}.ts`, effectSource(effect.id))],
    };

  // Retired in 2.0. Old install commands still work.
  if (legacyIds().includes(name)) {
    const source = fs.readFileSync(path.join(LEGACY, `${name}.tsx`), "utf-8");
    const component =
      source.match(/export default function (\w+)/)?.[1] ?? "Cursor";
    return {
      name,
      title: name,
      description: "From version 1. No longer in the gallery.",
      docs: mountCursor(component, name, " track"),
      dependencies: ["framer-motion"],
      registryDependencies: [dependency(HOST)],
      files: [file(`${name}.tsx`, source)],
    };
  }
  return null;
}

export const registryNames = () => [
  HOST,
  EFFECT_HOST,
  ...getCursors().map(({ id }) => id),
  ...getPacks().map(({ id }) => `pack-${id}`),
  ...EFFECTS.map(({ id }) => `effect-${id}`),
];

export const allRegistryNames = () => [
  "registry",
  ...registryNames(),
  ...legacyIds(),
];

/** `registry` is the index; anything else is one item with its source. */
export async function resolveRegistry(name: string, base: "/r" | "/registry") {
  if (name === "registry") {
    const items = await Promise.all(
      registryNames().map((id) => buildItem(id, base))
    );
    return {
      $schema: "https://ui.shadcn.com/schema/registry.json",
      name: "cursor-gallery",
      homepage: SITE.url,
      items: items.map((item) => ({
        ...item,
        type: "registry:component",
        // The index leaves the source out, as the schema expects.
        files: item!.files.map(({ path, type, target }) => ({
          path,
          type,
          target,
        })),
      })),
    };
  }
  const item = await buildItem(name, base);
  return item && { $schema: ITEM, type: "registry:component", ...item };
}
