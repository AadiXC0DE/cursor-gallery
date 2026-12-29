import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { Faq } from "@/components/seo/faq";
import { PageTitle } from "@/components/site/page-title";
import { MiniFrames, MiniMouse, MiniPixels } from "@/components/tools/minis";
import { SHAPES } from "@/components/studio/shapes";
import { KEYWORDS } from "@/lib/css-keywords";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Cursor tools: converter, mouse test, CSS checker, maker",
  description:
    "Free cursor tools that run in your browser. Convert PNG and GIF to .cur and .ani, test your mouse, check cursor CSS, and draw or mix your own pointers. No uploads.",
  alternates: { canonical: "/tools" },
};

const MIX = [
  "arcade~arrow",
  "whiskers~hand",
  "bones~wait",
  "deli~arrow",
  "statue~hand",
  "orbit~wait",
  "bubblegum~arrow",
  "crayon~hand",
  "garden~wait",
];

export default function ToolsPage() {
  return (
    <>
      <PageTitle title="Tools">
        Everything you might want to do to a cursor. They run in this tab, ask
        for no account and upload nothing.
      </PageTitle>
      <div className="grid lg:grid-cols-12">
        <Tool
          href="/tools/convert"
          title="Convert"
          about="PNG, SVG, GIF, .cur and .ani, in any direction. Every size, every frame, and the pixel that clicks."
          className="bg-[#ff5436] lg:col-span-7"
        >
          <MiniFrames className="flex items-end gap-2 md:gap-4" />
        </Tool>
        <Tool
          href="/tools/mouse-test"
          title="Mouse test"
          about="All five buttons, sneaky double clicks, the wheel and the polling rate."
          className="bg-[#9bd6ff] lg:col-span-5"
        >
          <MiniMouse className="mx-auto h-80 w-full md:h-[27rem]" />
        </Tool>

        <Tool
          href="/tools/css"
          title="CSS checker"
          about="Why your custom cursor doesn’t show, in plain words, with a line that does."
          className="bg-[#18181b] text-white lg:col-span-5"
        >
          <span
            aria-hidden="true"
            className="block font-mono text-2xl font-bold leading-[1.7] sm:text-3xl xl:text-4xl"
          >
            <span className="block text-white/60">.fancy {"{"}</span>
            <span className="block pl-[2ch]">cursor:</span>
            <span className="block pl-[4ch] text-[#8be3b4]">
              url(sword.png)
            </span>
            <span className="block pl-[4ch]">
              <span className="text-[#ffb81f] underline decoration-[#ff5436] decoration-wavy decoration-4 underline-offset-8">
                4px 28px
              </span>
              <span className="bg-[#ff5436] px-[0.5ch] text-black">;</span>
            </span>
            <span className="block text-white/60">{"}"}</span>
          </span>
        </Tool>
        <Tool
          href="/studio"
          title="Studio"
          about="Start from a shape or your own picture, then turn it, colour it and aim it."
          className="bg-[#ffb81f] lg:col-span-7"
        >
          <span aria-hidden="true" className="grid grid-cols-5 gap-x-4 gap-y-6">
            {SHAPES.map((item, i) => (
              <svg
                key={item.id}
                viewBox="0 0 32 32"
                stroke="#111"
                strokeWidth="1.6"
                strokeLinejoin="round"
                strokeLinecap="round"
                className="w-full overflow-visible transition-transform duration-300 group-hover:-rotate-12 motion-reduce:transition-none"
                style={{ transitionDelay: `${i * 25}ms` }}
                dangerouslySetInnerHTML={{
                  __html: item.body.replaceAll(
                    "{fill}",
                    ["#fff", "#ff5436", "#2a4bff", "#8be3b4"][
                      (i + Math.floor(i / 4)) % 4
                    ]
                  ),
                }}
              />
            ))}
          </span>
        </Tool>

        <Tool
          href="/studio/pixels"
          title="Pixel editor"
          about="Sixteen by sixteen, with frames. This one paints back."
          className="bg-[#8be3b4] lg:col-span-4"
        >
          <MiniPixels className="w-full" />
        </Tool>
        <Tool
          href="/mix"
          title="Mix"
          about="The arrow from one pack, the hand from another, installed as one."
          className="bg-[#cbb8ff] lg:col-span-4"
        >
          <span aria-hidden="true" className="grid grid-cols-3 gap-4">
            {MIX.map((id) => (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                key={id}
                src={`/art/${id}.svg`}
                alt=""
                loading="lazy"
                className="aspect-square w-full object-contain transition-transform duration-200 hover:scale-125 motion-reduce:transition-none"
              />
            ))}
          </span>
        </Tool>
        <Tool
          href="/css-cursors"
          title="CSS cursors"
          about="Every word the browser already knows. Pass over one to put it on."
          className="bg-[#ffc4d1] lg:col-span-4"
        >
          <span
            aria-hidden="true"
            className="flex flex-wrap content-start gap-1.5 text-base font-black md:text-lg"
          >
            {KEYWORDS.flatMap(({ items }) => items).map(({ name }) => (
              <span
                key={name}
                style={{ cursor: name }}
                className="grow bg-black px-2.5 py-1.5 text-center text-white hover:bg-[#2a4bff]"
              >
                {name}
              </span>
            ))}
          </span>
        </Tool>
      </div>
      <Faq page="tools" />
    </>
  );
}

function Tool({
  href,
  title,
  about,
  className,
  children,
}: {
  href: string;
  title: string;
  about: string;
  className: string;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={cn(
        "group flex min-w-0 flex-col gap-8 overflow-hidden p-6 text-black focus-visible:outline-4 focus-visible:-outline-offset-8 focus-visible:outline-current md:p-10",
        className
      )}
    >
      <h2 className="display text-5xl decoration-[6px] underline-offset-8 group-hover:underline md:text-7xl">
        {title}
      </h2>
      <span className="flex flex-1 flex-col justify-center">{children}</span>
      <span className="max-w-md font-semibold leading-relaxed">{about}</span>
    </Link>
  );
}
