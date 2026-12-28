import type { Ease, Loop, Motion, Pose, Track } from "./types";

export const SPRING =
  "linear(0, 0.18 7%, 0.58 16%, 0.92 25%, 1.09 34%, 1.12 41%, 1.06 53%, 0.99 66%, 0.98 74%, 1)";

type Key = keyof Pose;

/**
 * Transform for a pose. The order never changes, and `keys` lists what the
 * whole motion uses, so every keyframe has the same functions and the browser
 * can move between them one by one.
 */
export function cssTransform(pose: Pose, keys = Object.keys(pose) as Key[]) {
  const parts: string[] = [];
  const has = (...names: Key[]) => names.some((name) => keys.includes(name));
  if (has("x", "y"))
    parts.push(`translate(${round(pose.x ?? 0)}px, ${round(pose.y ?? 0)}px)`);
  if (has("scale", "scaleX", "scaleY")) {
    const sx = round((pose.scale ?? 1) * (pose.scaleX ?? 1));
    const sy = round((pose.scale ?? 1) * (pose.scaleY ?? 1));
    parts.push(sx === sy ? `scale(${sx})` : `scale(${sx}, ${sy})`);
  }
  if (has("rotate")) parts.push(`rotate(${round(pose.rotate ?? 0)}deg)`);
  return parts.join(" ") || "none";
}

/** The same transform as an SVG attribute, with the origin folded in. */
export function svgTransform(pose: Pose, [ox, oy]: [number, number]) {
  const sx = (pose.scale ?? 1) * (pose.scaleX ?? 1);
  const sy = (pose.scale ?? 1) * (pose.scaleY ?? 1);
  return `translate(${round(ox + (pose.x ?? 0))} ${round(oy + (pose.y ?? 0))}) scale(${round(sx)} ${round(sy)}) rotate(${round(pose.rotate ?? 0)}) translate(${-ox} ${-oy})`;
}

export const round = (value: number) => Math.round(value * 1000) / 1000;

export const firstFrame = (track: Track): Pose =>
  Object.fromEntries(Object.entries(track).map(([key, v]) => [key, v[0]]));

export const restPose = (loop: Loop): Pose =>
  loop.rest ?? firstFrame(loop.values);

const bezier = (x1: number, x2: number) => (t: number) => {
  // Both control points of the easings used here sit at y = 0 and y = 1.
  let low = 0;
  let high = 1;
  let mid = t;
  for (let i = 0; i < 24; i++) {
    const x =
      3 * (1 - mid) ** 2 * mid * x1 + 3 * (1 - mid) * mid ** 2 * x2 + mid ** 3;
    if (x < t) low = mid;
    else high = mid;
    mid = (low + high) / 2;
  }
  return 3 * (1 - mid) * mid ** 2 + mid ** 3;
};

const EASE: Record<Ease, (t: number) => number> = {
  linear: (t) => t,
  easeIn: bezier(0.42, 1),
  easeOut: bezier(0, 0.58),
  easeInOut: bezier(0.42, 0.58),
  step: () => 0,
};

/** Where a motion is at `progress` (0 to 1) through its loop. */
export function poseAt(motion: Motion, progress: number, hover = false): Pose {
  if (!motion.loop) return hover ? (motion.hover ?? {}) : {};
  const { loop } = motion;
  const track = hover && loop.hoverValues ? loop.hoverValues : loop.values;
  const pose: Pose = {};
  for (const [key, frames] of Object.entries(track) as [
    keyof Pose,
    number[],
  ][]) {
    const stops =
      loop.times?.length === frames.length
        ? loop.times
        : frames.map((_, i) => i / (frames.length - 1 || 1));
    let i = 0;
    // The nudge keeps 0.6666666666666665 from missing a stop at two thirds.
    while (i < stops.length - 2 && progress + 1e-9 >= stops[i + 1]) i++;
    const span = stops[i + 1] - stops[i] || 1;
    const ease = Array.isArray(loop.ease)
      ? loop.ease[Math.min(i, loop.ease.length - 1)]
      : loop.ease;
    const t = EASE[ease](
      Math.min(Math.max((progress - stops[i]) / span, 0), 1)
    );
    pose[key] = frames[i] + ((frames[i + 1] ?? frames[i]) - frames[i]) * t;
  }
  return pose;
}
