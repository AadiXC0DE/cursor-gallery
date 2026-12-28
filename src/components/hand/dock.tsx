"use client";

import { Shuffle, X } from "lucide-react";
import { surprise, useHand, wear } from "@/lib/hand";
import { decodeMix } from "@/lib/mix";

/** Says what the visitor is wearing, and is always one click from normal. */
export function Dock() {
  const { worn } = useHand();
  if (!worn) return null;
  return (
    <div className="dock fixed bottom-4 left-4 z-50 flex items-stretch bg-foreground text-background shadow-2xl">
      <span className="flex items-center gap-3 px-4 py-2.5 text-sm">
        {worn.kind !== "effect" && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/art/${
              worn.kind === "mix"
                ? `${decodeMix(worn.id).arrow}~arrow`
                : worn.id + (worn.kind === "pack" ? "~arrow" : "")
            }.svg`}
            alt=""
            className="size-6"
          />
        )}
        <span>
          Wearing <strong className="font-bold">{worn.name}</strong>
        </span>
      </span>
      {worn.kind === "cursor" && (
        <button
          type="button"
          onClick={() => void surprise()}
          className="flex items-center gap-2 border-l border-background/20 px-4 text-sm hover:bg-background/10"
        >
          <Shuffle className="size-4" aria-hidden="true" />
          Another
        </button>
      )}
      <button
        type="button"
        onClick={() => wear(null)}
        className="flex items-center gap-2 border-l border-background/20 px-4 text-sm hover:bg-background/10"
      >
        <X className="size-4" aria-hidden="true" />
        Take off
      </button>
    </div>
  );
}
