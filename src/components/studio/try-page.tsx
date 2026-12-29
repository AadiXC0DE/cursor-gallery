"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

/** A small, ordinary web page three times over, with the cursor on for real. */
export function TryPage({ ground }: { ground: string }) {
  const dark =
    [1, 3, 5].reduce(
      (sum, at, i) =>
        sum + parseInt(ground.slice(at, at + 2), 16) * [0.299, 0.587, 0.114][i],
      0
    ) < 120;
  return (
    <section
      aria-labelledby="try"
      className="pt-14"
      style={{ cursor: "var(--made)" }}
    >
      <h2 id="try" className="display pb-6 text-4xl md:text-6xl">
        Take it for a walk
      </h2>
      <div className="grid md:grid-cols-3">
        <Page tone="bg-white text-black" name="a" />
        <Page tone="bg-[#0c0c0c] text-white" name="b" />
        <Page
          tone={dark ? "text-white" : "text-black"}
          name="c"
          background={ground}
        />
      </div>
    </section>
  );
}

function Page({
  tone,
  name,
  background,
}: {
  tone: string;
  name: string;
  background?: string;
}) {
  const [loaves, setLoaves] = useState(1);
  const [ordered, setOrdered] = useState(false);
  const own = { cursor: "var(--made)" };
  return (
    <div
      style={{ background }}
      className={cn(
        "flex flex-col gap-5 border border-border p-6 md:p-8",
        tone
      )}
    >
      <p className="text-2xl font-black tracking-tight">Corner bakery</p>
      <p className="max-w-[34ch] text-sm leading-relaxed">
        Bread at seven, buns at nine, nothing left by noon. Read{" "}
        <button
          type="button"
          style={own}
          className="font-semibold underline decoration-2 underline-offset-4"
          onClick={() => setLoaves(Math.floor(Math.random() * 6) + 1)}
        >
          what the baker suggests
        </button>
        .
      </p>
      <label className="flex flex-col gap-2 text-sm font-semibold">
        Name on the bag
        <input
          name={`bag-${name}`}
          autoComplete="off"
          placeholder="Your name"
          style={own}
          className="h-11 border-2 border-current bg-transparent px-3 font-normal placeholder:text-current placeholder:opacity-60"
        />
      </label>
      <label className="flex flex-col gap-2 text-sm font-semibold">
        {loaves === 1 ? "One loaf" : `${loaves} loaves`}
        <input
          type="range"
          min={1}
          max={6}
          value={loaves}
          style={{ ...own, accentColor: "currentColor" }}
          onChange={(event) => setLoaves(Number(event.target.value))}
          className="h-6"
        />
      </label>
      <button
        type="button"
        style={own}
        onClick={() => setOrdered(!ordered)}
        className="h-12 self-start border-2 border-current px-6 text-sm font-bold"
      >
        {ordered ? "Ordered. Changed your mind?" : "Put it aside for me"}
      </button>
    </div>
  );
}
