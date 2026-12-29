export type FaqPage =
  | "cursors"
  | "packs"
  | "effects"
  | "studio"
  | "tools"
  | "convert"
  | "mouse-test"
  | "css-check";

export const FAQ: Record<FaqPage, { q: string; a: string }[]> = {
  cursors: [
    {
      q: "Are the cursors free?",
      a: "Yes, all of them, for personal and commercial work. They are MIT licensed, so you can change them and ship them without asking or crediting anyone.",
    },
    {
      q: "How do I put one on my website?",
      a: "Open a cursor, go to the HTML tab, copy the snippet and paste it before the closing body tag. In React, run the shadcn command instead. There are step by step guides for Webflow, Framer, WordPress, Shopify and others.",
    },
    {
      q: "Can I use them as my computer’s mouse pointer?",
      a: "Yes. Choose Windows, Linux or Mac beside the download button. Windows gets an .ani or .cur file to pick in Mouse settings, under Pointers. Linux gets a small theme that changes the arrow. A Mac gets a .cape file, which needs the free app Mousecape.",
    },
    {
      q: "Do they slow a page down?",
      a: "Very little. A cursor adds about 2 KB of compressed code and one element that the browser moves for you. It makes no requests and loads no library.",
    },
    {
      q: "What happens on phones?",
      a: "Nothing. A finger has no pointer, so the cursor never appears and the page works as usual.",
    },
    {
      q: "Do custom cursors hurt accessibility?",
      a: "They can. A custom cursor overrides the size and contrast someone may have set for their own pointer, and no website can detect that. Use them on expressive pages, keep them off forms and tools, and offer a way to switch them off.",
    },
  ],
  packs: [
    {
      q: "How do I install a cursor pack on Windows 11?",
      a: "Unzip the download, right-click install.inf, choose Show more options and then Install. After that open Settings, Bluetooth & devices, Mouse, Additional mouse settings, Pointers, and choose the pack under Scheme.",
    },
    {
      q: "How do I get my old pointer back?",
      a: "Open the same Pointers tab and choose Windows Default under Scheme. Nothing is replaced when you install a pack, so the original is always there.",
    },
    {
      q: "Are the downloads safe?",
      a: "They contain pictures and a few lines of text. On Windows, install.inf is a short script you can open in Notepad. The Linux theme and the Mac .cape have no script at all. There is never an .exe, and every file is made in your own browser.",
    },
    {
      q: "Can I use a pack on a website?",
      a: "Yes. Link the pack’s CSS file and links, text, buttons and fields each get their own pointer. It needs no JavaScript, because these are real CSS cursors.",
    },
    {
      q: "Can I change the colours?",
      a: "Yes. Open a pack, pick new colours and the shading follows. The download uses whatever you chose.",
    },
    {
      q: "Do packs work on a Mac or on Linux?",
      a: "Yes, both have their own download. Linux gets an Xcursor theme to unpack into ~/.icons. A Mac gets a .cape file, which opens in the free app Mousecape, because macOS can’t change the pointer’s shape by itself. We check both files against the published formats, but haven’t tried them on a real Linux desktop or a real Mac yet.",
    },
    {
      q: "Can I use a pack on a Chromebook?",
      a: "No. ChromeOS lets you change the pointer’s size and colour, under Settings, Accessibility, Cursor and touchpad, but it has no setting for a cursor file. A pack’s CSS still works on websites you open there.",
    },
    {
      q: "Which pack is easiest to see?",
      a: "One Bit. Its arrow is pure black and white, so it keeps a contrast of at least 4.6 to 1 on any grey background. Gallery, Chrome and Arcade come next. Blocks and Bubblegum are the hardest to see on mid greys.",
    },
  ],
  effects: [
    {
      q: "How do I add a mouse trail to my website?",
      a: "Open an effect, adjust it, and press Copy HTML. Paste the result before the closing body tag. It runs over the whole page and leaves the normal pointer where it is.",
    },
    {
      q: "Can I keep an effect inside one section?",
      a: "Yes. Pass that element as target, or within if you use the React component, and the effect stays inside it.",
    },
    {
      q: "Will it drain the battery?",
      a: "Not when nothing is moving. Every effect stops asking for frames once it has settled, and starts again on the next movement. While running, most take around 2 milliseconds of a frame or less. The bead curtain is the heaviest.",
    },
    {
      q: "What about people who get motion sick?",
      a: "Effects don’t start at all when someone has asked their system for reduced motion.",
    },
    {
      q: "Do they need three.js or GSAP?",
      a: "No. Each effect is one small file with no libraries.",
    },
  ],
  studio: [
    {
      q: "How do I make my own cursor?",
      a: "Start from any cursor in the gallery, a shape, a letter or your own image. Change its colours and outlines, click the pixel that should do the clicking, and download it. You can leave with a PNG, an SVG, a line of CSS or a Windows .cur or .ani file.",
    },
    {
      q: "What size should a cursor be?",
      a: "32 by 32 pixels. Browsers refuse anything over 128, and Chrome hides cursors larger than 32 near the edges of the page.",
    },
    {
      q: "What is a hotspot?",
      a: "It is the one pixel of the image that does the clicking. For an arrow it is the tip. If it is in the wrong place, people click next to what they are aiming at.",
    },
    {
      q: "Can I make an animated cursor?",
      a: "Yes. Choose a movement, such as wiggle or spin, set its speed and download an .ani file for Windows. In the pixel editor you can draw each frame yourself. Browsers only show still cursors from CSS, so on a website an animated one needs a little JavaScript.",
    },
    {
      q: "Are my images uploaded?",
      a: "No. Everything happens in your browser, and nothing you open here leaves your computer.",
    },
  ],
  tools: [
    {
      q: "Are my files uploaded anywhere?",
      a: "No. Every tool runs in this tab, on your own computer. There is no server that receives a file, and no account.",
    },
    {
      q: "Which tool turns a picture into a cursor?",
      a: "The converter, if the picture is finished. Use the studio to turn, resize or recolour one first, and the pixel editor to draw one from nothing.",
    },
    {
      q: "Do they work on a phone?",
      a: "Yes, except for the mouse test, which has little to say about a finger. You can convert a file and check CSS from any screen.",
    },
  ],
  convert: [
    {
      q: "How do I turn a PNG into a .cur file?",
      a: "Drop the PNG in, click the spot that should do the clicking, and press Windows .cur. The file carries every size you ticked, so it stays sharp when Windows scales the screen.",
    },
    {
      q: "How do I turn a GIF into an animated cursor?",
      a: "Drop the GIF in and press Animated .ani. Each frame keeps its own timing, rounded to a sixtieth of a second, because that is the unit .ani files count in.",
    },
    {
      q: "How do I install the file on Windows?",
      a: "Open Settings, Bluetooth & devices, Mouse, Additional mouse settings, Pointers. Pick a pointer in the list, press Browse and choose your .cur or .ani file.",
    },
    {
      q: "Can I use an .ani file on a website?",
      a: "Not as a CSS cursor. Browsers only have to support still images there. Save a PNG for the still version, or use an element that follows the pointer if it has to move.",
    },
    {
      q: "Which .cur files can it open?",
      a: "Ones with 1, 4, 8, 24 or 32-bit pictures, and ones with PNG pictures inside. Old cursors that invert the screen beneath them show those pixels in black, because a web page can’t do that trick.",
    },
  ],
  "mouse-test": [
    {
      q: "How do I know if my mouse is double-clicking?",
      a: "Click slowly, one press at a time, and watch for red bars. A red bar means a second press arrived within 80 milliseconds of the first, which is faster than most people can click on purpose. A few in a row point to a worn switch.",
    },
    {
      q: "How accurate is the polling rate?",
      a: "It is a good estimate, not a lab reading. The browser only sees reports after the operating system has handled them, rounds the times, and may merge some. A mouse also sends nothing when it sits still, so move fast. The best number is the useful one.",
    },
    {
      q: "Why does my 1000 Hz mouse show less?",
      a: "Usually because it moved too slowly, or because the browser lacks raw pointer events and hands over positions once per screen refresh. Try Chrome or Edge, close busy tabs, and draw quick circles.",
    },
    {
      q: "Can it see my DPI or extra buttons?",
      a: "No. A browser gets five buttons, a wheel and a position. DPI, profiles and any further buttons stay between the mouse and its own software.",
    },
    {
      q: "Why did pressing Back leave the page?",
      a: "We ask the browser to stay, but some browsers and mouse drivers act on Back and Forward before a page hears about it. If it took you somewhere, the button works.",
    },
  ],
  "css-check": [
    {
      q: "Why is my custom cursor not showing?",
      a: "The most common reason is a missing keyword at the end. A cursor with a url() needs a fallback such as auto or pointer, and without it browsers ignore the whole line. After that, check that the file loads and is no larger than 128 by 128 pixels.",
    },
    {
      q: "What is the maximum size of a CSS cursor?",
      a: "128 by 128 pixels in Chrome and Firefox. Stay at 32 by 32 if you can: Chrome swaps anything larger for the normal pointer when it would overlap the browser’s own interface.",
    },
    {
      q: "What do the two numbers after url() mean?",
      a: "They are the hotspot, the pixel that clicks, counted from the top left corner. They take no units and no comma between them.",
    },
    {
      q: "Can a CSS cursor be animated?",
      a: "Not by the file. A GIF stays still, and .ani is not supported. You can change the cursor property over time, or use an element that follows the pointer.",
    },
  ],
};
