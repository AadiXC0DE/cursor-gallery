"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { CopyButton } from "@/components/code/copy-button";
import { fileType, fixCursor, parseCursor, TYPES } from "@/lib/convert/check";
import { cn } from "@/lib/utils";

const EXAMPLES = [
  ["No fallback", 'cursor: url("/tools/css/examples/sword.svg") 2 2;'],
  ["Units", 'cursor: url("/tools/css/examples/penguin.svg") 4px 4px, pointer;'],
  ["Too big", 'cursor: url("/icon-192.png") 4 4, auto;'],
  ["Off the edge", 'cursor: url("/tools/css/examples/wand.svg") 80 10, auto;'],
  ["Wrong word", "cursor: hand;"],
  ["All good", 'cursor: url("/tools/css/examples/sword.svg") 2 2, crosshair;'],
] as const;

type Size = { width: number; height: number };
type Loaded = Record<string, Size | "failed">;
type Level = "good" | "care" | "bad";

const TONES: Record<Level, [ground: string, word: string]> = {
  bad: ["bg-[#ff5436]", "Broken"],
  care: ["bg-[#ffb81f]", "Careful"],
  good: ["bg-[#8be3b4]", "Fine"],
};

const measure = (url: string) =>
  new Promise<Size | "failed">((done) => {
    const image = new Image();
    image.onload = () =>
      done({ width: image.naturalWidth, height: image.naturalHeight });
    image.onerror = () => done("failed");
    image.src = url;
  });

/** `image-set(url(a) 2x)` shows a picture at half its size. */
const density = (source: string) =>
  /image-set/i.test(source)
    ? Number(source.match(/\s(\d*\.?\d+)(?:x|dppx)\b/)?.[1] ?? 1) || 1
    : 1;

