# Writing an effect

An effect is one TypeScript file in `src/registry/effects/` that exports one function. Call it to start, call what it returns to stop. The same file is what people install in React and what gets bundled into the HTML snippet.

Read `silk.ts` first, then `stage.ts`. The stage gives you a canvas sized to its target, the pointer in local coordinates, `dt`, press and release, and a loop that sleeps when `frame` returns `false`.

```ts
import { context2d, createStage, ease } from "./stage";

export interface DustOptions {
  target?: HTMLElement;
  /** What it does, in a few words. */
  color?: string;
}

/** One line about the effect. */
export function dust({ target, color = "#ff5436" }: DustOptions = {}) {
  return createStage({
    target,
    frame(stage, dt) {
      const context = context2d(stage);
      context.clearRect(0, 0, stage.width, stage.height);
      return stage.pointer.inside ? undefined : false;
    },
  });
}
```

Then add an entry to `index.ts` with the options people can change.

- `./stage` is the only import. No packages.
- Everything is frame-rate independent: scale by `dt`, use `ease()` for smoothing. It should feel the same at 60 and 144Hz.
- Return `false` once nothing is moving, so an idle page costs nothing.
- Reuse arrays and cap particle counts. Budget about 3ms a frame on a laptop. No `shadowBlur` or `filter` on every particle.
- It must read on light and dark grounds, or take the colours that make it so.
- `hideCursor: true` only when the effect really replaces the pointer, and then the point that clicks has to be obvious.
- WebGL effects make their own context from `stage.canvas`, free it in `destroy`, and return quietly if WebGL2 is missing.
- Reduced motion turns effects off for you. Set `ignoreReducedMotion` only for ones that never move by themselves.
- Clean up everything you add, including styles on the target.
