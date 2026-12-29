import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DownloadSet } from "@/components/cursors/download-set";
import { Tile } from "@/components/hand/tile";
import { SceneHeader } from "@/components/site/scene-header";
import { COLLECTIONS } from "@/content/collections";
import { DARK_GROUNDS } from "@/lib/art/grounds";
import { spread } from "@/lib/spread";
import { tilesFor } from "@/lib/summary";
import { sceneFor } from "../scenes";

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
    description: `${collection.about} Free for React, HTML, Windows, Mac and Linux.`,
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
      <SceneHeader ground={collection.ground} actors={sceneFor(collection)}>
        <h1 className="display text-[clamp(2.75rem,13vw,3.75rem)] md:text-8xl">
          {collection.name}
        </h1>
        <p className="max-w-lg text-lg leading-relaxed">{collection.about}</p>
        <DownloadSet
          file={`${collection.id}-cursors`}
          ids={collection.cursors}
          className={dark ? "btn-paper" : "btn-ink"}
        />
      </SceneHeader>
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
