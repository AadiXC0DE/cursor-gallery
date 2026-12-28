/** A parsed SVG element. Attribute names are kept exactly as authored. */
export interface ArtNode {
  tag: string;
  attrs: Record<string, string>;
  children: ArtNode[];
  motion?: Motion;
}

/** Numeric properties a drawing can animate. */
export type Pose = Partial<
  Record<
    | "x"
    | "y"
    | "rotate"
    | "scale"
    | "scaleX"
    | "scaleY"
    | "opacity"
    | "strokeDashoffset",
    number
  >
>;

export type Track = Partial<Record<keyof Pose, number[]>>;
export type Ease = "linear" | "easeIn" | "easeOut" | "easeInOut" | "step";

export interface Loop {
  values: Track;
  /** Replaces `values` while the pointer is over something clickable. */
  hoverValues?: Track;
  duration: number;
  hoverDuration?: number;
  ease: Ease | Ease[];
  times?: number[];
  delay: number;
  /** The pose to hold when nothing is moving. Defaults to the first frame. */
  rest?: Pose;
}

export interface Motion {
  /** Position in the drawing, used to name the class and keyframes. */
  index: number;
  origin: [number, number];
  loop?: Loop;
  hover?: Pose;
  press?: Pose;
}

/** One drawing: a cursor, or a single role in a pack. */
export interface Art {
  id: string;
  /** Width and height of the square view box. */
  box: number;
  /** The pixel that does the clicking, in view box units. */
  hotspot: [number, number];
  /**
   * Room to leave on every side in files, for parts that float outside the
   * box. In a page they just overflow.
   */
  bleed: number;
  /** True for sprites, which must not be smoothed when scaled. */
  pixelated: boolean;
  nodes: ArtNode[];
  meta: Record<string, string>;
}
