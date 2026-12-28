/** OKLab, because equal steps in it look equal. https://bottosson.github.io/posts/oklab */
type Lab = [lightness: number, a: number, b: number];

const toLinear = (v: number) =>
  v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
const toGamma = (v: number) =>
  v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055;

function toLab(hex: string): Lab {
  const [r, g, b] = [1, 3, 5].map((at) =>
    toLinear(parseInt(hex.slice(at, at + 2), 16) / 255)
  );
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
  return [
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  ];
}

function toHex([L, a, b]: Lab) {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return `#${[
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
    .map((v) =>
      Math.round(Math.min(1, Math.max(0, toGamma(Math.max(0, v)))) * 255)
        .toString(16)
        .padStart(2, "0")
    )
    .join("")}`;
}

const distance = (a: Lab, b: Lab) =>
  // Hue matters more than lightness when deciding whose shade something is.
  Math.hypot((a[0] - b[0]) * 0.6, (a[1] - b[1]) * 2, (a[2] - b[2]) * 2);

const chroma = ([, a, b]: Lab) => Math.hypot(a, b);

/**
 * Swaps named colours in a drawing and carries their shades along: a shadow
 * that was a step darker than the old colour ends up a step darker than the
 * new one. Black, white and other neutrals stay put unless they are named.
 */
export function recolor(source: string, swaps: [from: string, to: string][]) {
  const named = swaps.map(([from, to]) => ({
    from: from.toLowerCase(),
    to: to.toLowerCase(),
    old: toLab(from),
    next: toLab(to),
  }));
  const cache = new Map<string, string>();
  const swap = (hex: string) => {
    const exact = named.find(({ from }) => from === hex);
    if (exact) return exact.to;
    const lab = toLab(hex);
    if (chroma(lab) < 0.025) return hex;
    const [closest] = [...named].sort(
      (a, b) => distance(lab, a.old) - distance(lab, b.old)
    );
    if (
      !closest ||
      closest.from === closest.to ||
      distance(lab, closest.old) > 0.32
    )
      return hex;
    const { old, next } = closest;
    // Keep the shade's own saturation relative to its parent, turned to the
    // new hue, and its distance in lightness.
    const strength =
      chroma(old) > 0.02 ? Math.min(chroma(lab) / chroma(old), 1.6) : 1;
    return toHex([
      Math.min(1, Math.max(0, next[0] + (lab[0] - old[0]))),
      next[1] * strength,
      next[2] * strength,
    ]);
  };
  return source.replace(/#[0-9a-f]{6}\b/gi, (match) => {
    const hex = match.toLowerCase();
    if (!cache.has(hex)) cache.set(hex, swap(hex));
    return cache.get(hex)!;
  });
}
