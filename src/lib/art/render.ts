import {
  SPRING,
  cssTransform,
  poseAt,
  restPose,
  round,
  svgTransform,
} from "./pose";
import type { Art, ArtNode, Ease, Motion, Pose, Track } from "./types";

const escape = (value: string) =>
  value.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

/** Ids are scoped to the drawing so several can share a page. */
function scoped(art: Art, name: string, value: string) {
  if (name === "id") return `${art.id}-${value}`;
  if (name === "href" && value.startsWith("#"))
    return `#${art.id}-${value.slice(1)}`;
  return value.replace(/url\(#([^)]+)\)/g, `url(#${art.id}-$1)`);
}

export const motionClass = (art: Art, motion: Motion) =>
  `${art.id}-${motion.index}`;

export function walk(nodes: ArtNode[], visit: (node: ArtNode) => void) {
  for (const node of nodes) {
    visit(node);
    walk(node.children, visit);
  }
}

export function motions(art: Art) {
  const found: Motion[] = [];
  walk(art.nodes, (node) => node.motion && found.push(node.motion));
  return found;
}

/** Attributes in document order, ready for HTML or (via `jsxName`) JSX. */
export function attributes(art: Art, node: ArtNode): [string, string][] {
  const list = Object.entries(node.attrs).map(
    ([name, value]) => [name, scoped(art, name, value)] as [string, string]
  );
  if (node.motion) list.push(["class", motionClass(art, node.motion)]);
  return list;
}

const markup = (art: Art, node: ArtNode): string => {
  const attrs = attributes(art, node)
    .map(([name, value]) => ` ${name}="${escape(value)}"`)
    .join("");
  return node.children.length
    ? `<${node.tag}${attrs}>${node.children.map((child) => markup(art, child)).join("")}</${node.tag}>`
    : `<${node.tag}${attrs}/>`;
};

/** The drawing's inner markup. Pair it with `stylesheet` to make it move. */
export const innerMarkup = (art: Art) =>
  art.nodes.map((node) => markup(art, node)).join("");

const TIMING: Record<Ease, string> = {
  linear: "linear",
  easeIn: "ease-in",
  easeOut: "ease-out",
  easeInOut: "ease-in-out",
  step: "step-end",
};

const TRANSFORMS = ["x", "y", "rotate", "scale", "scaleX", "scaleY"] as const;

/** Every transform a motion touches, in any state. */
const transformKeys = ({ loop, hover, press }: Motion) =>
  TRANSFORMS.filter((key) =>
    [loop?.values, loop?.hoverValues, loop?.rest, hover, press].some(
      (set) => set && key in set
    )
  );

const declarations = (pose: Pose, motion: Motion) => {
  const list = [];
  const { opacity, strokeDashoffset, ...transform } = pose;
  if (Object.keys(transform).length)
    list.push(`transform: ${cssTransform(transform, transformKeys(motion))}`);
  if (opacity !== undefined) list.push(`opacity: ${round(opacity)}`);
  if (strokeDashoffset !== undefined)
    list.push(`stroke-dashoffset: ${round(strokeDashoffset)}`);
  return list.join("; ");
};

function keyframes(name: string, motion: Motion, track: Track) {
  const { loop } = motion;
  const keys = Object.keys(track) as (keyof Pose)[];
  const count = Math.max(...keys.map((key) => track[key]!.length));
  const steps = Array.from({ length: count }, (_, i) => {
    const pose = Object.fromEntries(
      keys.map((key) => [key, track[key]![Math.min(i, track[key]!.length - 1)]])
    );
    const at =
      loop!.times?.length === count ? loop!.times[i] : i / (count - 1 || 1);
    const ease = Array.isArray(loop!.ease)
      ? `; animation-timing-function: ${TIMING[loop!.ease[Math.min(i, loop!.ease.length - 1)]]}`
      : "";
    return `${round(at * 100)}% { ${declarations(pose, motion)}${ease} }`;
  });
  return `@keyframes ${name} { ${steps.join(" ")} }`;
}

/**
 * CSS for the drawing's motion. A `data-over` attribute on any ancestor plays
 * the hover state and `data-down` the pressed one.
 */
export function stylesheet(art: Art) {
  const rules: string[] = [];
  const still: string[] = [];
  for (const motion of motions(art)) {
    const name = motionClass(art, motion);
    const { loop, hover, press } = motion;
    const base = [
      `transform-box: view-box; transform-origin: ${motion.origin[0]}px ${motion.origin[1]}px`,
    ];
    if (loop) {
      base.push(declarations(restPose(loop), motion));
      const timing = Array.isArray(loop.ease) ? "linear" : TIMING[loop.ease];
      base.push(
        `animation: ${name} ${loop.duration}s ${timing} ${loop.delay ? `${loop.delay}s ` : ""}infinite`
      );
      rules.push(keyframes(name, motion, loop.values));
      still.push(`.${name}`);
    } else {
      base.push(
        `transition: transform 0.45s ${SPRING}, opacity 0.2s, stroke-dashoffset 0.35s`
      );
    }
    rules.push(`.${name} { ${base.join("; ")} }`);
    if (loop?.hoverValues) {
      rules.push(keyframes(`${name}-over`, motion, loop.hoverValues));
      rules.push(
        `[data-over] .${name} { animation-name: ${name}-over${loop.hoverDuration ? `; animation-duration: ${loop.hoverDuration}s` : ""} }`
      );
    } else if (loop?.hoverDuration) {
      rules.push(
        `[data-over] .${name} { animation-duration: ${loop.hoverDuration}s }`
      );
    }
    if (hover)
      rules.push(`[data-over] .${name} { ${declarations(hover, motion)} }`);
    if (press)
      rules.push(`[data-down] .${name} { ${declarations(press, motion)} }`);
  }
  if (still.length)
    rules.push(
      `@media (prefers-reduced-motion: reduce) { ${still.join(", ")} { animation: none } }`
    );
  return rules.join("\n");
}

/** Freeze the drawing at a moment, as self-contained SVG with no CSS. */
export function stillMarkup(
  art: Art,
  pose: (motion: Motion) => Pose = (motion) =>
    motion.loop ? restPose(motion.loop) : {}
) {
  const freeze = (node: ArtNode): string => {
    const attrs = { ...node.attrs };
    if (node.motion) {
      const { opacity, strokeDashoffset, ...transform } = pose(node.motion);
      if (Object.keys(transform).length)
        attrs.transform = `${svgTransform(transform, node.motion.origin)}${attrs.transform ? ` ${attrs.transform}` : ""}`;
      if (opacity !== undefined) attrs.opacity = String(round(opacity));
      if (strokeDashoffset !== undefined)
        attrs["stroke-dashoffset"] = String(round(strokeDashoffset));
    }
    const list = Object.entries(attrs)
      .map(([name, value]) => ` ${name}="${escape(scoped(art, name, value))}"`)
      .join("");
    return `<${node.tag}${list}>${node.children.map(freeze).join("")}</${node.tag}>`;
  };
  return art.nodes.map(freeze).join("");
}

/** A complete SVG file. `size` is in pixels and optional. */
export function svgFile(
  art: Art,
  {
    motion = false,
    size,
    inner,
  }: { motion?: boolean; size?: number; inner?: string } = {}
) {
  const dimensions = size ? ` width="${size}" height="${size}"` : "";
  const body = inner ?? (motion ? innerMarkup(art) : stillMarkup(art));
  const side = art.box + art.bleed * 2;
  const viewBox = `${-art.bleed} ${-art.bleed} ${side} ${side}`;
  const style = motion ? `<style>${stylesheet(art)}</style>` : "";
  return `<svg xmlns="http://www.w3.org/2000/svg"${dimensions} viewBox="${viewBox}" fill="none">${style}${body}</svg>`;
}

/**
 * Frames for formats that can't run CSS. Every loop is nudged to fit a whole
 * number of times into one shared cycle, so the last frame meets the first.
 */
export function frames(
  art: Art,
  { fps = 15, max = 48, hover = false } = {}
): { inner: string[]; fps: number } {
  const loops = motions(art).filter((motion) => motion.loop);
  if (!loops.length)
    return {
      inner: [
        stillMarkup(art, (motion) => (hover ? (motion.hover ?? {}) : {})),
      ],
      fps,
    };
  const durations = loops.map(({ loop }) =>
    hover ? (loop!.hoverDuration ?? loop!.duration) : loop!.duration
  );
  // The longest loop sets the cycle unless it is so slow it would hardly move.
  const cycle = Math.min(Math.max(...durations), max / fps);
  const count = Math.max(2, Math.round(cycle * fps));
  const inner = Array.from({ length: count }, (_, frame) =>
    stillMarkup(art, (motion) => {
      if (!motion.loop) return hover ? (motion.hover ?? {}) : {};
      const duration = durations[loops.indexOf(motion)];
      const turns = Math.max(1, Math.round(cycle / duration));
      const offset = motion.loop.delay / duration;
      const progress = ((((frame / count) * turns - offset) % 1) + 1) % 1;
      return poseAt(motion, progress, hover);
    })
  );
  return { inner, fps };
}
