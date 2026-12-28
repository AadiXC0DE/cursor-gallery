import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadSet } from "@/components/cursors/download-set";
import { Tile } from "@/components/hand/tile";
import { COLLECTIONS } from "@/content/collections";
import { DARK_GROUNDS, GROUNDS } from "@/lib/art/grounds";
import { spread } from "@/lib/spread";
import { tilesFor } from "@/lib/summary";
import { cn } from "@/lib/utils";

export const dynamicParams = false;
export const generateStaticParams = () => COLLECTIONS.map(({ id }) => ({ id }));

type Props = { params: Promise<{ id: string }> };

const find = async (params: Props["params"]) => {
  const { id } = await params;
  return COLLECTIONS.find((collection) => collection.id === id);
};

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const collection = await find(params);
  if (!collection) return {};
  return {
    title: `${collection.name}: ${collection.cursors.length} cursors`,
    description: `${collection.about} Free for React, HTML and Windows.`,
    alternates: { canonical: `/collections/${collection.id}` },
  };
}

export default async function CollectionPage({ params }: Props) {
  const collection = await find(params);
  if (!collection) notFound();
  const dark = DARK_GROUNDS.includes(collection.ground);
  const next =
    COLLECTIONS[(COLLECTIONS.indexOf(collection) + 1) % COLLECTIONS.length];
  return (
    <>
      <div
        className={cn("pt-16", dark ? "text-white" : "text-black")}
        style={{ background: GROUNDS[collection.ground] }}
      >
        <div className="shell flex flex-col gap-8 pb-12 pt-16 md:flex-row md:items-end md:justify-between md:pt-28">
          <div className="flex flex-col gap-5">
            <h1 className="display text-6xl md:text-8xl">{collection.name}</h1>
            <p className="max-w-lg text-lg leading-relaxed">
              {collection.about}
            </p>
          </div>
          <DownloadSet
            file={`${collection.id}-cursors`}
            ids={collection.cursors}
            className={dark ? "btn-paper" : "btn-ink"}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4">
        {spread(tilesFor(collection.cursors)).map((cursor) => (
          <Tile key={cursor.id} cursor={cursor} />
        ))}
      </div>
      <div className="shell flex flex-wrap items-center justify-between gap-6 pt-14">
        <p className="text-lg">
          {collection.also && (
            <>
              Goes with{" "}
              {collection.also.map(({ label, href }, i) => (
                <span key={href}>
                  {i > 0 && " and "}
                  <Link href={href} className="link font-semibold">
                    {label}
                  </Link>
                </span>
              ))}
              .
            </>
          )}
        </p>
        <Link href={`/collections/${next.id}`} className="btn-line">
          Next: {next.name}
        </Link>
      </div>
    </>
  );
}
