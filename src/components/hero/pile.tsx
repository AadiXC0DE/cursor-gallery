"use client";

import dynamic from "next/dynamic";
import { useRef } from "react";
import { useSettled } from "@/lib/use-settled";
import { HeroCopy } from "./copy";

const Heap = dynamic(() => import("./heap"), { ssr: false });

/**
 * The whole gallery tipped out on the floor. Shove it, grab it, throw it. The
 * words come first: nothing is fetched or dropped until the page is up.
 */
export function Pile({
  things,
  ...facts
}: {
  things: string[];
  cursors: number;
  packs: number;
  effects: number;
}) {
  const root = useRef<HTMLElement>(null);
  const settled = useSettled();

  return (
    <section
      ref={root}
      className="relative flex min-h-[max(100svh,44rem)] items-start justify-center overflow-hidden px-4 pb-56 pt-24 md:pt-28"
    >
      {settled && <Heap root={root} things={things} />}
      <HeroCopy {...facts} className="md:gap-7" />
    </section>
  );
}
