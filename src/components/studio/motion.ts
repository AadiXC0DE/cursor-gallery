export type MotionKind =
  | "none"
  | "wiggle"
  | "bob"
  | "hop"
  | "spin"
  | "pulse"
  | "tick"
  | "shake";

/** `middle` turns around the drawing instead of the hotspot. */
export const MOTIONS: Record<
  MotionKind,
  { name: string; seconds: number; middle?: boolean; room?: number }
> = {
  none: { name: "Still", seconds: 1 },
  wiggle: { name: "Wiggle", seconds: 0.8, room: 2 },
  bob: { name: "Bob", seconds: 1.2, room: 1.5 },
  hop: { name: "Hop", seconds: 0.8, room: 2 },
  spin: { name: "Spin", seconds: 1.6, middle: true, room: 3 },
  pulse: { name: "Pulse", seconds: 1, middle: true, room: 1 },
  tick: { name: "Tick", seconds: 2, middle: true, room: 3 },
  shake: { name: "Shake", seconds: 0.6, room: 1.5 },
};

/** Samples written into an animated SVG. A multiple of 8, for the tick. */
export const STEPS = 48;
/** Windows counts in sixtieths of a second, and this divides evenly. */
export const FPS = 15;

/** Where the drawing is at a moment from 0 to 1. */
export function pose(kind: MotionKind, at: number) {
  const still = { x: 0, y: 0, rotate: 0, scale: 1 };
  const wave = Math.sin(at * Math.PI * 2);
  switch (kind) {
    case "wiggle":
      return { ...still, rotate: wave * 11 };
    case "bob":
      return { ...still, y: (1 - Math.cos(at * Math.PI * 2)) * 1.3 };
    case "hop":
      return { ...still, y: -Math.abs(Math.sin(at * Math.PI)) * 3 };
    case "spin":
      return { ...still, rotate: at * 360 };
    case "pulse":
      return { ...still, scale: 1 + Math.max(0, wave) * 0.14 };
    case "tick": {
      // Eight stops a turn, each arriving a touch too far like a real hand.
      const stop = Math.floor(at * 8);
      const since = at * 8 - stop;
      const late = since < 0.25 ? 6 : 0;
      return { ...still, rotate: stop * 45 + (at < 1 ? late : 0) };
    }
    case "shake":
      return {
        ...still,
        x: Math.sin(at * Math.PI * 6) * 1.1 * (1 - at),
        rotate: Math.sin(at * Math.PI * 6) * 5 * (1 - at),
      };
    default:
      return still;
  }
}

export const frameCount = (kind: MotionKind, speed: number) =>
  kind === "none"
    ? 1
    : Math.max(
        kind === "tick" ? 8 : 4,
        Math.round((MOTIONS[kind].seconds / speed) * FPS)
      );
