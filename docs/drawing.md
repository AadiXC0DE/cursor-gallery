# Drawing a cursor

A cursor is one file. Drop an `.svg` (or a `.pix` sprite) in `art/cursors/` and the site builds everything else from it: the page, the React component, the HTML snippet, the still and moving SVGs, and the Windows `.cur` and `.ani` files. There is no code to write and no list to add it to.

Look at your work without starting the site:

```bash
npx tsx tools/sheet.ts cursors penguin carrot --out sheet.png
npx tsx tools/sheet.ts frames penguin --hover --out frames.png
npx tsx tools/sheet.ts pack gallery --out pack.png
npm test
```

The sheet shows each drawing large on its ground, and at its real 32px on white and on black. The pink ring is the hotspot. Judge the small ones first.

## SVG format

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 34 34" fill="none"
  data-name="Penguin"
  data-about="Waddles in a scarf and flaps hard over links"
  data-tags="animal winter"
  data-ground="sky"
  data-hotspot="17 17"
  data-added="2026-12-29">
  <defs>…gradients, clip paths…</defs>
  <g data-loop="rotate: -6 6 -6" data-dur="1.2" data-dur-hover="0.6" data-origin="17 29.4">…</g>
</svg>
```

On the root: `name`, `about` (one plain sentence, no full stop, under 80 characters, says what it does), `tags` (one to three, from the ones the gallery already filters by), `ground` (a colour name from `src/lib/art/grounds.ts`; it must make the drawing pop), `hotspot` (the pixel that clicks; defaults to the centre), `added` (today).

If something floats outside the box while idling, like a note leaving a cassette, set `data-bleed` to the units of room it needs. Pages let it overflow, but files would cut it off.

### Motion

Put these on any element. Values are lists of numbers; the browser moves through them.

| Attribute         | What it does                                                                                                   |
| ----------------- | -------------------------------------------------------------------------------------------------------------- |
| `data-loop`       | Runs forever. `x`, `y`, `rotate`, `scale`, `scaleX`, `scaleY`, `opacity`, `strokeDashoffset`, separated by `;` |
| `data-dur`        | Seconds for one loop (default 2)                                                                               |
| `data-ease`       | `linear`, `easeIn`, `easeOut`, `easeInOut` (default) or `step`; one value, or one per segment                  |
| `data-times`      | When each value lands, 0 to 1. Same count as the values                                                        |
| `data-delay`      | Seconds before it starts                                                                                       |
| `data-rest`       | The pose for stills and reduced motion, if the first frame is a bad one                                        |
| `data-loop-hover` | A different loop while the pointer is over a link or button                                                    |
| `data-dur-hover`  | A different speed while hovering                                                                               |
| `data-hover`      | A pose to spring to while hovering, for elements that don't loop. `"scale: 1.2; rotate: 8"`                    |
| `data-press`      | A pose to spring to while the button is held                                                                   |
| `data-origin`     | What it turns around, in view box units. Defaults to the centre                                                |

Rules that keep every output working:

- Never put a `transform` attribute on an element that also has motion. Wrap it in a `<g>`.
- One element can't have `data-loop` together with `data-hover` or `data-press`: the loop wins. Nest two groups.
- Tracks in one `data-loop` have the same number of values, or never change.
- Loops start and end on the same value unless the jump is hidden.
- No `<text>`, `<image>`, `<style>`, `<filter>`, `<foreignObject>` or scripts. Attributes only, double quoted.
- Give gradients short ids (`body`, `belly`). They are scoped per cursor for you.

### What good looks like

- It reads at 32px on white and on black. Big shapes, one clear silhouette, a darker edge or a light keyline. Details under 0.6 units vanish.
- It fills the box: aim for 26 to 32 of the 34 units on the long side.
- The idle loop is small and slow. Hover is the payoff, and it is about the object: a match lights, a snail pokes its eyes out.
- Something that points should click where it points. Put the tip near the top left and set the hotspot on it.
- Draw your own. No logos, no characters from games or films, nothing traced.

## Sprites

A `.pix` file is a sprite written as text. Usually 16 by 16.

```
name: Slime
about: Jiggles in place and splats over links
tags: pixel creature
ground: plum
hotspot: 8 8
added: 2026-12-29
fps: 4
hover-fps: 8
a: #2f7d32
b: #6ddc5a
c: #ffffff
---
....aaaa....
..aabbbbaa..
---
............
..aaaaaaaa..
---
hover
..a......a..
```

A single character with a colour is a palette entry. Every block after the header is a frame, `.` is transparent, and all rows are the same length. Frames that start with `hover` play while over a link; leave them out and hovering just runs the idle frames at `hover-fps`.

## Pointer packs

A pack is a folder in `art/packs/` with a `pack.json` and one drawing per role, named after it: `arrow`, `hand`, `text`, `wait`, `progress`, `help`, `crosshair`, `not-allowed`, `move`, `ns-resize`, `ew-resize`, `nwse-resize`, `nesw-resize`, `grab`, `grabbing`, `pen`, `up`. Use a 32 by 32 view box (or 16 by 16 sprites). Only `data-hotspot` is needed on the root; the rest lives in `pack.json`:

```json
{
  "name": "Gallery",
  "about": "One or two sentences on what the set is like",
  "tags": ["sharp", "high contrast"],
  "ground": "tomato",
  "added": "2026-12-29",
  "colors": { "Fill": "#111111", "Line": "#ffffff", "Accent": "#ff5436" }
}
```

`colors` names two to four hex values that appear literally in the drawings, so people can recolour the set. Write each one identically everywhere.

People use packs all day, on every background, so precision comes first:

- `arrow` clicks at its tip, near 4 3. `hand` clicks at the fingertip. `text`, `crosshair`, `wait`, `move`, the resizes and `not-allowed` click dead centre at 16 16. `pen` clicks at the nib, bottom left.
- `progress` and `help` are a smaller version of the arrow plus a badge at the bottom right.
- `wait` and `progress` are the only roles that must move. Keep the loop under two seconds.
- Everything needs a keyline or edge that survives both white and black.
- One hand drew the set: same line weight, corners, light and colours in every role. The four resizes are one drawing, turned.
