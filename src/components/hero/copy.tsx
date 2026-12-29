import { ArrowRight } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";
import { GitHubMark } from "@/components/brand-marks";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

const TITLE =
  "display text-[clamp(2.6rem,min(11.2vw,16.5svh),12rem)] !leading-[0.84] select-none";

export const HEADLINE = ["Cursors that", "Command", "Attention"];

/** What the hero says. Each hero decides what happens around it. */
export function HeroCopy({
  cursors,
  packs,
  effects,
  headline,
  className,
}: {
  cursors: number;
  packs: number;
  effects: number;
  headline?: ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "pointer-events-none relative z-10 flex flex-col items-center gap-8 text-center md:gap-10",
        className
      )}
    >
      <h1 data-clear className={cn("hero-slide", TITLE)}>
        {headline ??
          HEADLINE.map((line) => (
            <span key={line} className="block whitespace-nowrap">
              {line}
            </span>
          ))}
      </h1>
      <p
        data-clear
        className="hero-rise max-w-xl text-base font-medium leading-relaxed text-muted-foreground md:text-lg"
      >
        {cursors} animated cursors, {packs} full pointer packs and {effects}{" "}
        effects for React, plain HTML and{" "}
        <Link
          href="/packs"
          className="link pointer-events-auto text-foreground"
        >
          your actual desktop
        </Link>
        . Your pointer is on screen all day, so give it something to do.{" "}
        <span className="text-foreground">Copy, paste, and ship.</span>
      </p>
      <div
        data-clear
        className="hero-rise pointer-events-auto flex flex-wrap justify-center gap-3"
        style={{ animationDelay: "0.1s" }}
      >
        <Link href="/cursors" className="btn !h-14 !px-9">
          Explore collection
          <ArrowRight className="size-4" aria-hidden="true" />
        </Link>
        <Link
          href={SITE.repo}
          target="_blank"
          className="btn-line !h-14 bg-background !px-9"
        >
          <GitHubMark className="size-4" />
          Star on GitHub
        </Link>
      </div>
    </div>
  );
}
