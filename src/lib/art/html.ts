import { innerMarkup, stylesheet } from "./render";
import type { Art } from "./types";

const lines = (text: string, spaces: number) =>
  text
    .split("\n")
    .filter(Boolean)
    .map((line) => " ".repeat(spaces) + line)
    .join("\n");

/** One paste-anywhere snippet with no dependencies. */
export function htmlSource(art: Art, size = 34) {
  const id = `cursor-${art.id}`;
  const scale = size / art.box;
  const left = Math.round(-art.hotspot[0] * scale * 100) / 100;
  const top = Math.round(-art.hotspot[1] * scale * 100) / 100;
  const css = stylesheet(art);
  return `<!-- ${art.meta.name ?? art.id}, from Cursor Gallery. MIT licensed. -->
<div id="${id}" aria-hidden="true" hidden>
  <svg width="${size}" height="${size}" viewBox="0 0 ${art.box} ${art.box}" fill="none">
    ${innerMarkup(art)}
  </svg>
</div>

<style>
  #${id} { position: fixed; left: ${left}px; top: ${top}px; z-index: 2147483647; pointer-events: none; will-change: transform; }
  #${id} svg { display: block; overflow: visible; }
  .has-${id}, .has-${id} * { cursor: none !important; }
${lines(css, 2)}
</style>

<script>
  (() => {
    // Touch screens have no pointer to follow.
    if (!matchMedia("(hover: hover) and (pointer: fine)").matches) return;
    const cursor = document.getElementById("${id}");
    const clickable = "a, button, input, select, textarea, label, summary, [role=button]";

    addEventListener("pointermove", (event) => {
      if (event.pointerType === "touch") return;
      cursor.hidden = false;
      document.documentElement.classList.add("has-${id}");
      cursor.style.transform = \`translate(\${event.clientX}px, \${event.clientY}px)\`;
      cursor.toggleAttribute("data-over", !!event.target.closest?.(clickable));
    }, { passive: true });
    addEventListener("pointerdown", () => cursor.setAttribute("data-down", ""));
    addEventListener("pointerup", () => cursor.removeAttribute("data-down"));
    document.documentElement.addEventListener("pointerleave", () => { cursor.hidden = true; });
  })();
</script>
`;
}
