"use client";

import Link from "next/link";
import { useState } from "react";
import { WearButton } from "@/components/hand/wear-button";
import { DownloadPack } from "@/components/packs/download";
import {
  packDownload,
  Specimen,
  type PackSummary,
} from "@/components/packs/specimen";
import { cn } from "@/lib/utils";

/** Pick a pack by name and feel all of it. */
export function PackShowcase({ packs }: { packs: PackSummary[] }) {
  const [id, setId] = useState(packs[0].id);
  const pack = packs.find((item) => item.id === id)!;
  return (
    <div className="grid gap-8 lg:grid-cols-[17rem_1fr] lg:gap-12">
      <div className="flex min-w-0 flex-col gap-8">
        <ul className="-mx-4 no-scrollbar flex gap-5 overflow-x-auto px-4 pb-2 lg:mx-0 lg:flex-col lg:gap-0 lg:overflow-visible lg:px-0">
          {packs.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                aria-pressed={item.id === id}
                onClick={() => setId(item.id)}
                onPointerEnter={(event) =>
                  event.pointerType === "mouse" && setId(item.id)
                }
                className={cn(
                  "display block w-full py-1.5 text-left text-2xl whitespace-nowrap transition-colors lg:text-[2rem]",
                  item.id === id ? "text-foreground" : "text-foreground/60"
                )}
              >
                {item.name}
              </button>
            </li>
          ))}
        </ul>
      </div>
      <div className="flex min-w-0 flex-col gap-5">
        <Specimen pack={pack} />
        <div className="flex flex-col justify-between gap-5 md:flex-row md:items-start">
          <p className="max-w-sm leading-relaxed text-muted-foreground">
            {pack.about}
          </p>
          <div className="flex flex-wrap items-start gap-2 max-sm:[&>:nth-child(2)]:order-first md:shrink-0 [&>a]:px-5 [&>button]:px-5">
            <WearButton
              item={{ kind: "pack", id: pack.id, name: pack.name }}
              className="btn-line bg-transparent text-foreground hover:bg-transparent"
            />
            <DownloadPack {...packDownload(pack)} />
            <Link href={`/packs/${pack.id}`} className="btn-line">
              Open
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
