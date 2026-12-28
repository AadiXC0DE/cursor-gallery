/**
 * The seventeen pointers a pack can draw. `css` lists the keywords each one
 * covers on the web; `windows` is its slot in the Mouse control panel.
 */
export const ROLES = {
  arrow: { label: "Arrow", css: ["default"], windows: "Arrow" },
  hand: { label: "Link", css: ["pointer"], windows: "Hand" },
  text: { label: "Text", css: ["text"], windows: "IBeam" },
  wait: { label: "Busy", css: ["wait"], windows: "Wait" },
  progress: {
    label: "Working",
    css: ["progress"],
    windows: "AppStarting",
  },
  help: { label: "Help", css: ["help"], windows: "Help" },
  crosshair: { label: "Precision", css: ["crosshair"], windows: "Crosshair" },
  "not-allowed": {
    label: "Unavailable",
    css: ["not-allowed", "no-drop"],
    windows: "No",
  },
  move: { label: "Move", css: ["move", "all-scroll"], windows: "SizeAll" },
  "ns-resize": {
    label: "Resize up and down",
    css: ["ns-resize", "n-resize", "s-resize", "row-resize"],
    windows: "SizeNS",
  },
  "ew-resize": {
    label: "Resize side to side",
    css: ["ew-resize", "e-resize", "w-resize", "col-resize"],
    windows: "SizeWE",
  },
  "nwse-resize": {
    label: "Resize diagonal",
    css: ["nwse-resize", "nw-resize", "se-resize"],
    windows: "SizeNWSE",
  },
  "nesw-resize": {
    label: "Resize other diagonal",
    css: ["nesw-resize", "ne-resize", "sw-resize"],
    windows: "SizeNESW",
  },
  grab: { label: "Grab", css: ["grab"], windows: null },
  grabbing: { label: "Grabbing", css: ["grabbing"], windows: null },
  pen: { label: "Handwriting", css: [], windows: "NWPen" },
  up: { label: "Alternate", css: [], windows: "UpArrow" },
} as const satisfies Record<
  string,
  { label: string; css: readonly string[]; windows: string | null }
>;

export type Role = keyof typeof ROLES;
export const ROLE_IDS = Object.keys(ROLES) as Role[];

/** Order Windows expects in a cursor scheme's registry value. */
export const SCHEME_ORDER: Role[] = [
  "arrow",
  "help",
  "progress",
  "wait",
  "crosshair",
  "text",
  "pen",
  "not-allowed",
  "ns-resize",
  "ew-resize",
  "nwse-resize",
  "nesw-resize",
  "move",
  "up",
  "hand",
];
