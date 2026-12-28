export type FaqPage = "cursors" | "packs" | "effects" | "studio";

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
      a: "Yes. Every cursor downloads as a Windows .ani or .cur file. In Mouse settings, open Pointers, press Browse and pick it. On a Mac you need a free app such as Mousecape-swiftUI.",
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
      a: "They contain pictures and one text file. The .cur and .ani files are images, and install.inf is a short script you can open in Notepad. There is no .exe, and the zip is made in your own browser.",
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
      a: "On Linux, win2xcur turns a pack into a theme with one command. macOS has no built-in way to change the pointer’s shape, but the free app Mousecape-swiftUI imports the same files.",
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
      a: "Not when nothing is moving. Every effect stops asking for frames once it has settled, and starts again on the next movement. While running, each takes around 2 milliseconds of a frame or less.",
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
      a: "Start from a shape or open an image, choose its size, click the pixel that should do the clicking, and download it. You can leave with a PNG, an SVG, a line of CSS or a Windows .cur file.",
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
      a: "Yes, in the pixel editor. Draw a few frames, set the speed and download an .ani file for Windows.",
    },
    {
      q: "Are my images uploaded?",
      a: "No. Everything happens in your browser, and nothing you open here leaves your computer.",
    },
  ],
};
