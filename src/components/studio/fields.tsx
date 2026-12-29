import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Section({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-4 border-b border-border p-4">
      <legend className="sr-only">{title}</legend>
      <p aria-hidden="true" className="text-sm font-bold">
        {title}
      </p>
      {children}
    </fieldset>
  );
}

export function Range({
  label,
  unit = "",
  value,
  onChange,
  step = 1,
  ...limits
}: {
  label: string;
  unit?: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
}) {
  return (
    <label className="grid grid-cols-[4.5rem_1fr_3rem] items-center gap-2 text-sm">
      {label}
      <input
        type="range"
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="h-6 w-full min-w-0 accent-foreground max-lg:h-11"
        {...limits}
      />
      <span className="text-right tabular-nums text-muted-foreground">
        {Math.round(value * 100) / 100}
        {unit}
      </span>
    </label>
  );
}

export function Color({
  label,
  value,
  onChange,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
}) {
  return (
    <label className="flex items-center gap-2.5 text-sm">
      <input
        type="color"
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="swatch shrink-0"
      />
      {label}
    </label>
  );
}

/** One of a few. Square, joined up, and plain about which is on. */
export function Choice<T extends string>({
  label,
  options,
  value,
  onChange,
  columns = "grid-cols-4",
}: {
  label: string;
  options: readonly { id: T; name: string }[];
  value: T | null;
  onChange: (value: T) => void;
  columns?: string;
}) {
  return (
    <div role="group" aria-label={label} className={cn("grid", columns)}>
      {options.map(({ id, name }) => (
        <button
          key={id}
          type="button"
          aria-pressed={id === value}
          onClick={() => onChange(id)}
          className={cn(
            "h-11 px-1 text-sm font-semibold transition-colors",
            id === value
              ? "bg-foreground text-background"
              : "bg-muted hover:bg-foreground/20"
          )}
        >
          {name}
        </button>
      ))}
    </div>
  );
}

export function Toggle({
  label,
  checked,
  onChange,
}: {
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <label className="flex h-8 items-center gap-3 text-sm max-lg:h-11">
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-5 accent-foreground"
      />
      {label}
    </label>
  );
}
