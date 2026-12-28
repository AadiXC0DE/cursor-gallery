"use client";

import { Search as SearchIcon } from "lucide-react";
import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

const SearchDialog = dynamic(() => import("./search-dialog"), { ssr: false });

/** The button, and Ctrl K. The dialog itself waits until it is needed. */
export function Search({ className }: { className?: string }) {
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (!(event.metaKey || event.ctrlKey) || event.key.toLowerCase() !== "k")
        return;
      // The header has one for wide screens and one for narrow. Only the one
      // on screen answers.
      if (!button.current?.getClientRects().length) return;
      event.preventDefault();
      setUsed(true);
      setOpen((value) => !value);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  return (
    <>
      <button
        ref={button}
        type="button"
        title="Search (Ctrl K)"
        aria-haspopup="dialog"
        className={className}
        onClick={() => {
          setUsed(true);
          setOpen(true);
        }}
      >
        <SearchIcon className="size-[1.05rem]" aria-hidden="true" />
        <span className="sr-only">Search</span>
      </button>
      {used && <SearchDialog open={open} setOpen={setOpen} />}
    </>
  );
}
