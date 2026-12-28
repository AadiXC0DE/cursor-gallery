"use client";

import { DARK_GROUNDS, GROUNDS, type Ground } from "@/lib/art/grounds";
import { ROLES, type Role } from "@/lib/art/roles";
import { cn } from "@/lib/utils";
import { useState } from "react";

export interface PackSummary {
  id: string;
  name: string;
  about: string;
  ground: Ground;
  roles: Role[];
  colors: Record<string, string>;
}

/** What the download button needs to know about a pack. */
export const packDownload = ({ id, name, roles }: PackSummary) => ({
  file: `${id}-cursors`,
  name,
  art: Object.fromEntries(
    roles.map((role) => [role, `${id}~${role}`])
  ) as Partial<Record<Role, string>>,
});

/**
 * Every pointer in a pack on its ground. Each cell sets the real CSS cursor,
 * so what you feel here is exactly what a site using the pack feels like.
 */
export function Specimen({
  pack,
  sources,
  className,
}: {
  pack: PackSummary;
  /** Recoloured drawings and cursors, when someone has changed the colours. */
  sources?: Partial<Record<Role, { image: string; cursor: string }>>;
  className?: string;
}) {
  // The cursors themselves are 45 KB, so wait until a mouse turns up.
  const [near, setNear] = useState(false);
  return (
    <div
      onPointerEnter={() => setNear(true)}
      className={cn(
        "grid grid-cols-4 sm:grid-cols-5",
        DARK_GROUNDS.includes(pack.ground) ? "text-white" : "text-black",
        className
      )}
      style={{
        background: GROUNDS[pack.ground],
        cursor: `var(--${pack.id}-arrow)`,
      }}
    >
      {near && <link rel="stylesheet" href={`/packs/${pack.id}/vars.css`} />}
      {pack.roles.map((role) => (
        <div
          key={role}
          className={cn(
            "group flex aspect-square flex-col items-center justify-center gap-3 p-2 transition-colors hover:bg-black/10",
            role === "arrow" && "col-span-2 row-span-2"
          )}
          style={{
            cursor: sources?.[role]?.cursor ?? `var(--${pack.id}-${role})`,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={
              sources?.[role]?.image ??
              `/art/${pack.id}~${role}.${role === "wait" || role === "progress" ? "live." : ""}svg`
            }
            alt=""
            draggable={false}
            className={role === "arrow" ? "w-3/5" : "w-1/2"}
          />
          <span className="text-center text-xs leading-tight opacity-75">
            {ROLES[role].label}
          </span>
        </div>
      ))}
    </div>
  );
}
