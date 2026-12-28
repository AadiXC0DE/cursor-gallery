import { context2d, createStage, ease } from "./stage";

export interface AsciiOptions {
  target?: HTMLElement;
  /** Characters from emptiest to fullest. */
  ramp?: string;
  color?: string;
  /** The brightest characters, right by the pointer. */
  accent?: string;
  /** Height of a character, in pixels. */
  size?: number;
  /** Reach of the pointer, in pixels. */
  radius?: number;
}

/** Steps of brightness each character is drawn in. */
const LEVELS = 10;

/** A page of characters that thickens around the pointer. */
export function ascii({
  target,
  ramp = "·:-=+*%#@",
  color = "#ffffff",
  accent = "#f6e45a",
  size = 17,
  radius = 190,
}: AsciiOptions = {}) {
  const letters = Array.from(ramp || ".");
  const wide = Math.round(size * 0.66);
  const high = Math.round(size * 1.06);
  let columns = 0;
  let heat = new Float32Array(0);
  let grain = new Float32Array(0);
  /** What each cell shows now, so only changed cells are redrawn. */
  let shown = new Int16Array(0);
  let sheet: HTMLCanvasElement | undefined;
  let travelled = 0;
  let ring = Infinity;
  let ringX = 0;
  let ringY = 0;

  return createStage({
    target,
    resize({ width, height, dpr }) {
      columns = Math.ceil(width / wide);
      const cells = columns * Math.ceil(height / high);
      heat = new Float32Array(cells);
      grain = Float32Array.from({ length: cells }, () => Math.random());
      shown = new Int16Array(cells).fill(-1);

      // Every character at every brightness, drawn once.
      sheet = document.createElement("canvas");
      sheet.width = Math.ceil(letters.length * wide * dpr);
      sheet.height = Math.ceil(LEVELS * high * dpr);
      const context = sheet.getContext("2d")!;
      context.scale(dpr, dpr);
      context.font = `700 ${size}px ui-monospace, Menlo, Consolas, monospace`;
      context.textAlign = "center";
      context.textBaseline = "middle";
      for (let level = 0; level < LEVELS; level++) {
        const light = level / (LEVELS - 1);
        context.globalAlpha = 0.3 + 0.7 * light;
        context.fillStyle = light > 0.72 ? accent : color;
        letters.forEach((letter, i) =>
          context.fillText(letter, (i + 0.5) * wide, (level + 0.5) * high)
        );
      }
    },
    press({ pointer }) {
      ring = 0;
      ringX = pointer.x;
      ringY = pointer.y;
    },
    frame(stage, dt) {
      const context = context2d(stage);
      const { pointer, dpr } = stage;
      const rise = ease(16, dt);
      const cool = ease(2.1, dt);
      travelled += Math.hypot(pointer.dx, pointer.dy) / 46;
      ring += dt * 760;
      const ringing = ring < 1100;
      let awake = ringing;

      for (let i = 0; i < heat.length; i++) {
        const left = (i % columns) * wide;
        const top = Math.floor(i / columns) * high;
        const x = left + wide / 2;
        const y = top + high / 2;
        let aim = 0;
        if (pointer.inside) {
          const dx = x - pointer.x;
          const dy = y - pointer.y;
          const far = (dx * dx + dy * dy) / (radius * radius);
          if (far < 1) {
            // Moving stirs it, so it never reads as a plain circle.
            const stir =
              Math.sin(x / 31 + travelled) + Math.sin(y / 23 - travelled * 0.8);
            aim = Math.max((1 - far) ** 1.4 * (1.12 + stir * 0.16), 0);
          }
        }
        if (ringing) {
          const behind = ring - Math.hypot(x - ringX, y - ringY);
          if (behind > 0 && behind < 90)
            aim = Math.max(aim, (1 - behind / 90) * (1 - ring / 1100));
        }
        const gap = aim - heat[i];
        heat[i] += gap * (gap > 0 ? rise : cool);
        if (Math.abs(gap) > 0.01) awake = true;

        // Grain roughens the steps, and at rest picks the odd second character.
        const value = Math.min(heat[i], 1);
        const letter = Math.min(
          Math.floor((value + grain[i] * 0.14) * letters.length * 0.96),
          letters.length - 1
        );
        const level = Math.round(value * (LEVELS - 1));
        const key = level * letters.length + letter;
        if (shown[i] === key) continue;
        shown[i] = key;
        context.clearRect(left, top, wide, high);
        context.drawImage(
          sheet!,
          letter * wide * dpr,
          level * high * dpr,
          wide * dpr,
          high * dpr,
          left,
          top,
          wide,
          high
        );
      }
      return awake ? undefined : false;
    },
  });
}
