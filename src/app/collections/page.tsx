import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/site/page-title";
import { Scene } from "@/components/site/scene";
import { COLLECTIONS } from "@/content/collections";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";
import { sceneFor } from "./scenes";

export const metadata: Metadata = {
  title: "Cursor collections",
  description:
    "Hand-picked sets of cursors: minimal ones for a portfolio, a haunted house, under the sea, the eighties, a toy box and more.",
  alternates: { canonical: "/collections" },
};

export default function CollectionsPage() {
  return (
    <>
      <PageTitle title="Collections">
        Cursors that belong together, picked by hand. Download a whole set or
        steal one.
      </PageTitle>
      <div className="grid sm:grid-cols-2 sm:[&>:last-child:nth-child(odd)]:col-span-2">
        {COLLECTIONS.map((collection) => (
          <Link
            key={collection.id}
            href={`/collections/${collection.id}`}
            className={cn(
              "relative flex min-h-[27rem] flex-col justify-end overflow-hidden md:min-h-[34rem]",
              DARK_GROUNDS.includes(collection.ground)
                ? "text-white"
                : "text-black"
            )}
            style={{ background: GROUNDS[collection.ground] }}
          >
            <Scene
              actors={sceneFor(collection)}
              className="bottom-40 md:bottom-44"
            />
            {/* On the ground's own colour, so nothing stands in front of it. */}
            <span className="relative z-10 flex min-h-40 flex-col gap-3 bg-inherit p-6 pt-3 md:min-h-44 md:px-10 md:pt-4">
              <span className="display text-4xl md:text-5xl">
                {collection.name}
              </span>
              <span className="max-w-md leading-relaxed">
                {collection.about}
              </span>
            </span>
          </Link>
        ))}
      </div>
    </>
  );
}
