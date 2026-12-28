import { Button } from "@/components/ui/button";
import { ArrowRight } from "lucide-react";
import Link from "next/link";
import { GitHubMark } from "@/components/brand-marks";

export function Hero({ cursors, packs }: { cursors: number; packs: number }) {
  return (
    <section className="relative pt-32 pb-20 md:pt-40 md:pb-40 overflow-hidden bg-background">
      {/* Background elements */}
      <div className="absolute inset-0 -z-10 bg-[radial-gradient(circle_at_50%_0%,rgba(0,0,0,0.03)_0%,transparent_50%)] dark:bg-[radial-gradient(circle_at_50%_0%,rgba(255,255,255,0.05)_0%,transparent_50%)]" />

      <div className="container mx-auto px-4 relative z-10">
        <div className="max-w-5xl mx-auto text-center">
          {/* Badge */}
          <div className="hero-rise-small flex flex-col items-center gap-4 mb-8">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 border border-primary/20">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-primary">
                Fully Compatible with Shadcn CLI
              </span>
            </div>

            {/* Fresh drop pill */}
            <Link href="/packs" className="group">
              <div
                className="hero-zoom relative inline-flex items-center gap-2.5 overflow-hidden rounded-full border border-border/70 bg-muted/40 px-4 py-1.5 transition-colors group-hover:border-primary/40 group-hover:bg-primary/5"
                style={{ animationDelay: "0.35s" }}
              >
                <div className="hero-shine absolute inset-0 bg-gradient-to-r from-transparent via-primary/15 to-transparent" />
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src="/art/arcade-coin.svg"
                  alt=""
                  className="relative w-3.5 h-3.5"
                />
                <span className="relative text-[10px] font-black uppercase tracking-[0.2em] text-muted-foreground transition-colors group-hover:text-foreground">
                  {packs} Pointer Packs Just Dropped
                </span>
                <ArrowRight className="relative w-3 h-3 text-primary transition-transform group-hover:translate-x-0.5" />
              </div>
            </Link>
          </div>

          {/* Main Headline */}
          <div className="hero-rise">
            <h1 className="text-5xl md:text-8xl lg:text-9xl font-black tracking-tighter text-foreground mb-8 uppercase italic leading-[0.9]">
              Cursors That <br />
              <span className="text-primary/60">Command Attention</span>
            </h1>
          </div>

          {/* Subheadline */}
          <p
            className="hero-rise text-lg md:text-xl text-muted-foreground mb-12 max-w-2xl mx-auto font-medium leading-relaxed"
            style={{ animationDelay: "0.1s" }}
          >
            {cursors} animated cursors, {packs} full pointer packs and a shelf
            of effects for React, plain HTML and{" "}
            <Link
              href="/packs"
              className="text-foreground hover:text-primary underline decoration-primary/30 underline-offset-4 transition-colors"
            >
              your actual desktop
            </Link>
            . Your pointer is on screen all day, so give it something to do.{" "}
            <span className="text-foreground">Copy, paste, and ship.</span>
          </p>

          {/* CTAs */}
          <div
            className="hero-rise flex flex-col sm:flex-row items-center justify-center gap-6"
            style={{ animationDelay: "0.2s" }}
          >
            <Link href="/cursors">
              <Button
                size="lg"
                className="h-14 px-10 text-xs font-black uppercase tracking-[0.2em] bg-foreground text-background hover:bg-foreground/90 rounded-none shadow-xl transition-all hover:scale-[1.02]"
              >
                Explore Collection
                <ArrowRight className="ml-3 w-4 h-4" />
              </Button>
            </Link>

            <Link
              href="https://github.com/AadiXC0DE/cursor-gallery"
              target="_blank"
            >
              <Button
                variant="outline"
                size="lg"
                className="h-14 px-10 text-xs font-black uppercase tracking-[0.2em] rounded-none border-2 hover:bg-muted transition-all"
              >
                <GitHubMark className="mr-3 w-4 h-4" />
                Star on GitHub
              </Button>
            </Link>
          </div>

          {/* Trust badges / stats */}
          <div
            className="hero-fade mt-24 pt-12 border-t border-border flex flex-wrap justify-center items-center gap-12"
            style={{ animationDelay: "0.5s" }}
          >
            {[
              { label: "CURSORS", value: `${cursors}` },
              { label: "PACKS", value: `${packs}` },
              { label: "DEPENDENCIES", value: "ZERO" },
              { label: "LICENSE", value: "MIT" },
            ].map((stat, i) => (
              <div key={i} className="text-center group cursor-default">
                <p className="text-[10px] font-black tracking-[0.2em] text-muted-foreground/80 group-hover:text-muted-foreground transition-colors mb-1">
                  {stat.label}
                </p>
                <p className="text-lg font-black text-foreground/60 group-hover:text-foreground transition-colors tracking-tighter italic uppercase">
                  {stat.value}
                </p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