export function CssChecker() {
  const [text, setText] = useState<string>(EXAMPLES[0][1]);
  const [loaded, setLoaded] = useState<Loaded>({});
  /** A local file standing in for an address this site can't reach. */
  const [stand, setStand] = useState<{ for: string; url: string }>();
  const parsed = useMemo(() => parseCursor(text), [text]);
  const standUrl = stand?.url;
  useEffect(() => {
    if (standUrl) return () => URL.revokeObjectURL(standUrl);
  }, [standUrl]);

  const wanted = parsed.images.map(({ url }) => url).join("\n");
  useEffect(() => {
    let live = true;
    const timer = setTimeout(() => {
      for (const url of new Set(wanted.split("\n").filter(Boolean)))
        measure(stand?.for === url ? stand.url : url).then(
          (size) => live && setLoaded((all) => ({ ...all, [url]: size }))
        );
    }, 250);
    return () => {
      live = false;
      clearTimeout(timer);
    };
  }, [wanted, stand]);

  const sizes = parsed.images.map(({ url, source }) => {
    const size = loaded[url];
    if (!size || size === "failed") return undefined;
    const by = density(source);
    return { width: size.width / by, height: size.height / by };
  });

  const results: [Level, string][] = parsed.problems.map((problem) => [
    "bad",
    problem,
  ]);
  if (!parsed.problems.length)
    results.push([
      "good",
      parsed.images.length
        ? `The syntax is right, and it falls back to ${parsed.keyword}.`
        : `“${parsed.keyword}” is a real keyword. It needs nothing else.`,
    ]);
  parsed.images.forEach(({ url, x, y }, i) => {
    const which = parsed.images.length > 1 ? `Image ${i + 1}: ` : "";
    const say = (level: Level, words: string) =>
      results.push([level, which + words]);
    const type = TYPES[fileType(url)];
    if (type) say(type.ok ? "good" : "bad", type.note);
    else if (url)
      say("care", "The address doesn’t say what kind of file it is.");
    if (loaded[url] === "failed")
      say(
        type?.ok === false ? "bad" : "care",
        /^(https?:|data:)/i.test(url)
          ? "The picture doesn’t load. Check the address."
          : "We can’t see this file from here, because the address is relative to your site. Open the file below to check its size."
      );
    const size = sizes[i];
    if (!size) return;
    const { width, height } = size;
    const big = Math.max(width, height);
    if (big > 128)
      say(
        "bad",
        `It is ${width} by ${height}. Anything over 128 is refused, so you get the fallback instead.`
      );
    else if (big > 32)
      say(
        "care",
        `It is ${width} by ${height}. Chrome swaps cursors over 32 for the normal one where they would overlap the browser’s own interface.`
      );
    else say("good", `${width} by ${height} is a safe size everywhere.`);
    if (x === undefined || y === undefined) {
      if (fileType(url) !== "cur")
        say(
          "care",
          "No hotspot is set, so the top left corner is what clicks."
        );
    } else if (x < 0 || y < 0 || x >= width || y >= height)
      say(
        "bad",
        `The hotspot ${x}, ${y} is outside the picture. The furthest it can go is ${Math.ceil(width) - 1}, ${Math.ceil(height) - 1}.`
      );
    else say("good", `The hotspot ${x}, ${y} is inside the picture.`);
  });

  const fixed = fixCursor(parsed, sizes);
  const order: Level[] = ["bad", "care", "good"];
  const sorted = results.toSorted(
    ([a], [b]) => order.indexOf(a) - order.indexOf(b)
  );
  const worst = sorted[0][0];
  const tooBig = sizes.some(
    (size) => size && Math.max(size.width, size.height) > 128
  );
  let live = fixed.slice(8, -1);
  if (stand && parsed.images.some(({ url }) => url === stand.for))
    live = live.replace(stand.for, stand.url);
  const missing = parsed.images.find(({ url }) => loaded[url] === "failed");
  const picture = parsed.images.find(
    ({ url }) => loaded[url] && loaded[url] !== "failed"
  );

  return (
    <div className="grid lg:grid-cols-2">
      <div className="flex min-w-0 flex-col bg-[#18181b] text-white">
        <label
          htmlFor="css"
          className="px-6 pb-4 pt-6 text-lg font-bold md:px-10 md:pt-10"
        >
          Paste a cursor line, a rule or just an address
        </label>
        <textarea
          id="css"
          value={text}
          spellCheck={false}
          autoCapitalize="off"
          onChange={(event) => setText(event.target.value)}
          className="min-h-52 w-full flex-1 resize-y bg-transparent px-6 pb-6 font-mono text-xl leading-relaxed text-[#f6e45a] outline-none focus-visible:bg-white/5 md:px-10 md:text-3xl"
        />
        <div className="flex flex-wrap items-center gap-x-6 border-t-2 border-white/15 px-6 py-3 text-sm md:px-10">
          <span className="text-white/60">Common mistakes</span>
          {EXAMPLES.map(([name, code]) => (
            <button
              key={name}
              type="button"
              onClick={() => setText(code)}
              className="h-11 font-bold underline decoration-white/30 decoration-2 underline-offset-4 hover:decoration-white"
            >
              {name}
            </button>
          ))}
        </div>
      </div>

      <div
        className={cn(
          "flex min-w-0 flex-col justify-between gap-8 p-6 text-black transition-colors md:p-10",
          TONES[worst][0]
        )}
      >
        <h2 className="display text-6xl md:text-8xl" aria-live="polite">
          {worst === "bad"
            ? "That won’t work"
            : worst === "care"
              ? "It works, but"
              : "Ship it"}
        </h2>
        <ul className="flex flex-col font-semibold leading-relaxed">
          {sorted.map(([level, words], i) => (
            <li
              key={i}
              className="grid grid-cols-[5.5rem_1fr] gap-4 border-t-2 border-black py-3"
            >
              <span className="font-black">{TONES[level][1]}</span>
              <span className="min-w-0 break-words">{words}</span>
            </li>
          ))}
        </ul>
      </div>

      <div
        style={{ cursor: live }}
        className="relative flex min-h-80 flex-col justify-between gap-6 overflow-hidden bg-[#9bd6ff] p-6 text-black md:p-10"
      >
        <h2 className="display relative z-10 text-5xl md:text-7xl">
          Move in here
        </h2>
        {picture && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={stand?.for === picture.url ? stand.url : picture.url}
            alt=""
            draggable={false}
            className="pointer-events-none absolute -bottom-6 right-0 h-4/5 max-w-[60%] object-contain"
          />
        )}
        <p className="relative z-10 max-w-[16rem] font-semibold leading-relaxed">
          This is the fixed version, live in your own browser.
        </p>
      </div>

      <div className="flex min-w-0 flex-col justify-between gap-6 bg-[#cbb8ff] p-6 text-black md:p-10">
        <h2 className="display text-5xl md:text-7xl">The fixed line</h2>
        <div className="flex flex-col gap-4">
          <div className="flex items-start justify-between bg-[#101010] pl-5 text-white">
            <code className="max-h-40 min-w-0 overflow-auto break-all py-3.5 font-mono text-[13px]">
              {fixed}
            </code>
            <CopyButton text={fixed} className="shrink-0" />
          </div>
          {tooBig && (
            <p className="font-semibold">
              No CSS can fix the size.{" "}
              <Link
                href="/tools/convert"
                className="underline decoration-2 underline-offset-4"
              >
                Make a smaller copy in the converter
              </Link>
              .
            </p>
          )}
          {missing && (
            <label className="btn-ink relative w-full focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-black sm:w-fit">
              Open the file instead
              <input
                type="file"
                accept="image/*,.cur"
                className="absolute inset-0 cursor-pointer opacity-0"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file)
                    setStand({
                      for: missing.url,
                      url: URL.createObjectURL(file),
                    });
                  event.target.value = "";
                }}
              />
            </label>
          )}
          <p className="text-sm font-semibold">
            Your CSS stays in this tab. A picture with a full address is loaded
            from wherever that address points.
          </p>
        </div>
      </div>
    </div>
  );
}
