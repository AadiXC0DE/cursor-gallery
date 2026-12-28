"use client";

import { useHand, wear, type Worn } from "@/lib/hand";
import { cn } from "@/lib/utils";

export function WearButton({
  item,
  className,
}: {
  item: Worn;
  className?: string;
}) {
  const { worn } = useHand();
  const on = worn?.kind === item.kind && worn.id === item.id;
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={() => wear(on ? null : item)}
      className={cn("btn pointer-coarse:hidden", className)}
    >
      {on ? "Take it off" : "Wear it"}
    </button>
  );
}
