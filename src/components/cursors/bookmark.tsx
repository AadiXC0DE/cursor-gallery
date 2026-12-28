"use client";

import { useEffect, useRef } from "react";
import { bookmarklet } from "@/lib/bookmarklet";
import { loadArt } from "@/lib/hand";

/** Drag it to the bookmarks bar, then click it on any website. */
export function Bookmark({ id, name }: { id: string; name: string }) {
  const link = useRef<HTMLAnchorElement>(null);

  useEffect(() => {
    let current = true;
    // React refuses `javascript:` addresses, rightly, so this one is set by
    // hand. It only ever holds our own code.
    loadArt(id)
      .then((art) => {
        if (current) link.current?.setAttribute("href", bookmarklet(art));
      })
      .catch(() => {});
    return () => {
      current = false;
    };
  }, [id]);

  return (
    <a
      ref={link}
      draggable
      onClick={(event) => event.preventDefault()}
      className="btn self-start !cursor-grab active:!cursor-grabbing"
    >
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={`/art/${id}.svg`}
        alt=""
        className="pointer-events-none size-6"
      />
      {name} cursor
    </a>
  );
}
