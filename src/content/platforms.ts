import type { Ground } from "@/lib/art/grounds";
import { SITE } from "@/lib/site";

export interface Platform {
  id: string;
  name: string;
  /** The page title, phrased the way people search for it. */
  title: string;
  /** The answer in two or three sentences, before anything else. */
  answer: string;
  ground: Ground;
  art: string[];
  /** Shows the picker with a snippet to copy. */
  snippet: boolean;
  steps: { title: string; text: string }[];
  code?: { title: string; language: string; code: string }[];
  notes?: string[];
  source?: { label: string; url: string };
  /** Where to go next on this site. */
  links?: { label: string; href: string }[];
}

const add = (name: string) =>
  `npx shadcn@latest add ${SITE.url}/registry/${name}`;

export const PLATFORMS: Platform[] = [
  {
    id: "html",
    name: "HTML",
    title: "How to add a custom cursor to any website",
    answer:
      "Copy one snippet and paste it just before the closing body tag. It hides the normal pointer, draws the new one in its place, and does nothing on touch screens.",
    ground: "bone",
    art: ["pencil", "quiet-arrow", "penguin"],
    snippet: true,
    steps: [
      {
        title: "Pick a cursor and copy its code",
        text: "Use the picker on this page, or the HTML tab on any cursor’s own page.",
      },
      {
        title: "Paste it before </body>",
        text: "Anywhere in the page body works. The end is best, because it won’t hold up the rest of the page.",
      },
      {
        title: "Reload and move the mouse",
        text: "The cursor appears on the first movement. Point at a link to see what it does.",
      },
    ],
    notes: [
      "To use it on one section only, change .has-cursor-… in the snippet’s CSS so that it targets your element instead of the whole page.",
      "Only need a still image? A line of CSS is enough, and it can’t lag.",
    ],
  },
  {
    id: "css",
    name: "CSS",
    title: "How to make a custom cursor with CSS",
    answer:
      'Set the cursor property to an image, two numbers and a fallback: cursor: url("/pencil.png") 3 2, auto. The numbers are the pixel that clicks, counted from the top left. Keep the image to 32 by 32 pixels.',
    ground: "sky",
    art: ["pixel-arrow", "gallery~hand", "gallery~grab"],
    snippet: false,
    steps: [
      {
        title: "Make a 32 by 32 image",
        text: "Draw one in the studio or the pixel editor, or save a PNG of your own with a transparent background.",
      },
      {
        title: "Find the hotspot",
        text: "That is the pixel that does the clicking: the tip of an arrow, the end of a finger, the middle of a crosshair.",
      },
      {
        title: "Write the rule, with a keyword at the end",
        text: "The keyword is required. If you leave it out, browsers ignore the whole line.",
      },
    ],
    code: [
      {
        title: "styles.css",
        language: "css",
        code: `body {
  cursor: url("/arrow.png") 4 3, auto;
}

a, button {
  cursor: url("/hand.png") 12 3, pointer;
}`,
      },
      {
        title: "Or take a finished set",
        language: "css",
        code: `@import url("${SITE.url}/packs/gallery/cursors.css");`,
      },
    ],
    notes: [
      "Chrome and Firefox ignore images over 128 by 128 pixels.",
      "Chrome swaps anything over 32 pixels for the normal pointer near the edge of the page.",
      "Animated images show their first frame. Movement needs an element that follows the mouse.",
    ],
    source: {
      label: "MDN: cursor",
      url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/cursor",
    },
  },
  {
    id: "tailwind",
    name: "Tailwind CSS",
    title: "How to use a custom cursor in Tailwind CSS",
    answer:
      "Put the whole cursor value in square brackets, with an underscore wherever CSS wants a space. End it with a keyword such as auto or pointer, because browsers ignore the rule without one. For a cursor you use often, keep it in a CSS variable and write cursor-(--my-cursor).",
    ground: "sky",
    art: ["paper-plane", "quiet-wedge", "gallery~hand"],
    snippet: false,
    steps: [
      {
        title: "Put a 32 by 32 image in your public folder",
        text: "Any PNG with a transparent background will do. The converter makes one from a picture, and tells you where the hotspot is.",
      },
      {
        title: "Write it as an arbitrary value",
        text: "The two numbers are the pixel that clicks. Underscores become spaces when Tailwind builds the CSS, except inside the url.",
      },
      {
        title: "Move it to a variable once you use it twice",
        text: "The round brackets are short for var(), so the class stays readable and the image is named in one place.",
      },
    ],
    code: [
      {
        title: "One element",
        language: "html",
        code: `<button class="cursor-[url(/hand.png)_12_3,_pointer]">
  Press me
</button>`,
      },
      {
        title: "app.css",
        language: "css",
        code: `@import "tailwindcss";

:root {
  --cursor-wand: url("/wand.png") 4 3, auto;
}`,
      },
      {
        title: "Anywhere",
        language: "html",
        code: `<section class="cursor-(--cursor-wand)">…</section>`,
      },
    ],
    notes: [
      "The round brackets are Tailwind 4. In version 3, write cursor-[var(--cursor-wand)].",
      "Don’t build the class name from pieces in JavaScript. Tailwind reads your files as plain text and only makes classes it can find whole.",
      "Every pack here has a CSS file full of variables like --gallery-grab, which work in the same brackets.",
    ],
    source: {
      label: "Tailwind CSS: cursor",
      url: "https://tailwindcss.com/docs/cursor",
    },
    links: [
      { label: "Check your cursor CSS", href: "/tools/css" },
      { label: "Turn a picture into a cursor", href: "/tools/convert" },
      { label: "Packs with CSS variables", href: "/packs" },
    ],
  },
  {
    id: "react",
    name: "React",
    title: "Custom cursor for React",
    answer:
      "Run one shadcn command to copy a cursor into your project, then render CustomCursor once near the root. React is its only dependency, and moving the mouse never re-renders anything.",
    ground: "cobalt",
    art: ["atom", "pixel-rocket", "hand-point"],
    snippet: false,
    steps: [
      {
        title: "Add a cursor",
        text: "Swap penguin for the id of any cursor in the gallery.",
      },
      {
        title: "Render it once",
        text: "Put it next to your routes, not inside a page, so it stays when people move around.",
      },
    ],
    code: [
      { title: "Terminal", language: "bash", code: add("penguin") },
      {
        title: "src/App.tsx",
        language: "tsx",
        code: `import { CustomCursor } from "@/components/cursor/custom-cursor";
import PenguinCursor from "@/components/cursor/penguin";

export default function App() {
  return (
    <>
      <Routes />
      <CustomCursor cursor={PenguinCursor} size={34} />
    </>
  );
}`,
      },
    ],
    notes: [
      "No shadcn setup? Copy the two files from the React tab of any cursor. They have no other imports.",
    ],
  },
  {
    id: "nextjs",
    name: "Next.js",
    title: "Custom cursor for Next.js",
    answer:
      "Add a cursor with the shadcn CLI and render CustomCursor inside body in app/layout.tsx. It is already marked as a client component, so your layout stays on the server.",
    ground: "ink",
    art: ["rocket", "quiet-stack", "pixel-ghost"],
    snippet: false,
    steps: [
      { title: "Add a cursor", text: "Any id from the gallery works." },
      {
        title: "Put it in the root layout",
        text: "Layouts don’t remount between pages, so the cursor carries on through navigation.",
      },
    ],
    code: [
      { title: "Terminal", language: "bash", code: add("rocket") },
      {
        title: "app/layout.tsx",
        language: "tsx",
        code: `import { CustomCursor } from "@/components/cursor/custom-cursor";
import RocketCursor from "@/components/cursor/rocket";

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>
        {children}
        <CustomCursor cursor={RocketCursor} />
      </body>
    </html>
  );
}`,
      },
    ],
    notes: [
      "For one route only, render it in that route’s layout or page.",
      "With the Pages Router, put it in _app.tsx after Component.",
    ],
  },
  {
    id: "vue",
    name: "Vue",
    title: "Custom cursor and mouse trail for Vue",
    answer:
      "Cursors come as a plain HTML snippet you can put in index.html. Effects are ordinary functions: call one in onMounted, and call what it returns in onUnmounted.",
    ground: "mint",
    art: ["koi", "pixel-plant", "cactus"],
    snippet: true,
    steps: [
      {
        title: "For a cursor, paste the snippet in index.html",
        text: "Before </body>, after your app’s script tag. It lives outside Vue and survives route changes.",
      },
      {
        title: "For an effect, copy its source",
        text: "Save the effect and stage.ts from its page into your project.",
      },
      {
        title: "Start and stop it with the component",
        text: "Pass target to keep it inside one element.",
      },
    ],
    code: [
      {
        title: "Trail.vue",
        language: "vue",
        code: `<script setup>
import { onMounted, onUnmounted, useTemplateRef } from "vue";
import { silk } from "./effects/silk";

const box = useTemplateRef("box");
let stop;
onMounted(() => (stop = silk({ target: box.value })));
onUnmounted(() => stop());
</script>

<template>
  <section ref="box"><slot /></section>
</template>`,
      },
    ],
    notes: [
      "In Nuxt, onMounted only runs in the browser, so this is safe with server rendering.",
    ],
  },
  {
    id: "svelte",
    name: "Svelte",
    title: "Custom cursor and mouse trail for Svelte",
    answer:
      "Paste a cursor’s HTML snippet into app.html, or run an effect from $effect. An effect returns the function that stops it, which is exactly what $effect wants back.",
    ground: "tomato",
    art: ["match", "chili", "pixel-heart"],
    snippet: true,
    steps: [
      {
        title: "For a cursor, paste the snippet in src/app.html",
        text: "Before </body>. It works on every page.",
      },
      {
        title: "For an effect, copy its source",
        text: "Save the effect and stage.ts from its page into src/lib/effects.",
      },
    ],
    code: [
      {
        title: "Trail.svelte",
        language: "svelte",
        code: `<script>
  import { silk } from "$lib/effects/silk";

  let { children } = $props();
  let box = $state();
  $effect(() => silk({ target: box }));
</script>

<section bind:this={box}>
  {@render children()}
</section>`,
      },
    ],
  },
  {
    id: "astro",
    name: "Astro",
    title: "Custom cursor for Astro",
    answer:
      "Save a cursor’s HTML snippet as a component and use it in your base layout. It ships no framework, so your pages stay as light as they were.",
    ground: "plum",
    art: ["astronaut", "planet", "ufo"],
    snippet: true,
    steps: [
      {
        title: "Save the snippet as src/components/Cursor.astro",
        text: "Add is:inline to its script and style tags so Astro leaves them alone.",
      },
      {
        title: "Use it in your layout",
        text: "Before </body>, so every page that uses the layout gets it.",
      },
    ],
    code: [
      {
        title: "src/layouts/Base.astro",
        language: "astro",
        code: `---
import Cursor from "../components/Cursor.astro";
---
<html lang="en">
  <body>
    <slot />
    <Cursor />
  </body>
</html>`,
      },
    ],
  },
  {
    id: "webflow",
    name: "Webflow",
    title: "How to add a custom cursor in Webflow",
    answer:
      "Open Site settings, go to Custom code, and paste the snippet into Footer code. Save and publish. Custom code only runs on the published site, so you won’t see it in the Designer.",
    ground: "cobalt",
    art: ["hand-ok", "quiet-half", "foam-finger"],
    snippet: true,
    steps: [
      {
        title: "Copy a cursor from the picker",
        text: "Each one is a single block of code.",
      },
      {
        title: "Open Site settings, then Custom code",
        text: "Paste it into Footer code. For one page only, use “Before </body> tag” in that page’s settings.",
      },
      {
        title: "Save and publish",
        text: "Then open the live site to try it.",
      },
    ],
    notes: [
      "Webflow needs a paid plan for custom code. Which one has changed over the years, so check their pricing page.",
      "Webflow limits how much custom code a site can have. One cursor uses a small part of it.",
    ],
    source: {
      label: "Webflow Help: custom code",
      url: "https://help.webflow.com/hc/en-us/articles/33961357265299",
    },
  },
  {
    id: "framer",
    name: "Framer",
    title: "How to add a custom cursor in Framer",
    answer:
      "In your project’s settings, find Custom Code, add a script, choose the end of the body tag, and paste the snippet. Publish to see it, because custom code doesn’t run in the editor.",
    ground: "lilac",
    art: ["quiet-petals", "hand-wave", "wand"],
    snippet: true,
    steps: [
      {
        title: "Copy a cursor from the picker",
        text: "The whole block, including the style and script tags.",
      },
      {
        title: "Open the site’s settings and find Custom Code",
        text: "Add it at the end of the body tag, for all pages.",
      },
      {
        title: "Publish",
        text: "The editor preview doesn’t run custom code, so check the live page.",
      },
    ],
    notes: [
      "Framer can also use one of your own components as the cursor: select the page’s breakpoint and choose it under the cursor property. That needs no code. This is for when you want one of these.",
      "Custom code needs a paid site plan.",
    ],
    source: {
      label: "Framer: custom code",
      url: "https://www.framer.com/developers/custom-code",
    },
  },
  {
    id: "wordpress",
    name: "WordPress",
    title: "How to add a custom cursor in WordPress",
    answer:
      "Install a header and footer plugin such as WPCode, paste the snippet into its Footer box and save. For a single page, add a Custom HTML block and paste it there.",
    ground: "sky",
    art: ["typewriter", "fountain-pen", "owl"],
    snippet: true,
    steps: [
      {
        title: "Install a header and footer plugin",
        text: "WPCode is free and in the WordPress plugin directory. Others do the same job.",
      },
      {
        title: "Paste the snippet in the Footer box",
        text: "It will load on every page of the site.",
      },
      {
        title: "Clear your cache",
        text: "If you use a caching plugin, clear it, or you will keep seeing the old page.",
      },
    ],
    notes: [
      "WordPress strips script tags for accounts that can’t post unfiltered HTML. Use an administrator account.",
    ],
    source: {
      label: "WPCode on WordPress.org",
      url: "https://wordpress.org/plugins/insert-headers-and-footers/",
    },
  },
  {
    id: "shopify",
    name: "Shopify",
    title: "How to add a custom cursor to a Shopify store",
    answer:
      "Go to Online Store, Themes, Edit code, open theme.liquid in the Layout folder, and paste the snippet just above the closing body tag. Duplicate the theme first, so you can go back.",
    ground: "grass",
    art: ["crown", "gem", "pixel-coin"],
    snippet: true,
    steps: [
      {
        title: "Duplicate your theme",
        text: "In Online Store, Themes, use the menu next to your theme. It takes a minute and saves a bad day.",
      },
      {
        title: "Open Edit code, Layout, theme.liquid",
        text: "Scroll to the bottom and find </body>.",
      },
      {
        title: "Paste the snippet just above it and save",
        text: "Preview the theme before you publish.",
      },
    ],
    notes: [
      "Think about leaving it off product and cart pages. People there are trying to get something done.",
    ],
  },
  {
    id: "squarespace",
    name: "Squarespace",
    title: "How to add a custom cursor in Squarespace",
    answer:
      "Open Settings, find Code Injection, paste the snippet into the Footer box and save. On newer sites it is under Developer Tools, on older ones under Advanced.",
    ground: "bone",
    art: ["quiet-square", "camera", "origami-crane"],
    snippet: true,
    steps: [
      {
        title: "Open Settings and find Code Injection",
        text: "Look under Developer Tools, or Advanced on older sites.",
      },
      {
        title: "Paste the snippet in Footer",
        text: "Squarespace puts it right before </body> on every page.",
      },
      {
        title: "Save and open your site",
        text: "Use a private window, so you see what visitors see.",
      },
    ],
    notes: [
      "Code Injection isn’t part of every plan. If you can’t find it, that is probably why.",
    ],
  },
  {
    id: "wix",
    name: "Wix",
    title: "How to add a custom cursor in Wix",
    answer:
      "In your dashboard, open Settings, then Custom Code, add the snippet, choose all pages, and place it in Body, end. Wix asks for a published site with its own domain first.",
    ground: "marigold",
    art: ["hot-air-balloon", "donut", "pinwheel"],
    snippet: true,
    steps: [
      {
        title: "Open Settings, then Custom Code",
        text: "Press Add Custom Code and paste the snippet.",
      },
      {
        title: "Choose all pages, and Body, end",
        text: "Under “Place Code in”, pick the last option.",
      },
      {
        title: "Apply, then visit the live site",
        text: "It doesn’t show in the editor.",
      },
    ],
    source: {
      label: "Wix Help: embedding custom code",
      url: "https://support.wix.com/en/article/wix-editor-embedding-custom-code-on-your-site",
    },
  },
  {
    id: "roblox",
    name: "Roblox",
    title: "How to change the mouse cursor in a Roblox game",
    answer:
      "In Roblox Studio, import your picture and set the MouseIcon property of UserInputService to its asset ID from a LocalScript. That changes the cursor inside your own game only. Players can’t use it to change the cursor in someone else’s.",
    ground: "tomato",
    art: ["pixel-sword", "pixel-coin", "gamepad"],
    snippet: false,
    steps: [
      {
        title: "Make a PNG with the tip in the middle",
        text: "Roblox clicks at the centre of the picture, not at a hotspot you choose. On a 64 by 64 canvas, draw an arrow so that its tip sits at the centre and leave the rest empty.",
      },
      {
        title: "Import it in Studio",
        text: "Use the import button in the Asset Manager. New images go through moderation first. Then right-click the image and copy its asset ID.",
      },
      {
        title: "Set MouseIcon in a LocalScript",
        text: "Put the script in StarterPlayerScripts, and swap the number for your own ID.",
      },
    ],
    code: [
      {
        title: "LocalScript",
        language: "lua",
        code: `local UserInputService = game:GetService("UserInputService")

UserInputService.MouseIcon = "rbxassetid://YOUR_ASSET_ID"`,
      },
      {
        title: "To hide it instead",
        language: "lua",
        code: `UserInputService.MouseIconEnabled = false`,
      },
    ],
    notes: [
      "These steps follow Roblox’s own documentation. We haven’t published a game with one.",
      "Over buttons, text boxes and proximity prompts, Roblox shows its own cursor and ignores yours.",
      "Older tutorials use Mouse.Icon. It is still in the reference, which sends new work to UserInputService. That page is also where the 256 pixel limit and the centred click are written down.",
      "To hide the cursor, use MouseIconEnabled. Roblox asks you not to use an invisible picture.",
    ],
    source: {
      label: "Roblox: mouse and keyboard input",
      url: "https://create.roblox.com/docs/input/mouse-and-keyboard",
    },
    links: [
      { label: "Draw one in the pixel editor", href: "/studio/pixels" },
      { label: "Pixel cursors", href: "/cursors/tag/pixel" },
    ],
  },
  {
    id: "minecraft",
    name: "Minecraft",
    title: "How to get a custom cursor in Minecraft Java Edition",
    answer:
      "You need a mod, because the cursor textures in a resource pack are read by the mod and not by the game. Cursors Extended does it for Fabric, Forge, NeoForge and Quilt. Install it, then add a resource pack with your PNG in its cursors folder.",
    ground: "grass",
    art: ["pixel-minecart", "pixel-chest", "pixel-slime"],
    snippet: false,
    steps: [
      {
        title: "Install Cursors Extended",
        text: "Get the file for your loader and your version of the game from Modrinth. On Fabric it needs Fabric API too.",
      },
      {
        title: "Name your PNG after the cursor it replaces",
        text: "default.png is the arrow, pointing_hand.png shows over buttons and ibeam.png over text fields. The smallest size allowed is 8 by 8, and 16, 32 or 64 look best.",
      },
      {
        title: "Put it in a resource pack",
        text: "Use the folder below. The mod’s guide has an example pack to start from.",
      },
      {
        title: "Set the hotspot, if it isn’t the top left corner",
        text: "Add a second file with the same name plus .json. xhot and yhot are counted in pixels from the top left.",
      },
    ],
    code: [
      {
        title: "Where the picture goes",
        language: "txt",
        code: `my-pack/
  pack.mcmeta
  assets/cursors_extended/textures/gui/sprites/cursors/
    default.png
    default.png.json`,
      },
      {
        title: "default.png.json",
        language: "json",
        code: `{
  "cursor": { "scale": 1, "xhot": 4, "yhot": 3 }
}`,
      },
    ],
    notes: [
      "Packs made for 1.21.8 and older don’t work on 1.21.9 and newer, or the other way round. The mod’s site has a converter.",
      "For an animated cursor, stack the frames from top to bottom in one PNG and add an animation entry to the JSON.",
      "The mod isn’t made by Mojang, or by us. We read its documentation and haven’t tested our drawings in the game.",
    ],
    source: {
      label: "Cursors Extended: making a resource pack",
      url: "https://fishstiz.github.io/cursors_extended-wiki/resource-pack/getting-started",
    },
    links: [
      { label: "Draw one in the pixel editor", href: "/studio/pixels" },
      { label: "Pixel cursors", href: "/cursors/tag/pixel" },
    ],
  },
  {
    id: "obs",
    name: "OBS",
    title: "How to show a custom cursor in OBS",
    answer:
      "Change the pointer on your computer, not in OBS. OBS has no cursor setting beyond showing it or hiding it, so it records the pointer your system is using. Install a pack, capture your display and leave the cursor option on.",
    ground: "plum",
    art: ["camera", "arcade~arrow", "signal~hand"],
    snippet: false,
    steps: [
      {
        title: "Install a pointer pack",
        text: "The Windows, Mac and Linux guides here each take a few minutes. A big pack with a thick outline is easier to follow on a small video.",
      },
      {
        title: "Add a Display Capture source",
        text: "It records the whole screen. On macOS 13 and later, and on Linux, the source is called Screen Capture instead. In its properties, check that the cursor option is on. It is called Show Cursor or Capture Cursor, and OBS turns it on to begin with.",
      },
      {
        title: "Record ten seconds and watch it back",
        text: "Do it before you go live, with the pointer over the things you plan to show.",
      },
    ],
    notes: [
      "These steps come from OBS’s own guide. We haven’t recorded with every source type ourselves.",
      "In Game Capture, the option doesn’t apply to a cursor the game draws itself. That one is always recorded.",
      "People on the OBS forum have reported Window Capture showing a small default arrow where Display Capture showed their own. If that happens to you, switch sources.",
      "A cursor pasted into a Browser Source won’t follow your mouse around the screen. It is a separate web page, and it can’t see where your pointer is.",
    ],
    source: {
      label: "OBS: display capture sources",
      url: "https://obsproject.com/kb/display-capture-sources",
    },
    links: [
      { label: "Pointer packs", href: "/packs" },
      { label: "Install on Windows", href: "/use/windows" },
      { label: "Install on a Mac", href: "/use/mac" },
      { label: "Install on Linux", href: "/use/linux" },
    ],
  },
  {
    id: "notion",
    name: "Notion",
    title: "Can you use a custom cursor in Notion?",
    answer:
      "No, not on the page itself. Notion has no place for your own CSS or scripts, and the settings for a published Notion Site stop at the theme, icon, navigation, previews and analytics. You can change the pointer on your own computer, or embed a page of your own that has one.",
    ground: "bone",
    art: ["quiet-square", "fountain-pen", "paperclip"],
    snippet: true,
    steps: [
      {
        title: "If it is only for you, change your computer’s pointer",
        text: "A pack changes the arrow in every app, Notion included. Nobody else will see it.",
      },
      {
        title: "If it is for visitors, embed a page you host",
        text: "Paste a cursor’s snippet into that page, then type /embed in Notion and give it the address. The cursor works inside the frame and stops at its edge.",
      },
      {
        title: "If the whole site needs one, build it somewhere else",
        text: "Webflow, Framer and WordPress all have a box for custom code. The guides are below.",
      },
    ],
    notes: [
      "A site on its own domain can be sent through Cloudflare, which can add code on the way past. People do it. Notion doesn’t document it, so expect to look after it yourself.",
      "Notion’s custom blocks, on Business and Enterprise plans, do run code. They run in a sandbox of their own, separate from the page around them.",
    ],
    source: {
      label: "Notion: what you can customise on a Site",
      url: "https://www.notion.com/help/edit-and-customize-your-notion-sites",
    },
    links: [
      { label: "Pointer packs for your computer", href: "/packs" },
      { label: "Webflow guide", href: "/use/webflow" },
      { label: "Framer guide", href: "/use/framer" },
    ],
  },
  {
    id: "windows",
    name: "Windows",
    title: "How to change your mouse cursor on Windows 11 and 10",
    answer:
      "Download a pack, unzip it, right-click install.inf and choose Install. Then open Settings, Bluetooth & devices, Mouse, Additional mouse settings, Pointers, choose the pack under Scheme and press OK.",
    ground: "tomato",
    art: ["arcade~arrow", "whiskers~hand", "onebit~wait"],
    snippet: false,
    steps: [
      {
        title: "Download a pack and unzip it",
        text: "Every pack here has a “Get it for Windows” button. If yours says Linux or Mac, change it with the arrow beside it. Windows can’t install from inside the zip.",
      },
      {
        title: "Right-click install.inf and choose Install",
        text: "On Windows 11 it is behind “Show more options”. Windows asks for permission, because the files go in the Windows folder.",
      },
      {
        title: "Open Additional mouse settings, then Pointers",
        text: "In Settings, go to Bluetooth & devices, then Mouse. Additional mouse settings is near the bottom.",
      },
      {
        title: "Choose the pack under Scheme and press OK",
        text: "To use a single file instead, pick a pointer in the list, press Browse and open a .cur or .ani.",
      },
    ],
    notes: [
      "To go back, choose “Windows Default” under Scheme.",
      "A cursor is never an .exe. If a site gives you an installer, close the tab.",
    ],
  },
  {
    id: "mac",
    name: "Mac",
    title: "How to change your mouse cursor on a Mac",
    answer:
      "macOS can change the pointer’s size and colours in System Settings, Accessibility, Display, Pointer. It has no way to change its shape. For that, install the free app Mousecape, then download any pack here for Mac and open the .cape file.",
    ground: "slate",
    art: ["chrome~arrow", "bubblegum~arrow", "papercut~arrow"],
    snippet: false,
    steps: [
      {
        title: "For size and colour, use System Settings",
        text: "Accessibility, Display, then Pointer. This is built in and safe.",
      },
      {
        title: "For a new shape, install Mousecape",
        text: "Mousecape-swiftUI is the rewrite that is still looked after. It is free and needs macOS 14 or later.",
      },
      {
        title: "Download a pack for Mac and open it",
        text: "Choose Mac beside the download button. You get one .cape file. Double-click it, or drag it onto the Mousecape window.",
      },
      {
        title: "Select it and press Apply",
        text: "A single cursor works the same way, and only changes the arrow.",
      },
    ],
    notes: [
      "The app isn’t signed by Apple and uses private parts of the system, so macOS will warn you and an update could break it. Read its notes first.",
      "We build the .cape to match Mousecape’s source code and test that it reads back, but we haven’t opened one on a real Mac yet.",
      "Mousecape has no slot for the handwriting and alternate pointers, so those two are left out.",
    ],
    source: {
      label: "Mousecape-swiftUI on GitHub",
      url: "https://github.com/sdmj76/Mousecape-swiftUI",
    },
  },
  {
    id: "linux",
    name: "Linux",
    title: "How to change your mouse cursor on Linux",
    answer:
      "Download a pack for Linux, unpack it into the .icons folder in your home folder, and choose it in GNOME Tweaks or in Plasma’s System Settings. It is an ordinary Xcursor theme, so there is nothing to convert.",
    ground: "marigold",
    art: ["onebit~arrow", "tentacle~hand", "crayon~wait"],
    snippet: false,
    steps: [
      {
        title: "Download a pack for Linux",
        text: "Choose Linux beside the download button. You get a .tar.gz with one theme folder inside.",
      },
      {
        title: "Unpack it into ~/.icons",
        text: "Use the command below, or your file manager. The folder is hidden, so press Ctrl and H to see it.",
      },
      {
        title: "Choose the theme",
        text: "In GNOME, use Tweaks, under Appearance. In Plasma, use System Settings, under Cursors.",
      },
      {
        title: "Sign out and back in",
        text: "Apps that were already open can hold on to the old pointer until then.",
      },
    ],
    code: [
      {
        title: "Terminal",
        language: "bash",
        code: `mkdir -p ~/.icons
tar -xzf ~/Downloads/arcade-cursors.tar.gz -C ~/.icons

# On GNOME, this chooses it too
gsettings set org.gnome.desktop.interface cursor-theme 'Arcade'`,
      },
    ],
    notes: [
      "To go back, choose the theme you had before. GNOME’s is called Adwaita.",
      "A single cursor downloads as a theme that only changes the arrow. The rest come from Adwaita, if you have it.",
      "The files load correctly in libXcursor, the library most Linux desktops use, but we haven’t tried them on a full desktop yet.",
    ],
    source: {
      label: "ArchWiki: cursor themes",
      url: "https://wiki.archlinux.org/title/Cursor_themes",
    },
  },
  {
    id: "chromebook",
    name: "Chromebook",
    title: "How to change your cursor on a Chromebook",
    answer:
      "You can change its size and its colour, but not its shape. Open Settings, then Accessibility, then Cursor and touchpad. ChromeOS has no setting that takes a cursor file, so the packs here won’t install on one.",
    ground: "mint",
    art: ["quiet-arrow", "gallery~arrow", "browser"],
    snippet: false,
    steps: [
      {
        title: "Open Settings, then Accessibility",
        text: "Choose Cursor and touchpad.",
      },
      {
        title: "Pick a size and a colour",
        text: "Both apply everywhere, in every app and on every page that doesn’t bring its own cursor.",
      },
      {
        title: "Turn on the highlight, if you keep losing it",
        text: "The same settings can highlight the mouse cursor, so it is easier to find.",
      },
    ],
    notes: [
      "A browser extension can change the shape, but only on web pages. The desktop, the shelf and Settings keep the normal arrow.",
      "An extension like that has to read and change every page you open. Check who made it first.",
      "On a site of your own, a CSS cursor works on a Chromebook the way it does in Chrome anywhere else.",
    ],
    source: {
      label: "Google: Chromebook accessibility features",
      url: "https://support.google.com/chromebook/answer/177893",
    },
    links: [
      { label: "Put one on your website", href: "/use/css" },
      { label: "Every CSS cursor", href: "/css-cursors" },
    ],
  },
];
