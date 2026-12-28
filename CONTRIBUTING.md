# Contributing

The most useful thing you can send is a drawing. You don't need to write any code for it.

## Send a cursor

1. Fork and clone, then `npm install`.
2. Add one file to `art/cursors/`. The file name becomes its address, so `art/cursors/toaster.svg` ends up at `/cursors/toaster`. The format is in [docs/drawing.md](docs/drawing.md).
3. Look at it at real size, on white and on black:

   ```bash
   npm run sheet -- cursors toaster --out toaster.png
   npm run sheet -- frames toaster --hover --out hover.png
   ```

4. Run `npm run dev` and pick it up at <http://localhost:3000/cursors>.
5. Open a pull request with the sheet in it.

It has to be your own drawing. No logos, no characters from games or films, nothing traced or generated from someone else's art.

## Send a pack

Same idea, with a folder in `art/packs/` and one drawing for each of the seventeen roles. It is a lot of work, so open an issue with your arrow, hand and busy pointer first and we can talk about the direction.

## Send an effect

One TypeScript file in `src/registry/effects/`. See [docs/effects.md](docs/effects.md).

## Add a link

Edit `src/content/resources.json`. Open the page yourself, say what it is good for and what the catch is, and set `verified` to today.

## Before you open a pull request

```bash
npm run lint
npm run format
npm run typecheck
npm test
```

The tests read every drawing and check that it follows the format, renders, and compiles to a working component. One thing per pull request, please.
