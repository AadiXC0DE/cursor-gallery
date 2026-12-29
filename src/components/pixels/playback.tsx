"use client";

import { useEffect, useState } from "react";
import { pngUrl } from "@/lib/recolor";
import { FINE_POINTER, useMedia } from "@/lib/use-media";
import { cn } from "@/lib/utils";
import { frameSvg, frameUrl } from "./export";
import { holdsOf, type Drawing } from "./model";

/** Which frame is up, honouring how long each one is held. */
function useFrame(drawing: Drawing, playing: boolean, still: number) {
  const { frames, fps } = drawing;
  const [now, setNow] = useState(0);
  const shown = now % frames.length;
  const wait = (holdsOf(drawing)[shown] * 1000) / fps;
  const moves = playing && frames.length > 1;
  useEffect(() => {
    if (!moves) return;
    const timer = setTimeout(() => setNow(shown + 1), wait);
    return () => clearTimeout(timer);
  }, [moves, shown, wait, now]);
  return moves ? shown : Math.min(still, frames.length - 1);
}

interface Props {
  drawing: Drawing;
  playing: boolean;
  at: number;
}

/** Copies of the drawing keeping you company on either side of the canvas. */
export function Crowd({
  flipped,
  sizes,
  ...props
}: Props & { flipped?: boolean; sizes: number[] }) {
  const { drawing } = props;
  // They only fit beside the canvas on a wide screen.
  const wide = useMedia("(min-width: 80rem)");
  const now = useFrame(drawing, props.playing && wide, props.at);
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none hidden min-w-0 flex-1 flex-col items-center justify-around overflow-hidden xl:flex"
    >
      {wide &&
        sizes.map((size, i) => (
          /* eslint-disable-next-line @next/next/no-img-element */
          <img
            key={i}
            src={frameUrl(drawing.frames[now], drawing.size)}
            alt=""
            width={size}
            height={size}
            className={cn("max-w-none", flipped && "-scale-x-100")}
          />
        ))}
    </div>
  );
}

/** At its real size, moving, as the actual cursor, on light and dark. */
export function Preview(props: Props) {
  const { size, frames, hotspot } = props.drawing;
  const now = useFrame(props.drawing, props.playing, props.at);
  const [cursors, setCursors] = useState<string[]>([]);

  // A finger can't wear a cursor, so don't make it one.
  const fine = useMedia(FINE_POINTER);
  useEffect(() => {
    if (!fine) return;
    let current = true;
    const timer = setTimeout(async () => {
      const [x, y] = hotspot.map((v) => Math.floor(((v + 0.5) / size) * 32));
      const made = await Promise.all(
        frames.map(async (frame) => {
          const [one, two] = await Promise.all(
            [32, 64].map((width) => pngUrl(frameSvg(frame, size), width))
          );
          return `image-set(url("${one}") 1x, url("${two}") 2x) ${x} ${y}, auto`;
        })
      );
      if (current) setCursors(made);
    }, 120);
    return () => {
      current = false;
      clearTimeout(timer);
    };
  }, [fine, frames, size, hotspot]);

  return (
    <div className="grid grid-cols-2">
      {["bg-white", "bg-black"].map((tone) => (
        <div
          key={tone}
          style={{ cursor: cursors[now] ?? cursors[0] }}
          className={cn(
            "flex h-28 items-center justify-center gap-4 border border-border",
            tone
          )}
        >
          {[64, 32].map((width) => (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              key={width}
              src={frameUrl(frames[now], size)}
              alt=""
              width={width}
              height={width}
              draggable={false}
            />
          ))}
        </div>
      ))}
    </div>
  );
}
