import { useSyncExternalStore } from "react";

/** What the visitor's pointer is doing, shared by every page. */
export type Worn = {
  kind: "cursor" | "pack" | "effect" | "mix";
  id: string;
  name: string;
};
export type Held = {
  id: string;
  /** The drawing it was lifted from. Null puts it straight in the hand. */
  element: HTMLElement | null;
};

interface HandState {
  /** Picked up from a tile for as long as the pointer stays on it. */
  held: Held | null;
  /** Kept on while moving around the site. */
  worn: Worn | null;
}

const KEY = "cursor-gallery:worn";
const EMPTY: HandState = { held: null, worn: null };
let state = EMPTY;
let restored = false;
const listeners = new Set<() => void>();

const update = (next: Partial<HandState>) => {
  state = { ...state, ...next };
  listeners.forEach((listener) => listener());
};

export const hold = (held: Held) => update({ held });
export const letGo = () => {
  if (state.held) update({ held: null });
};

export function wear(worn: Worn | null) {
  update({ worn });
  try {
    if (worn) localStorage.setItem(KEY, JSON.stringify(worn));
    else localStorage.removeItem(KEY);
  } catch {
    // Private windows can refuse storage. It still works until they leave.
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (!restored) {
    restored = true;
    try {
      const saved = localStorage.getItem(KEY);
      // Read here, so that a damaged save is caught and ignored.
      const worn = saved && JSON.parse(saved);
      if (worn) queueMicrotask(() => update({ worn }));
    } catch {}
  }
  return () => listeners.delete(listener);
}

export const useHand = () =>
  useSyncExternalStore(
    subscribe,
    () => state,
    () => EMPTY
  );

/** Everything needed to draw a cursor in the page. */
export interface LiveArt {
  id: string;
  name: string;
  box: number;
  hotspot: [number, number];
  pixelated: boolean;
  css: string;
  inner: string;
}

const cache = new Map<string, Promise<LiveArt>>();

export function loadArt(id: string) {
  let art = cache.get(id);
  if (!art) {
    art = fetch(`/art/${id}.json`).then((response) => {
      if (!response.ok) throw new Error(`No drawing called ${id}`);
      return response.json();
    });
    art.catch(() => cache.delete(id));
    cache.set(id, art);
  }
  return art;
}

/** Puts on a random cursor, never the same one twice in a row. */
export async function surprise() {
  const { cursors } = (await (await fetch("/cursors.json")).json()) as {
    cursors: { id: string; name: string }[];
  };
  const others = cursors.filter(({ id }) => id !== state.worn?.id);
  const { id, name } = others[Math.floor(Math.random() * others.length)];
  wear({ kind: "cursor", id, name });
}
