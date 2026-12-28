/**
 * Shared plumbing for Cursor Gallery effects: a canvas that fills its target,
 * pointer tracking, and a frame loop that sleeps when nothing is happening.
 * MIT licensed.
 */

export interface Pointer {
  /** Position inside the target, in CSS pixels. */
  x: number;
  y: number;
  /** Pixels moved since the last frame. */
  dx: number;
  dy: number;
  /** True while a button is held. */
  down: boolean;
  /** False before the first move and after the pointer leaves. */
  inside: boolean;
  /** The link, button or field under the pointer, if any, within the target. */
  over: Element | null;
}

export interface Stage {
  /** Where the effect lives. Add DOM nodes here if you need them. */
  layer: HTMLDivElement;
  canvas: HTMLCanvasElement;
  width: number;
  height: number;
  dpr: number;
  pointer: Pointer;
}

export interface StageOptions {
  /** Limit the effect to one element. Defaults to the whole page. */
  target?: HTMLElement;
  /** Hide the system cursor over the target. */
  hideCursor?: boolean;
  /** Draw above everything in the target. For effects that are the pointer. */
  front?: boolean;
  /** Run even when the visitor asked for less motion. Only for still effects. */
  ignoreReducedMotion?: boolean;
  /** Called once, before the first frame, and again after every resize. */
  resize?: (stage: Stage) => void;
  /** Return false when there is nothing left to draw, and the loop sleeps. */
  frame: (stage: Stage, dt: number, time: number) => boolean | void;
  press?: (stage: Stage) => void;
  release?: (stage: Stage) => void;
  /** Free anything the effect made outside the layer. */
  destroy?: (stage: Stage) => void;
}

const CLICKABLE =
  "a, button, input, select, textarea, label, summary, [role=button], [data-cursor]";

export function createStage(options: StageOptions): () => void {
  const { target } = options;
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (still && !options.ignoreReducedMotion) return () => {};

  const layer = document.createElement("div");
  layer.setAttribute("aria-hidden", "true");
  layer.style.cssText = `position:${target ? "absolute" : "fixed"};inset:0;overflow:hidden;pointer-events:none;z-index:${target ? (options.front ? 20 : 1) : 2147483646}`;
  const canvas = document.createElement("canvas");
  canvas.style.cssText = "position:absolute;inset:0;width:100%;height:100%";
  layer.append(canvas);
  if (target && getComputedStyle(target).position === "static")
    target.style.position = "relative";
  (target ?? document.body).append(layer);

  const stage: Stage = {
    layer,
    canvas,
    width: 0,
    height: 0,
    dpr: 1,
    pointer: {
      x: 0,
      y: 0,
      dx: 0,
      dy: 0,
      down: false,
      inside: false,
      over: null,
    },
  };
  const { pointer } = stage;

  let running = 0;
  let last = 0;
  let nextX = 0;
  let nextY = 0;

  const tick = (time: number) => {
    // A background tab can pause for minutes; never simulate that in one step.
    // The first frame after a sleep has nothing to measure from.
    const dt = last ? Math.min((time - last) / 1000 || 1 / 60, 1 / 20) : 1 / 60;
    last = time;
    pointer.dx = nextX - pointer.x;
    pointer.dy = nextY - pointer.y;
    pointer.x = nextX;
    pointer.y = nextY;
    const busy = options.frame(stage, dt, time / 1000);
    running = busy === false ? 0 : requestAnimationFrame(tick);
  };
  const wake = () => {
    if (running) return;
    last = 0;
    running = requestAnimationFrame(tick);
  };

  const measure = () => {
    stage.dpr = Math.min(devicePixelRatio || 1, 2);
    stage.width = layer.clientWidth;
    stage.height = layer.clientHeight;
    canvas.width = Math.round(stage.width * stage.dpr);
    canvas.height = Math.round(stage.height * stage.dpr);
    options.resize?.(stage);
    wake();
  };

  const place = (event: PointerEvent) => {
    const box = layer.getBoundingClientRect();
    nextX = event.clientX - box.left;
    nextY = event.clientY - box.top;
    if (!pointer.inside) {
      // Arrive where the pointer is instead of streaking in from the corner.
      pointer.x = nextX;
      pointer.y = nextY;
      pointer.inside = true;
    }
    const found =
      event.target instanceof Element ? event.target.closest(CLICKABLE) : null;
    // A link around the whole target is not something to react to.
    pointer.over = found !== host && host.contains(found) ? found : null;
    wake();
  };
  const move = (event: PointerEvent) => {
    if (event.pointerType !== "touch") place(event);
  };
  const press = (event: PointerEvent) => {
    place(event);
    pointer.down = true;
    options.press?.(stage);
  };
  const release = () => {
    if (!pointer.down) return;
    pointer.down = false;
    options.release?.(stage);
    wake();
  };
  const leave = () => {
    pointer.inside = false;
    pointer.over = null;
    wake();
  };

  const host: HTMLElement = target ?? document.documentElement;
  host.addEventListener("pointermove", move, { passive: true });
  host.addEventListener("pointerdown", press, { passive: true });
  host.addEventListener("pointerleave", leave);
  addEventListener("pointerup", release);
  addEventListener("pointercancel", release);
  const observer = new ResizeObserver(measure);
  observer.observe(layer);

  let style: HTMLStyleElement | undefined;
  if (options.hideCursor && matchMedia("(pointer: fine)").matches) {
    const id = `stage-${Math.random().toString(36).slice(2, 8)}`;
    host.setAttribute("data-stage", id);
    style = document.createElement("style");
    style.textContent = `[data-stage="${id}"], [data-stage="${id}"] * { cursor: none !important; }`;
    document.head.append(style);
  }
  measure();

  return () => {
    cancelAnimationFrame(running);
    running = -1;
    observer.disconnect();
    host.removeEventListener("pointermove", move);
    host.removeEventListener("pointerdown", press);
    host.removeEventListener("pointerleave", leave);
    removeEventListener("pointerup", release);
    removeEventListener("pointercancel", release);
    options.destroy?.(stage);
    style?.remove();
    layer.remove();
  };
}

