"use client";

import { useEffect, useState } from "react";
import { DownloadPack } from "@/components/packs/download";
import {
  packDownload,
  Specimen,
  type PackSummary,
} from "@/components/packs/specimen";
import type { Role } from "@/lib/art/roles";
import { cn } from "@/lib/utils";

const SHORTLIST: Role[] = ["arrow", "hand", "wait", "grab", "not-allowed"];

type Sources = Partial<Record<Role, { image: string; cursor: string }>>;

/** Change a pack's colours and use the result, here or in a download. */
export function Recolor({
  pack,
  compact = false,
}: {
  pack: PackSummary;
  compact?: boolean;
}) {
  const [colors, setColors] = useState(pack.colors);
  const [sources, setSources] = useState<Sources>();
  const changed = Object.keys(colors).some(
    (name) => colors[name] !== pack.colors[name]
  );
  const swaps = Object.keys(colors).map(
    (name) => [pack.colors[name], colors[name]] as [string, string]
  );
  const key = JSON.stringify(swaps);

  useEffect(() => {
    if (!changed) return;
    let current = true;
    const timer = setTimeout(async () => {
      const { recolorRoles } = await import("@/lib/recolor");
      const next = await recolorRoles(pack, JSON.parse(key));
      if (current) setSources(next);
    }, 60);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [changed, key, pack]);

  const shown = compact
    ? { ...pack, roles: pack.roles.filter((role) => SHORTLIST.includes(role)) }
    : pack;

  return (
    <div
      className={cn(
        "flex min-w-0 gap-5",
        // On a pack's own page the controls come first, where they can be seen
        // along with what they change.
        compact ? "flex-col" : "flex-col-reverse"
      )}
    >
      <Specimen
        pack={shown}
        sources={changed ? sources : undefined}
        className={compact ? "sm:grid-cols-4" : undefined}
      />
      <div className="flex flex-wrap items-start gap-x-6 gap-y-4">
        {Object.entries(colors).map(([name, value]) => (
          <label
            key={name}
            className="flex items-center gap-3 text-sm font-semibold"
          >
            <input
              type="color"
              value={value}
              onChange={(event) =>
                setColors({ ...colors, [name]: event.target.value })
              }
              className="swatch"
            />
            {name}
          </label>
        ))}
        {changed && (
          <button
            type="button"
            className="link flex h-11 items-center text-sm"
            onClick={() => setColors(pack.colors)}
          >
            Reset
          </button>
        )}
        <DownloadPack
          {...packDownload(pack)}
          colors={changed ? swaps : []}
          className="sm:ml-auto"
        />
      </div>
    </div>
  );
}
