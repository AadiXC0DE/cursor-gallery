"use client";

import { useState } from "react";
import { CopyButton } from "@/components/code/copy-button";
import { RunEffect } from "@/components/effects/run";
import { WearButton } from "@/components/hand/wear-button";
import { DARK_GROUNDS, GROUNDS, type Ground } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";
import type { EffectMeta, EffectOption } from "@/registry/effects";

type Value = EffectOption["value"];
type Values = Record<string, Value>;

const defaults = (effect: EffectMeta): Values =>
  Object.fromEntries(effect.options.map(({ key, value }) => [key, value]));

/** Only what differs from the source's own defaults. */
const changes = (effect: EffectMeta, values: Values) =>
  Object.fromEntries(
    effect.options
      .filter(
        ({ key, value }) =>
          JSON.stringify(value) !== JSON.stringify(values[key])
      )
      .map(({ key }) => [key, values[key]])
  );

/** `{ width: 20, colors: ["#fff"] }`, the way you would type it. */
const literal = (options: Values) =>
  `{ ${Object.entries(options)
    .map(
      ([key, value]) => `${key}: ${JSON.stringify(value).replace(/,/g, ", ")}`
    )
    .join(", ")} }`;

export function Playground({
  effect,
  html,
}: {
  effect: EffectMeta;
  html: string;
}) {
  const [values, setValues] = useState(() => defaults(effect));
  const [ground, setGround] = useState<Ground>(effect.ground);
  const changed = changes(effect, values);
  const custom = Object.keys(changed).length > 0;
  const dark = DARK_GROUNDS.includes(ground);

  const react = `<CursorEffect effect={${effect.fn}}${custom ? ` options={${literal(changed)}}` : ""} />`;
  const customHtml = custom
    ? html.replace(
        new RegExp(`${effect.fn}\\(\\);\\s*</script>`),
        () => `${effect.fn}(${literal(changed)});\n</script>`
      )
    : html;

  return (
    <>
      <RunEffect
        id={effect.id}
        fn={effect.fn}
        ground={ground}
        options={values}
        middle={0.36}
        className={cn(
          "flex touch-pan-y items-end pt-[24rem] lg:h-[44rem] lg:pt-16",
          dark ? "text-white" : "text-black"
        )}
      >
        <div className="shell relative z-10 flex flex-col items-start gap-5 pb-8 md:flex-row md:items-end md:justify-between">
          <div
            className="-ml-4 flex flex-col gap-4 pl-4 pr-6 pt-6 md:-mb-6 md:-ml-6 md:pb-6 md:pl-6"
            style={{ background: GROUNDS[ground] }}
          >
            <h1 className="display text-6xl md:text-8xl">{effect.name}</h1>
            <p className="max-w-md text-lg leading-relaxed">{effect.about}</p>
          </div>
          {effect.covers ? (
            <p
              className="max-w-60 p-4 font-semibold leading-snug"
              style={{ background: GROUNDS[ground] }}
            >
              This one covers what is under it, so give it a section of its own.
            </p>
          ) : (
            <WearButton
              item={{ kind: "effect", id: effect.id, name: effect.name }}
              className={dark ? "btn-paper" : "btn-ink"}
            />
          )}
        </div>
      </RunEffect>

      <section
        aria-label="Settings"
        className="border-b border-border bg-muted/40"
      >
        <div className="shell flex flex-wrap items-end gap-x-10 gap-y-7 py-8">
          {effect.options.map((option) => (
            <Control
              key={option.key}
              option={option}
              value={values[option.key]}
              onChange={(value) =>
                setValues({ ...values, [option.key]: value })
              }
            />
          ))}
          <fieldset>
            <legend className="mb-3 text-sm font-semibold">Ground</legend>
            <div className="flex min-h-11 flex-wrap items-center">
              {(Object.keys(GROUNDS) as Ground[]).map((name) => (
                <button
                  key={name}
                  type="button"
                  aria-label={name}
                  aria-pressed={ground === name}
                  onClick={() => setGround(name)}
                  className={cn(
                    "size-7 pointer-coarse:size-11",
                    ground === name &&
                      "relative z-10 ring-[3px] ring-foreground"
                  )}
                  style={{ background: GROUNDS[name] }}
                />
              ))}
            </div>
          </fieldset>
          {custom && (
            <button
              type="button"
              className="link h-11 text-sm"
              onClick={() => setValues(defaults(effect))}
            >
              Reset
            </button>
          )}
        </div>
      </section>

      <section aria-label="With your settings" className="shell pt-14">
        <div className="flex flex-col bg-[#101010] text-white md:flex-row md:items-center">
          <code
            tabIndex={0}
            className="min-w-0 flex-1 overflow-x-auto whitespace-nowrap px-5 py-4 font-mono text-[13px]"
          >
            {react}
          </code>
          <div className="flex shrink-0 border-t border-white/10 md:border-l md:border-t-0">
            <CopyButton text={react} label="Copy JSX" />
            <CopyButton text={customHtml} label="Copy HTML" />
          </div>
        </div>
      </section>
    </>
  );
}

function Control({
  option,
  value,
  onChange,
}: {
  option: EffectOption;
  value: Value;
  onChange: (value: Value) => void;
}) {
  if (option.type === "range")
    return (
      <label className="flex w-44 flex-col gap-3 text-sm font-semibold">
        <span className="flex justify-between">
          {option.label}
          <span className="font-normal tabular-nums text-muted-foreground">
            {String(value)}
            {option.unit}
          </span>
        </span>
        <input
          type="range"
          min={option.min}
          max={option.max}
          step={option.step}
          value={value as number}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-11 accent-foreground"
        />
      </label>
    );

  if (option.type === "color" || option.type === "colors") {
    const list = ([] as string[]).concat(value as string | string[]);
    const replace = (at: number, color: string) =>
      onChange(
        option.type === "color"
          ? color
          : list.map((old, i) => (i === at ? color : old))
      );
    return (
      <fieldset>
        <legend className="mb-3 text-sm font-semibold">{option.label}</legend>
        <div className="flex gap-2">
          {list.map((color, i) => (
            <input
              key={i}
              type="color"
              aria-label={
                list.length > 1 ? `${option.label} ${i + 1}` : option.label
              }
              value={color}
              onChange={(event) => replace(i, event.target.value)}
              className="swatch"
            />
          ))}
        </div>
      </fieldset>
    );
  }

  if (option.type === "choice")
    return (
      <label className="flex flex-col gap-3 text-sm font-semibold">
        {option.label}
        <select
          value={value as string}
          onChange={(event) => onChange(event.target.value)}
          className="h-11 border-2 border-foreground/25 bg-background px-3 font-normal"
        >
          {option.choices.map((choice) => (
            <option key={choice}>{choice}</option>
          ))}
        </select>
      </label>
    );

  return (
    <label className="flex flex-col gap-3 text-sm font-semibold">
      {option.label}
      <input
        type="text"
        value={value as string}
        onChange={(event) => onChange(event.target.value)}
        className="h-11 w-48 border-2 border-foreground/25 bg-background px-3 font-normal"
      />
    </label>
  );
}
