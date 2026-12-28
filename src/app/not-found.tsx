import Link from "next/link";
import { Tile } from "@/components/hand/tile";
import { tilesFor } from "@/lib/summary";

export default function NotFound() {
  return (
    <>
      <div className="shell flex flex-col items-start gap-7 pb-16 pt-36 md:pt-48">
        <h1 className="display text-6xl md:text-8xl">You missed</h1>
        <p className="max-w-md leading-relaxed text-muted-foreground">
          There is nothing at this address. If you followed a link to an older
          cursor, it may have been retired in version 2. These are still here.
        </p>
        <Link href="/cursors" className="btn">
          All cursors
        </Link>
      </div>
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
