import Link from "next/link";
import { Tile } from "@/components/hand/tile";
import { SceneHeader } from "@/components/site/scene-header";
import type { Actor } from "@/components/site/scene";
import { tilesFor } from "@/lib/summary";

/** A target that would rather not, and everything that didn't hit it. */
const MISSES: Actor[] = [
  { art: "extras~target", x: 50, y: 50, size: 56, does: "flee", by: 1.5 },
  ...(
    [
      [12, 16, 22],
      [34, 9, 17],
      [66, 10, 20],
      [90, 22, 24],
      [92, 58, 18],
      [84, 88, 25],
      [56, 92, 19],
      [30, 90, 22],
      [9, 74, 19],
      [7, 45, 16],
    ] as const
  ).map(([x, y, size]): Actor => ({ art: "dart", x, y, size, does: "look" })),
];

export default function NotFound() {
  return (
    <>
      <SceneHeader ground="marigold" actors={MISSES}>
        <h1 className="display text-6xl md:text-8xl">You missed</h1>
        <p className="max-w-md text-lg leading-relaxed">
          There is nothing at this address. If you followed a link to an older
          cursor, it may have been retired in version 2. These are still here.
        </p>
        <Link href="/cursors" className="btn-ink">
          All cursors
        </Link>
      </SceneHeader>
      <div className="grid grid-cols-3 lg:grid-cols-6">
        {tilesFor([
          "dart",
          "crosshair",
          "magnifier",
          "drafting-compass",
          "ghost",
          "compass",
          "rubber-duck",
        ])
          .slice(0, 6)
          .map((cursor) => (
            <Tile key={cursor.id} cursor={cursor} />
          ))}
      </div>
    </>
  );
}
