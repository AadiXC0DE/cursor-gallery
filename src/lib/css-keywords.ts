/** Every keyword the `cursor` property takes, grouped the way the spec does. */
export const KEYWORDS: {
  group: string;
  items: { name: string; use: string }[];
}[] = [
  {
    group: "General",
    items: [
      {
        name: "auto",
        use: "The browser decides. It is why text gets an I-beam.",
      },
      { name: "default", use: "The platform’s arrow, whatever is underneath." },
      { name: "none", use: "No pointer at all. Only when you draw your own." },
    ],
  },
  {
    group: "Links and status",
    items: [
      { name: "context-menu", use: "A right-click menu is available here." },
      { name: "help", use: "Help or an explanation is one click away." },
      { name: "pointer", use: "A link. Many people expect it on buttons too." },
      { name: "progress", use: "Busy in the background, but still usable." },
      { name: "wait", use: "Busy, and nothing will respond until it’s done." },
    ],
  },
  {
    group: "Selection",
    items: [
      { name: "cell", use: "Select a cell, as in a spreadsheet." },
      {
        name: "crosshair",
        use: "Pick an exact point: drawing, cropping, colour.",
      },
      { name: "text", use: "Text that can be selected." },
      {
        name: "vertical-text",
        use: "Selectable text in vertical writing modes.",
      },
    ],
  },
  {
    group: "Drag and drop",
    items: [
      { name: "alias", use: "Dropping makes a shortcut." },
      { name: "copy", use: "Dropping makes a copy." },
      { name: "move", use: "This can be moved." },
      { name: "no-drop", use: "You can’t drop it here." },
      { name: "not-allowed", use: "The action won’t happen." },
      { name: "grab", use: "This can be picked up or panned." },
      { name: "grabbing", use: "It is being held right now." },
    ],
  },
  {
    group: "Resize and scroll",
    items: [
      { name: "all-scroll", use: "Pan in any direction." },
      { name: "col-resize", use: "Drag a column edge." },
      { name: "row-resize", use: "Drag a row edge." },
      { name: "n-resize", use: "Drag the top edge." },
      { name: "e-resize", use: "Drag the right edge." },
      { name: "s-resize", use: "Drag the bottom edge." },
      { name: "w-resize", use: "Drag the left edge." },
      { name: "ne-resize", use: "Drag the top right corner." },
      { name: "nw-resize", use: "Drag the top left corner." },
      { name: "se-resize", use: "Drag the bottom right corner." },
      { name: "sw-resize", use: "Drag the bottom left corner." },
      { name: "ew-resize", use: "Side to side, from either edge." },
      { name: "ns-resize", use: "Up and down, from either edge." },
      { name: "nesw-resize", use: "Along that diagonal, from either corner." },
      { name: "nwse-resize", use: "Along this diagonal, from either corner." },
    ],
  },
  {
    group: "Zoom",
    items: [
      { name: "zoom-in", use: "Click to get closer." },
      { name: "zoom-out", use: "Click to step back." },
    ],
  },
];
