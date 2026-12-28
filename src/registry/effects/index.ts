import type { Ground } from "@/lib/art/grounds";

export type EffectOption =
  | {
      key: string;
      label: string;
      type: "range";
      min: number;
      max: number;
      step: number;
      value: number;
      unit?: string;
    }
  | { key: string; label: string; type: "color"; value: string }
  | { key: string; label: string; type: "colors"; value: string[] }
  | { key: string; label: string; type: "text"; value: string }
  | {
      key: string;
      label: string;
      type: "choice";
      choices: string[];
      value: string;
    };

export interface EffectMeta {
  /** File name in this folder, without the extension. */
  id: string;
  /** The exported function. */
  fn: string;
  name: string;
  about: string;
  /** trail follows behind; field changes the area around the pointer; pointer replaces it. */
  kind: "trail" | "field" | "pointer";
  tags: string[];
  ground: Ground;
  added: string;
  /** What the detail page lets people change. Defaults match the source. */
  options: EffectOption[];
}

export const EFFECTS: EffectMeta[] = [
  {
    id: "silk",
    fn: "silk",
    name: "Silk",
    about: "Three ribbons that follow with a little weight of their own.",
    kind: "trail",
    tags: ["ribbon", "color"],
    ground: "bone",
    added: "2026-12-29",
    options: [
      {
        key: "colors",
        label: "Ribbons",
        type: "colors",
        value: ["#ff5436", "#ffb81f", "#2a4bff"],
      },
      {
        key: "width",
        label: "Width",
        type: "range",
        min: 2,
        max: 40,
        step: 1,
        value: 14,
        unit: "px",
      },
      {
        key: "length",
        label: "Length",
        type: "range",
        min: 8,
        max: 60,
        step: 1,
        value: 26,
      },
    ],
  },
];
