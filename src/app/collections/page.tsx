import type { Metadata } from "next";
import Link from "next/link";
import { PageTitle } from "@/components/site/page-title";
import { COLLECTIONS } from "@/content/collections";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { cn } from "@/lib/utils";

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
      <div className="grid sm:grid-cols-2">
        {COLLECTIONS.map((collection) => (
          <Link
            key={collection.id}
            href={`/collections/${collection.id}`}
            className={cn(
              "group flex min-h-80 flex-col justify-between gap-12 p-6 md:p-10",
              DARK_GROUNDS.includes(collection.ground)
                ? "text-white"
                : "text-black"
            )}
            style={{ background: GROUNDS[collection.ground] }}
          >
            <span className="grid grid-cols-4 gap-5">
              {collection.cursors.slice(0, 4).map((id) => (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  key={id}
                  src={`/art/${id}.svg`}
                  alt=""
                  loading="lazy"
                  className="w-full max-w-24 transition-transform duration-300 group-hover:-translate-y-1.5"
                />
              ))}
            </span>
            <span className="flex flex-col gap-3">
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