/** A 2D context scaled so you can draw in CSS pixels. */
export function context2d({ canvas, dpr }: Stage) {
  const context = canvas.getContext("2d")!;
  context.setTransform(dpr, 0, 0, dpr, 0, 0);
  return context;
}

/** Frame-rate independent smoothing: the share of the gap to close in `dt`. */
export const ease = (perSecond: number, dt: number) =>
  1 - Math.exp(-perSecond * dt);

/** A number on a spring. Solved exactly, so any `dt` is safe. */
export function spring(start = 0) {
  return {
    at: start,
    speed: 0,
    /** `pull` is how fast it goes, `bounce` (0 to 1) how much it overshoots. */
    to(goal: number, pull: number, bounce: number, dt: number) {
      const off = this.at - goal;
      const drag = pull * (1 - bounce);
      const fade = Math.exp(-drag * dt);
      const beat = Math.sqrt(pull * pull - drag * drag);
      const cos = Math.cos(beat * dt);
      const sin = beat ? Math.sin(beat * dt) / beat : dt;
      const { speed } = this;
      this.at = goal + fade * (off * cos + (speed + drag * off) * sin);
      this.speed =
        fade * (speed * cos - (drag * speed + pull * pull * off) * sin);
      return this.at;
    },
  };
}

/** Where an element is inside the stage, and how round its corners are. */
export function boxOf({ layer }: Stage, element: Element) {
  const from = layer.getBoundingClientRect();
  const { left, top, width, height } = element.getBoundingClientRect();
  const corner = getComputedStyle(element).borderTopLeftRadius;
  const radius = parseFloat(corner) * (corner.endsWith("%") ? width / 100 : 1);
  return {
    x: left - from.left,
    y: top - from.top,
    width,
    height,
    radius: Math.min(radius || 0, width / 2, height / 2),
  };
}
