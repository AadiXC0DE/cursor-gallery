import {
  Eraser,
  Minus,
  Moon,
  Move,
  PaintBucket,
  Pencil,
  Pipette,
  Square,
  Sun,
  Target,
  type LucideIcon,
} from "lucide-react";

export type Tool =
  | "draw"
  | "erase"
  | "fill"
  | "line"
  | "box"
  | "lighter"
  | "darker"
  | "move"
  | "pick"
  | "hotspot";

export const TOOLS: {
  id: Tool;
  label: string;
  key: string;
  Icon: LucideIcon;
}[] = [
  { id: "draw", label: "Draw", key: "b", Icon: Pencil },
  { id: "erase", label: "Erase", key: "e", Icon: Eraser },
  { id: "fill", label: "Fill", key: "g", Icon: PaintBucket },
  { id: "line", label: "Line", key: "l", Icon: Minus },
  { id: "box", label: "Rectangle, Shift fills it", key: "r", Icon: Square },
  { id: "lighter", label: "Shade lighter", key: "u", Icon: Sun },
  { id: "darker", label: "Shade darker", key: "d", Icon: Moon },
  { id: "move", label: "Move the drawing", key: "v", Icon: Move },
  { id: "pick", label: "Pick a colour", key: "i", Icon: Pipette },
  { id: "hotspot", label: "Set the hotspot", key: "h", Icon: Target },
];

export const SHORTCUTS: [keys: string, what: string][] = [
  ["B E G L R", "draw, erase, fill, line, rectangle"],
  ["U D V I H", "lighter, darker, move, pick, hotspot"],
  ["Right click", "rub out with any tool"],
  ["F T", "flip, quarter turn"],
  ["M O #", "mirror, onion skin, grid"],
  [", .", "previous and next frame"],
  ["Alt ← →", "move the frame along"],
  ["Ctrl C V D", "copy, paste, duplicate the frame"],
  ["Delete", "remove the frame"],
  ["N P W", "new frame, play or pause, wiggle"],
  ["Ctrl Z Y", "undo, redo"],
  ["Arrows, Space", "draw without a mouse"],
];
