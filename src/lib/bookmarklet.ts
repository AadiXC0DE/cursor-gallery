import type { LiveArt } from "@/lib/hand";

/**
 * A `javascript:` address that puts a cursor on whatever page is open, and
 * takes it off again the second time. Self-contained, so it makes no requests
 * and works on sites that block outside scripts.
 */
export function bookmarklet(art: LiveArt, size = 36) {
  const left = (-art.hotspot[0] / art.box) * size;
  const top = (-art.hotspot[1] / art.box) * size;
  const html =
    `<style>html.cg-on,html.cg-on *{cursor:none!important}#cg-cursor{all:initial;position:fixed;left:${left}px;top:${top}px;z-index:2147483647;pointer-events:none}${art.css}</style>` +
    `<svg width="${size}" height="${size}" viewBox="0 0 ${art.box} ${art.box}" fill="none" style="display:block;overflow:visible">${art.inner}</svg>`;
  const code = `(()=>{const w=window,d=document,r=d.documentElement;if(w.__cg)return w.__cg();const c=d.createElement("div");c.id="cg-cursor";c.innerHTML=${JSON.stringify(html)};r.append(c);r.classList.add("cg-on");const m=e=>{c.style.transform="translate("+e.clientX+"px,"+e.clientY+"px)";c.toggleAttribute("data-over",!!(e.target.closest&&e.target.closest("a,button,input,select,textarea,label,summary,[role=button]")))};const n=()=>c.setAttribute("data-down",""),u=()=>c.removeAttribute("data-down");w.addEventListener("pointermove",m,true);w.addEventListener("pointerdown",n,true);w.addEventListener("pointerup",u,true);w.__cg=()=>{w.removeEventListener("pointermove",m,true);w.removeEventListener("pointerdown",n,true);w.removeEventListener("pointerup",u,true);c.remove();r.classList.remove("cg-on");delete w.__cg}})()`;
  return `javascript:${encodeURIComponent(code)}`;
}
