import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/site/page-title";
import { Scene } from "@/components/site/scene";
import { PLATFORMS } from "@/content/platforms";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";
import { doorway } from "./scenes";

export const metadata: Metadata = {
  title: "How to use a custom cursor, step by step",
  description:
    "Short guides for adding a custom cursor to React, Next.js, Webflow, Framer, WordPress, Shopify, plain HTML, and to Windows, a Mac or Linux.",
  alternates: { canonical: "/use" },
};

export default function UsePage() {
  return (
    <>
      <PageTitle title="Where to?">
        Pick where you want the cursor to go. Each guide has the exact steps and
        the code to copy.
      </PageTitle>
      <div className="grid grid-cols-2 md:grid-cols-4">
        {PLATFORMS.map((platform, i) => (
          <Link
            key={platform.id}
            href={`/use/${platform.id}`}
            className={cn(
              "relative flex aspect-square flex-col justify-end overflow-hidden p-5",
              DARK_GROUNDS.includes(platform.ground)
                ? "text-white"
                : "text-black"
            )}
            style={{ background: GROUNDS[platform.ground] }}
          >
            <Scene
              actors={doorway(platform.art, i)}
              className="bottom-14 lg:bottom-16"
            />
            <span className="display relative z-10 text-2xl sm:text-3xl lg:text-4xl">
              {platform.name}
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
