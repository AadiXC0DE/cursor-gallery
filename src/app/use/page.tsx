import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/site/page-title";
import { PLATFORMS } from "@/content/platforms";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "How to use a custom cursor, step by step",
  description:
    "Short guides for adding a custom cursor to React, Next.js, Webflow, Framer, WordPress, Shopify, plain HTML, and to Windows or a Mac.",
  alternates: { canonical: "/use" },
};

export default function UsePage() {
  return (
    <>
      <PageTitle title="Where to?">
        Pick where you want the cursor to go. Each guide has the exact steps and
        the code to copy.
      </PageTitle>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5">
        {PLATFORMS.map((platform) => (
          <Link
            key={platform.id}
            href={`/use/${platform.id}`}
            className={cn(
              "group flex aspect-square flex-col justify-between p-5",
              DARK_GROUNDS.includes(platform.ground)
                ? "text-white"
                : "text-black"
            )}
            style={{ background: GROUNDS[platform.ground] }}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={`/art/${platform.art[0]}.svg`}
              alt=""
              loading="lazy"
              className="w-20 transition-transform duration-300 group-hover:-translate-y-1.5"
            />
            <span className="display text-2xl sm:text-3xl">
              {platform.name}
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
