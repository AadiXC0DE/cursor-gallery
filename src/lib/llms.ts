import { COLLECTIONS } from "@/content/collections";
import { FAQ } from "@/content/faq";
import { GAMES } from "@/content/games";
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

Without React: every cursor and effect page has a dependency-free HTML snippet. A cursor's snippet on its own: ${SITE.url}/snippet/<id>.txt

As a computer's own pointer, every pack, mix, collection and cursor downloads for three systems. The files are made in the browser and there is never an installer program:

- Windows: a pack is a zip with \`install.inf\`; right-click it and choose Install. A single cursor is a .cur or .ani file. ${SITE.url}/use/windows
- Linux: a .tar.gz with an Xcursor theme for \`~/.icons\`. ${SITE.url}/use/linux
- macOS: a .cape file for the free app Mousecape, because macOS can't change the pointer's shape by itself. ${SITE.url}/use/mac

The Linux and macOS files are checked against the published formats, and have not been tried on a full Linux desktop or a real Mac yet.

Drawings: ${SITE.url}/art/<id>.svg (still) and ${SITE.url}/art/<id>.live.svg (animated). A pack's pointers: ${SITE.url}/art/<pack>~<role>.svg

As data: ${SITE.url}/cursors.json lists every cursor, pack and effect. ${SITE.url}/llms-full.txt has every install command, guide and answer in one file.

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

## Collections

${COLLECTIONS.map((c) => `- [${c.name}](${SITE.url}/collections/${c.id}): ${c.about}`).join("\n")}

## Games

Played with the pointer, in the browser.

${GAMES.map((g) => `- [${g.name}](${SITE.url}/play/${g.id}): ${g.about}`).join("\n")}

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
- [Resources](${SITE.url}/resources): other people's cursor libraries, themes and tools

## Journal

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

## Every guide

${PLATFORMS.map((p) =>
  [
    `### ${p.title}`,
    `${SITE.url}/use/${p.id}`,
    p.answer,
    p.steps.map((s, i) => `${i + 1}. ${s.title}. ${s.text}`).join("\n"),
    ...(p.code ?? []).map(
      (c) => `${c.title}:\n\n\`\`\`${c.language}\n${c.code}\n\`\`\``
    ),
    (p.notes ?? []).map((note) => `- ${note}`).join("\n"),
    p.source ? `Source: [${p.source.label}](${p.source.url})` : "",
  ]
    .filter(Boolean)
    .join("\n\n")
).join("\n\n")}

## Questions and answers

${Object.values(FAQ)
  .flat()
  .map(({ q, a }) => `### ${q}\n\n${a}`)
  .join("\n\n")}
`;
}
