import type { Ground } from "@/lib/art/grounds";

export interface Exhibit {
  /** A drawing id: `museum~alto`, `onebit~hand` or a cursor. */
  art: string;
  year: string;
  title: string;
  text: string;
  ground: Ground;
  source: { label: string; url: string };
  /** Something for the visitor to do with the pointer they are holding. */
  try?: string;
  shake?: boolean;
}

/** In order. Every drawing is ours, made after the original idea. */
export const EXHIBITS: Exhibit[] = [
  {
    art: "museum~upright",
    year: "1968",
    title: "The bug",
    text: "Douglas Engelbart shows a mouse to an audience for the first time. On screen it moves a small arrow that points straight up. His team calls it a bug.",
    ground: "bone",
    source: {
      label: "Doug Engelbart Institute",
      url: "https://www.dougengelbart.org/content/view/162/",
    },
  },
  {
    art: "museum~alto",
    year: "1973",
    title: "The lean",
    text: "The Alto at Xerox PARC draws its cursor on a grid of 16 by 16 dots. Alan Kay tilts the arrow so that one side is a straight column and the other a clean diagonal. It never stands up again.",
    ground: "marigold",
    source: {
      label: "Unsung, quoting Alan Kay",
      url: "https://unsung.aresluna.org/the-curse-of-the-cursor/",
    },
  },
  {
    art: "museum~watch",
    year: "1984",
    title: "The wristwatch",
    text: "Susan Kare draws the pointers for the first Macintosh. When it is busy, the arrow turns into a watch, which is a kinder way of saying please wait.",
    ground: "sky",
    source: {
      label: "Salon",
      url: "https://www.salon.com/2012/01/04/the_architect_of_apple_iconography",
    },
  },
  {
    art: "museum~hourglass",
    year: "1985",
    title: "The hourglass",
    text: "Windows 1.0 waits with an hourglass, an idea it picks up from the Apple Lisa. It stays for more than twenty years, through every version up to XP.",
    ground: "tomato",
    source: {
      label: "Wikipedia",
      url: "https://en.wikipedia.org/wiki/Windows_wait_cursor",
    },
  },
  {
    art: "onebit~hand",
    year: "1987",
    title: "The hand",
    text: "HyperCard turns the arrow into a pointing hand over anything you can click. A few years later the Mosaic browser does the same for links, and the web has used it ever since.",
    ground: "lilac",
    source: {
      label: "Museums Victoria",
      url: "https://collections.museumsvictoria.com.au/articles/1487",
    },
    try: "Move over the source link below.",
  },
  {
    art: "museum~disc",
    year: "1989",
    title: "The spinning disc",
    text: "NeXTSTEP 1.0 reads from slow magneto-optical discs, so its busy pointer is one, turning. Version 2 adds colour. A decade later it moves to the Mac, and people who never saw the disc call it a beach ball.",
    ground: "ink",
    source: {
      label: "Wikipedia",
      url: "https://en.wikipedia.org/wiki/Spinning_pinwheel",
    },
  },
  {
    art: "pixel-fireball",
    year: "1997",
    title: "The web gets hold of it",
    text: "Comet Cursor lets any website replace your arrow with a cartoon. By 1999 there are 55,000 sites doing it, and people start asking what else the plug-in is up to.",
    ground: "plum",
    source: {
      label: "Our journal",
      url: "/journal/the-cursor-that-phoned-home",
    },
  },
  {
    art: "museum~ring",
    year: "2007",
    title: "The blue ring",
    text: "Windows Vista retires the hourglass for a glowing ring. It says that something is happening and nothing about how long. Windows 8 later flattens it.",
    ground: "bone",
    source: {
      label: "Wikipedia",
      url: "https://en.wikipedia.org/wiki/Windows_wait_cursor",
    },
  },
  {
    art: "museum~shake",
    year: "2015",
    title: "Shake to find",
    text: "Screens have grown and the arrow hasn’t. OS X El Capitan notices that people wiggle the mouse when they lose it, and makes the pointer enormous until they stop.",
    ground: "mint",
    source: {
      label: "CIO",
      url: "https://www.cio.com/article/244953/os-x-el-capitan-find-your-cursor-by-shaking-your-mouse-or-trackpad.html",
    },
    try: "Go on, shake it.",
    shake: true,
  },
  {
    art: "museum~multiplayer",
    year: "2016",
    title: "Somebody else",
    text: "Figma opens multiplayer editing to everyone. For the first time a lot of people share a page with pointers that aren’t theirs. Engelbart had shown two on one screen in 1968.",
    ground: "blush",
    source: {
      label: "Figma",
      url: "https://www.figma.com/blog/multiplayer-editing-in-figma/",
    },
  },
  {
    art: "museum~circle",
    year: "2020",
    title: "The circle",
    text: "The iPad gets a pointer, and it isn’t an arrow. It is a soft circle that turns into a bar over text and melts into buttons.",
    ground: "cobalt",
    source: {
      label: "TechCrunch",
      url: "https://techcrunch.com/2020/05/06/how-apple-reinvented-the-cursor-for-ipad/",
    },
    try: "Move over the source link below.",
  },
  {
    art: "museum~return",
    year: "2025",
    title: "The arrow again",
    text: "iPadOS 26 puts the arrow back. After five years of circles it leans to the left, just as it did on the Alto.",
    ground: "marigold",
    source: {
      label: "9to5Mac",
      url: "https://9to5mac.com/2025/07/07/the-ipad-cursor-gets-a-fun-mac-inspired-feature-in-ipados-26-beta-3/",
    },
  },
];
