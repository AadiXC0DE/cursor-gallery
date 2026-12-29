import { useSyncExternalStore } from "react";

/** Less motion was asked for, so nothing flies, shakes or squashes. */
export const calm = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const coarse = () => window.matchMedia("(pointer: coarse)").matches;

/* Sound. Off until someone asks for it, and made on the spot. */

const SOUND = "cursor-gallery:sound";
const listeners = new Set<() => void>();
let on: boolean | undefined;
let audio: AudioContext | undefined;

function soundOn() {
  if (on === undefined)
    try {
      on = localStorage.getItem(SOUND) === "on";
    } catch {
      on = false;
    }
  return on;
}

export function toggleSound() {
  on = !soundOn();
  try {
    localStorage.setItem(SOUND, on ? "on" : "off");
  } catch {
    // It still works until they leave.
  }
  listeners.forEach((listener) => listener());
  play("pop");
}

export const useSound = () =>
  useSyncExternalStore(
    (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    soundOn,
    () => false
  );

/** Start pitch, end pitch, seconds, loudness, shape, and a delay. */
type Note = [number, number, number, number, OscillatorType, number?];

const SOUNDS = {
  tick: [[900, 700, 0.03, 0.12, "square"]],
  pop: [[320, 760, 0.07, 0.25, "sine"]],
  hit: [
    [190, 70, 0.09, 0.4, "triangle"],
    [1400, 500, 0.02, 0.1, "square"],
  ],
  miss: [[120, 80, 0.12, 0.2, "sawtooth"]],
  splash: [
    [500, 1300, 0.09, 0.2, "sine"],
    [900, 300, 0.12, 0.14, "sine", 0.06],
  ],
  crash: [
    [1900, 260, 0.1, 0.14, "square"],
    [2600, 700, 0.14, 0.1, "square", 0.05],
    [140, 50, 0.16, 0.35, "triangle"],
  ],
  win: [
    [392, 392, 0.09, 0.22, "triangle"],
    [523, 523, 0.09, 0.22, "triangle", 0.1],
    [784, 784, 0.18, 0.22, "triangle", 0.2],
  ],
  lose: [
    [294, 277, 0.14, 0.22, "triangle"],
    [220, 98, 0.4, 0.25, "triangle", 0.16],
  ],
} satisfies Record<string, Note[]>;

export function play(name: keyof typeof SOUNDS) {
  if (!soundOn()) return;
  try {
    audio ??= new AudioContext();
    void audio.resume();
    for (const note of SOUNDS[name] as Note[]) {
      const [from, to, length, loud, shape, wait = 0] = note;
      const start = audio.currentTime + wait;
      const tone = audio.createOscillator();
      const volume = audio.createGain();
      tone.type = shape;
      tone.frequency.setValueAtTime(from, start);
      tone.frequency.exponentialRampToValueAtTime(to, start + length);
      volume.gain.setValueAtTime(loud * 0.5, start);
      volume.gain.exponentialRampToValueAtTime(0.001, start + length);
      tone.connect(volume).connect(audio.destination);
      tone.start(start);
      tone.stop(start + length);
    }
  } catch {
    // No sound card, no sound.
  }
}

/* Impact. */

/** Throws a few drawings out of a point on the field. */
export function burst(
  field: HTMLElement | null,
  x: number,
  y: number,
  arts: string[],
  count = 5,
  size = 34
) {
  if (!field || calm()) return;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement("img");
    piece.src = `/art/${arts[i % arts.length]}.svg`;
    piece.alt = "";
    piece.draggable = false;
    piece.style.cssText = `position:absolute;left:${x - size / 2}px;top:${y - size / 2}px;width:${size}px;height:${size}px;pointer-events:none;z-index:900`;
    field.append(piece);
    const angle = ((i + Math.random() * 0.7) / count) * Math.PI * 2;
    const far = size * (1.6 + Math.random() * 1.6);
    const dx = Math.cos(angle) * far;
    const dy = Math.sin(angle) * far - size;
    const turn = (Math.random() - 0.5) * 540;
    piece.animate(
      [
        { transform: "scale(0.4)" },
        {
          transform: `translate(${dx}px, ${dy}px) rotate(${turn * 0.6}deg)`,
          easing: "ease-in",
          offset: 0.45,
        },
        {
          transform: `translate(${dx * 1.35}px, ${dy + size * 5}px) rotate(${turn}deg) scale(0.7)`,
          opacity: 0,
        },
      ],
      { duration: 620 + Math.random() * 200, easing: "ease-out" }
    ).onfinish = () => piece.remove();
  }
}

/** Squashes something for a moment, on top of wherever it already is. */
export function squash(element: Element | null | undefined, amount = 0.28) {
  if (!element || calm()) return;
  element.animate(
    [
      { transform: `scale(${1 + amount}, ${1 - amount})` },
      { transform: `scale(${1 - amount / 2}, ${1 + amount / 2})`, offset: 0.4 },
      { transform: "scale(1)" },
    ],
    { duration: 240, easing: "ease-out", composite: "add" }
  );
}

/** A knock to everything on the field. */
export function shake(element: Element | null | undefined, by = 7) {
  if (!element || calm()) return;
  element.animate(
    [by, -by * 0.8, by * 0.5, 0].map((x) => ({
      transform: `translate(${x}px, ${-x / 2}px)`,
    })),
    { duration: 190 }
  );
}

/** Tells a game that its field has another shape now, as when a phone turns. */
export function onReshape(field: HTMLElement, tell: () => void) {
  let { clientWidth: w, clientHeight: h } = field;
  const watch = new ResizeObserver(() => {
    if (field.clientWidth === w && field.clientHeight === h) return;
    w = field.clientWidth;
    h = field.clientHeight;
    tell();
  });
  watch.observe(field);
  return () => watch.disconnect();
}

/* Chance, and the daily round. */

export const today = (at = Date.now()) =>
  new Date(at).toISOString().slice(0, 10);

/** The same numbers in the same order for the same word, everywhere. */
export function seeded(word: string) {
  let a = 2166136261;
  for (const letter of word)
    a = Math.imul(a ^ letter.charCodeAt(0), 16777619) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffled<T>(items: T[], random: () => number) {
  const all = [...items];
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [all[i], all[j]] = [all[j], all[i]];
  }
  return all;
}

export interface Daily {
  day: string;
  streak: number;
  /** Your first go that day, the one that counts. */
  /** Null for a round that was lost. It still used up the day. */
  score: number | null;
}

const dailyKey = (id: string) => `cursor-gallery:daily:${id}`;

export function readDaily(id: string): Daily | null {
  try {
    const saved = JSON.parse(localStorage.getItem(dailyKey(id)) ?? "null");
    // Anyone can write in here, and a broken note must not break the page.
    return typeof saved?.day === "string" &&
      Number.isFinite(saved.streak) &&
      (saved.score === null || Number.isFinite(saved.score))
      ? saved
      : null;
  } catch {
    return null;
  }
}

/** Only the first go of a day is written down. */
export function saveDaily(
  id: string,
  day: string,
  score: number | null
): Daily {
  const before = readDaily(id);
  if (before?.day === day) return before;
  const yesterday = today(Date.parse(day) - 86_400_000);
  const kept = before?.day === yesterday ? before.streak : 0;
  const streak = score === null ? 0 : kept + 1;
  const daily = { day, streak, score };
  try {
    localStorage.setItem(dailyKey(id), JSON.stringify(daily));
  } catch {
    // Nowhere to keep a streak.
  }
  return daily;
}
