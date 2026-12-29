<a href="https://cursor-gallery.vercel.app"><img src="docs/banner.png" alt="Cursor Gallery: cursors, pointer packs and effects" /></a>

![Cursors being thrown about, a crowd of arrows that follows the pointer, effects, the pixel editor and a cat breaking a vase](docs/demo.webp)

# Cursor Gallery

**[cursor-gallery.vercel.app](https://cursor-gallery.vercel.app)**

Your pointer is on screen all day and almost nobody designs it. This is a few hundred that somebody did.

**Take one**

- **[Cursors](https://cursor-gallery.vercel.app/cursors).** Animated drawings, each with something to do when it meets a link. Hover one on the site and it comes with you. There are [collections](https://cursor-gallery.vercel.app/collections) if you'd rather have a set.
- **[Pointer packs](https://cursor-gallery.vercel.app/packs).** Seventeen pointers each: arrow, link, text, busy, all the resizes. Recolour one and install it on Windows, or use it on a site with one CSS file.
- **[Effects](https://cursor-gallery.vercel.app/effects).** Trails, fields and pointers that react. Tune them live and copy the code with your settings in it.

**Make one**

- **[Studio](https://cursor-gallery.vercel.app/studio).** Start from any cursor in the gallery, a shape or your own image. Recolour it, make it move, set the exact pixel that clicks, then export `.ani`, `.cur`, SVG, PNG or CSS.
- **[Pixel editor](https://cursor-gallery.vercel.app/studio/pixels).** Draw frame by frame and leave with an animated `.ani`.
- **[Mix](https://cursor-gallery.vercel.app/mix).** The arrow from one pack, the hand from another, the egg that hatches while you wait from a third.

**Fix the one you have**

- **[Converter](https://cursor-gallery.vercel.app/tools/convert).** PNG, SVG, GIF, `.cur` and `.ani`, in any direction, in your browser.
- **[Mouse test](https://cursor-gallery.vercel.app/tools/mouse-test).** Buttons, accidental double clicks, wheel and polling rate.
- **[CSS checker](https://cursor-gallery.vercel.app/tools/css).** Why your custom cursor doesn't show up, and a line that does.

**Stay a while**

- **[Museum](https://cursor-gallery.vercel.app/museum).** Pointers from 1968 to now, and you can use every one.
- **[Play](https://cursor-gallery.vercel.app/play).** Seven games with no controls but your mouse. In one of them you are a dog. In another you are the red dot, and there is a cat.
- **[Journal](https://cursor-gallery.vercel.app/journal)**, a live [reference for the CSS `cursor` property](https://cursor-gallery.vercel.app/css-cursors), and a hand-checked list of [everyone else's good work](https://cursor-gallery.vercel.app/resources).

Free, MIT licensed, no runtime dependencies.

[![CI](https://github.com/AadiXC0DE/cursor-gallery/actions/workflows/ci.yml/badge.svg)](https://github.com/AadiXC0DE/cursor-gallery/actions/workflows/ci.yml)

![A few of the cursors](docs/cursors.png)

## Use one

**React**, in any project set up for the shadcn CLI:

```bash
npx shadcn@latest add https://cursor-gallery.vercel.app/registry/penguin
```

```tsx
import { CustomCursor } from "@/components/cursor/custom-cursor";
import PenguinCursor from "@/components/cursor/penguin";

// Once, inside <body>
<CustomCursor cursor={PenguinCursor} />;
```

The files are copied into your project and React is their only import. Moving the mouse never re-renders anything.

**Effects** are `effect-<name>`:

```bash
npx shadcn@latest add https://cursor-gallery.vercel.app/registry/effect-silk
```

```tsx
<CursorEffect effect={silk} options={{ width: 20 }} />
```

**Packs** are real CSS cursors, so they need no JavaScript at all:

```css
@import url("https://cursor-gallery.vercel.app/packs/gallery/cursors.css");

.handle {
  cursor: var(--gallery-grab);
}
```

**No build step?** Every cursor and effect page has an HTML tab with one snippet to paste. There is also a bookmarklet for each cursor, to try it on any website.

**On your desktop.** Every pack, mix and cursor downloads for three systems, and each file is made in the browser:

- **Windows:** `.ani` or `.cur`, and packs as a zip with an `install.inf`.
- **Linux:** an Xcursor theme in a `.tar.gz`, to unpack into `~/.icons`.
- **macOS:** a `.cape` for [Mousecape](https://github.com/sdmj76/Mousecape-swiftUI), a free app. macOS can't change the pointer's shape without one.

The Linux and Mac files are tested against the published formats, but nobody has yet tried them on a real Linux desktop or a real Mac. If one misbehaves, please open an issue. [The guide](https://cursor-gallery.vercel.app/journal/put-one-on-your-computer) has the steps.

![Pointer packs](docs/packs.png)

## Use it from a coding agent

Add the registry to `components.json` once:

```json
{
  "registries": {
    "@cursor-gallery": "https://cursor-gallery.vercel.app/r/{name}.json"
  }
}
```

Then `npx shadcn@latest add @cursor-gallery/rubber-duck` works, and so does the [shadcn MCP server](https://ui.shadcn.com/docs/mcp). There is a plain-text index at [/llms.txt](https://cursor-gallery.vercel.app/llms.txt).

## Before you ship one

A custom cursor overrides the size and contrast someone may have set on their own pointer, and no website can tell that they did. Everything here does nothing on touch screens and respects reduced motion, but where you use it is up to you. Portfolios, games and launch pages: yes. Checkouts and tools people use all day: please don't. [More on that](https://cursor-gallery.vercel.app/journal/before-you-replace-the-pointer).

## Draw one

A cursor is a single file. Put an SVG in `art/cursors/`, add a few attributes for the motion, and the site makes the page, the React component, the HTML, the stills and the Windows files from it.

```svg
<g data-loop="rotate: -6 6 -6" data-dur="1.2" data-dur-hover="0.6">…</g>
```

You can also draw a sprite as text, in a `.pix` file. [docs/drawing.md](docs/drawing.md) has the format and what we look for, and [CONTRIBUTING.md](CONTRIBUTING.md) has the rest.

## Run it

```bash
git clone https://github.com/AadiXC0DE/cursor-gallery.git
cd cursor-gallery
npm install
npm run dev
```

| Where                      | What                                                        |
| -------------------------- | ----------------------------------------------------------- |
| `art/cursors`, `art/packs` | The drawings. Everything else is made from these            |
| `src/lib/art`              | Reads them and writes React, HTML, CSS, SVG, `.cur`, `.ani` |
| `src/registry/effects`     | Effects, one file each                                      |
| `src/content`              | Journal posts and the resources list                        |
| `tools/sheet.ts`           | Renders drawings to a PNG without a browser                 |

Built with Next.js and Tailwind.

## License

[MIT](LICENSE), drawings included. Use them for anything.
