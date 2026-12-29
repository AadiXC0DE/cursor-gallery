import { PLATFORMS } from "@/content/platforms";
import { getCursors, getPacks } from "@/lib/art/load";
import { getPosts } from "@/lib/journal";
import { SITE } from "@/lib/site";
import { EFFECTS } from "@/registry/effects";

const intro = () => `# Cursor Gallery

> ${getCursors().length} animated cursors, ${getPacks().length} pointer packs and ${EFFECTS.length} cursor effects. Free, MIT licensed, no runtime dependencies. For React, plain HTML, CSS, Windows, macOS (through Mousecape) and Linux.

## How to install

React (any project set up for the shadcn CLI):

\`\`\`bash
npx shadcn@latest add ${SITE.url}/registry/<name>
\`\`\`

- Cursor: \`<name>\` is the cursor id, for example \`penguin\`. Adds \`components/cursor/penguin.tsx\` and \`components/cursor/custom-cursor.tsx\`. Mount once in the root layout: \`<CustomCursor cursor={PenguinCursor} />\`. The component name is the id in PascalCase plus "Cursor".
- Pack: \`pack-<id>\`. Adds one CSS file; import it once. It defines \`--<id>-<role>\` custom properties for use in \`cursor\`. Also hosted at ${SITE.url}/packs/<id>/cursors.css
- Effect: \`effect-<id>\`. Mount \`<CursorEffect effect={fn} options={{}} />\`. Each effect is a function that returns its own cleanup, so it also works outside React.

Namespace for components.json: \`"@cursor-gallery": "${SITE.url}/r/{name}.json"\`

Without React: every cursor and effect page has a dependency-free HTML snippet.

Drawings: ${SITE.url}/art/<id>.svg (still) and ${SITE.url}/art/<id>.live.svg (animated).

Accessibility: custom cursors override the visitor's pointer size and contrast settings. Prefer them on expressive pages, not on forms or tools.
`;

export function llmsText() {
  return `${intro()}
## Cursors

${getCursors()
  .map((c) => `- [${c.name}](${SITE.url}/cursors/${c.id}): ${c.about}`)
  .join("\n")}

## Packs

${getPacks()
  .map((p) => `- [${p.name}](${SITE.url}/packs/${p.id}): ${p.about}`)
  .join("\n")}

## Effects

${EFFECTS.map((e) => `- [${e.name}](${SITE.url}/effects/${e.id}): ${e.about}`).join("\n")}

## Tools

All free, all in the browser. Files are never uploaded.

- [Converter](${SITE.url}/tools/convert): PNG, SVG, JPG, WebP, GIF, .cur, .ani or .ico in; .cur, .ani, PNG, a frame strip or CSS out, with a hotspot picker
- [Mouse test](${SITE.url}/tools/mouse-test): five buttons, accidental double clicks, scroll direction and an estimate of the polling rate
- [Cursor CSS checker](${SITE.url}/tools/css): finds what is wrong with a \`cursor\` declaration and writes a fixed one
- [Studio](${SITE.url}/studio): make a cursor from a shape or an image
- [Pixel editor](${SITE.url}/studio/pixels): draw an animated pixel cursor

## Guides

- [Docs](${SITE.url}/docs): installing on the web, Windows, macOS and Linux
${PLATFORMS.map((p) => `- [${p.title}](${SITE.url}/use/${p.id}): ${p.answer}`).join("\n")}
- [CSS cursors](${SITE.url}/css-cursors): every value of the cursor property
- [Mix](${SITE.url}/mix): combine pointers from different packs
- [Museum](${SITE.url}/museum): history of the pointer from 1968
${getPosts()
  .map((p) => `- [${p.title}](${SITE.url}/journal/${p.slug}): ${p.summary}`)
  .join("\n")}
`;
}

export function llmsFullText() {
  const add = (name: string) =>
    `npx shadcn@latest add ${SITE.url}/registry/${name}`;
  return `${intro()}
## Every cursor

${getCursors()
  .map(
    (c) => `### ${c.name} (\`${c.id}\`)
${c.about}. Tags: ${c.tags.join(", ")}. Clicks at ${c.hotspot.join(", ")} of ${c.box}.
\`${add(c.id)}\``
  )
  .join("\n\n")}

## Every pack

${getPacks()
  .map(
    (p) => `### ${p.name} (\`pack-${p.id}\`)
${p.about}
Roles: ${Object.keys(p.roles).join(", ")}
\`${add(`pack-${p.id}`)}\``
  )
  .join("\n\n")}

## Every effect

${EFFECTS.map(
  (e) => `### ${e.name} (\`effect-${e.id}\`)
${e.about} Kind: ${e.kind}. Function: \`${e.fn}\`.
Options: ${e.options.map((o) => `${o.key} (default ${JSON.stringify(o.value)})`).join(", ")}
\`${add(`effect-${e.id}`)}\``
).join("\n\n")}
`;
}
