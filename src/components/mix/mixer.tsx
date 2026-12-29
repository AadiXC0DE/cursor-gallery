"use client";

import { Shuffle } from "lucide-react";
import { Fragment, useEffect, useMemo, useState } from "react";
import { CopyButton } from "@/components/code/copy-button";
import { WearButton } from "@/components/hand/wear-button";
import { DownloadPack } from "@/components/packs/download";
import type { PackSummary } from "@/components/packs/specimen";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { packRules } from "@/lib/art/pack-rules";
import { ROLES, ROLE_IDS, type Role } from "@/lib/art/roles";
import { decodeMix, encodeMix, type Mix } from "@/lib/mix";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

/** A set worth starting from, so nobody meets seventeen empty choices. */
const START: Partial<Mix> = {
  arrow: "arcade",
  hand: "whiskers",
  text: "blocks",
  wait: "onebit",
  progress: "crayon",
  help: "bubblegum",
  crosshair: "tube",
  "not-allowed": "whiskers",
  move: "chrome",
  "ns-resize": "papercut",
  "ew-resize": "papercut",
  "nwse-resize": "papercut",
  "nesw-resize": "papercut",
  grab: "garden",
  grabbing: "garden",
  pen: "crayon",
  up: "blueprint",
};

/** The four resizes only make sense together. */
const TOGETHER: Role[] = [
  "ns-resize",
  "ew-resize",
  "nwse-resize",
  "nesw-resize",
];
const PAIR: Role[] = ["grab", "grabbing"];

export function Mixer({ packs }: { packs: PackSummary[] }) {
  const ids = useMemo(() => packs.map(({ id }) => id), [packs]);
  const [mix, setMix] = useState<Mix>(() =>
    decodeMix(ROLE_IDS.map((role) => START[role]).join("."), ids)
  );
  // Each pack's real cursors are a separate file, fetched when first needed.
  const [ready, setReady] = useState<string[]>([]);
  const need = (id: string) =>
    setReady((list) => (list.includes(id) ? list : [...list, id]));

  useEffect(() => {
    const saved = new URLSearchParams(window.location.search).get("set");
    if (!saved) return;
    const timer = setTimeout(() => setMix(decodeMix(saved, ids)));
    return () => clearTimeout(timer);
  }, [ids]);

  const change = (next: Mix) => {
    setMix(next);
    window.history.replaceState(null, "", `?set=${encodeMix(next)}`);
  };
  const pick = (role: Role, id: string) => {
    const group = [TOGETHER, PAIR].find((roles) => roles.includes(role)) ?? [
      role,
    ];
    change({
      ...mix,
      ...Object.fromEntries(group.map((name) => [name, id])),
    });
  };
  const shuffle = () => {
    const any = () => ids[Math.floor(Math.random() * ids.length)];
    const next = Object.fromEntries(ROLE_IDS.map((role) => [role, any()]));
    for (const group of [TOGETHER, PAIR]) {
      const id = any();
      for (const role of group) next[role] = id;
    }
    change(next as Mix);
  };

  const used = [...new Set(Object.values(mix))];
  const css = [
    ...used.map((id) => `@import url("${SITE.url}/packs/${id}/vars.css");`),
    "",
    packRules((role) => `var(--${mix[role]}-${role})`),
  ].join("\n");

  return (
    <>
      {ready.map((id) => (
        <link key={id} rel="stylesheet" href={`/packs/${id}/vars.css`} />
      ))}

      <div
        className="overflow-x-auto"
        tabIndex={0}
        role="group"
        aria-label="Every pointer in every pack"
      >
        <div
          className="grid min-w-[62rem] [--labels:6rem] sm:[--labels:9rem]"
          style={{
            gridTemplateColumns: `var(--labels) repeat(${packs.length}, minmax(4.4rem, 1fr))`,
          }}
        >
          <span className="sticky left-0 z-10 bg-background" />
          {packs.map((pack) => (
            <button
              key={pack.id}
              type="button"
              title={`Use all of ${pack.name}`}
              onClick={() =>
                change(
                  Object.fromEntries(
                    ROLE_IDS.map((role) => [role, pack.id])
                  ) as Mix
                )
              }
              className={cn(
                "min-h-11 px-1 pb-2 pt-4 text-center text-xs font-bold leading-tight hover:underline",
                DARK_GROUNDS.includes(pack.ground) ? "text-white" : "text-black"
              )}
              style={{ background: GROUNDS[pack.ground] }}
            >
              {pack.name}
            </button>
          ))}

          {ROLE_IDS.map((role) => (
            <Fragment key={role}>
              <span className="sticky left-0 z-10 flex items-center bg-background pl-4 pr-2 text-sm sm:pr-3 font-semibold leading-tight">
                {ROLES[role].label}
              </span>
              {packs.map((pack) => {
                const on = mix[role] === pack.id;
                return (
                  <button
                    key={pack.id}
                    type="button"
                    aria-pressed={on}
                    aria-label={`${ROLES[role].label} from ${pack.name}`}
                    onPointerEnter={() => need(pack.id)}
                    onClick={() => pick(role, pack.id)}
                    className="group/cell relative flex aspect-square items-center justify-center"
                    style={{
                      background: GROUNDS[pack.ground],
                      cursor: `var(--${pack.id}-${role}, pointer)`,
                    }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={`/art/${pack.id}~${role}.svg`}
                      alt=""
                      loading="lazy"
                      draggable={false}
                      className={cn(
                        "transition-[width,opacity] duration-200",
                        on
                          ? "w-[78%]"
                          : "w-[42%] opacity-45 group-hover/cell:w-[56%] group-hover/cell:opacity-100"
                      )}
                    />
                    {on && (
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 border-[3px] border-black shadow-[inset_0_0_0_2px_#fff]"
                      />
                    )}
                  </button>
                );
              })}
            </Fragment>
          ))}
        </div>
      </div>

      <div
        data-bottom-bar
        className="bottom-0 z-30 border-t sm:sticky border-border bg-background"
      >
        <div className="shell flex flex-wrap items-center gap-x-6 gap-y-3 py-3">
          <div className="hidden items-center gap-1 xl:flex" aria-hidden="true">
            {ROLE_IDS.map((role) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={role}
                src={`/art/${mix[role]}~${role}.svg`}
                alt=""
                className="size-8"
              />
            ))}
          </div>
          <div className="flex flex-wrap items-start gap-2 sm:ml-auto">
            <button type="button" className="btn-line px-4" onClick={shuffle}>
              <Shuffle className="size-4" aria-hidden="true" />
              Shuffle
            </button>
            <CopyButton
              text={css}
              label="CSS"
              className="h-12 border-2 border-foreground/25 text-xs font-black uppercase tracking-[0.14em] text-foreground hover:border-foreground hover:text-foreground"
            />
            <WearButton
              item={{ kind: "mix", id: encodeMix(mix), name: "your mix" }}
              className="btn-line bg-transparent px-4 sm:px-7 text-foreground hover:bg-transparent"
            />
            <DownloadPack
              file="my-mix-cursors"
              name="My Mix"
              art={Object.fromEntries(
                ROLE_IDS.map((role) => [role, `${mix[role]}~${role}`])
              )}
            />
          </div>
        </div>
      </div>
    </>
  );
}
