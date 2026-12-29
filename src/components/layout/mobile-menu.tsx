"use client";

import Link from "next/link";
import { GitHubMark, XMark } from "@/components/brand-marks";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { NAV } from "@/lib/nav";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

/** Loaded the first time someone opens it. */
export default function MobileMenu({
  open,
  setOpen,
  path,
}: {
  open: boolean;
  setOpen: (open: boolean) => void;
  path: string;
}) {
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetContent
        side="right"
        className="w-[300px] gap-0 border-l border-border bg-background p-0"
      >
        <SheetHeader className="h-16 justify-center border-b border-border px-6 text-left">
          <SheetTitle className="text-lg font-black uppercase italic tracking-tighter">
            Cursor Gallery
          </SheetTitle>
        </SheetHeader>
        <nav
          aria-label="Main"
          className="flex min-h-0 flex-col overflow-y-auto px-6 py-4"
        >
          {[
            ...NAV,
            { label: "Collections", href: "/collections" },
            { label: "Mix", href: "/mix" },
            { label: "CSS cursors", href: "/css-cursors" },
            { label: "Resources", href: "/resources" },
            { label: "Docs", href: "/docs" },
          ].map(({ label, href }) => (
            <Link
              key={href}
              href={href}
              onClick={() => setOpen(false)}
              className={cn(
                "display py-2 text-2xl",
                path.startsWith(href) && "text-muted-foreground"
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto flex gap-6 px-6 py-6 text-sm text-muted-foreground">
          <Link href={SITE.repo} className="flex items-center gap-2">
            <GitHubMark className="size-4" /> GitHub
          </Link>
          <Link href={SITE.x} className="flex items-center gap-2">
            <XMark className="size-3.5" /> X
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  );
}
