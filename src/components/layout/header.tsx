"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { GitHubMark, XMark } from "@/components/brand-marks";
import { Search } from "@/components/site/search";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import { SITE } from "@/lib/site";
import { cn } from "@/lib/utils";

export const NAV = [
  { label: "Cursors", href: "/cursors" },
  { label: "Packs", href: "/packs" },
  { label: "Effects", href: "/effects" },
  { label: "Studio", href: "/studio" },
  { label: "Play", href: "/play" },
  { label: "Museum", href: "/museum" },
  { label: "Journal", href: "/journal" },
  { label: "Resources", href: "/resources" },
];

const iconButton =
  "inline-flex size-9 items-center justify-center text-muted-foreground transition-colors hover:text-foreground";

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);

  return (
    <header className="fixed top-0 z-40 w-full border-b border-border bg-background">
      <div className="container mx-auto flex h-16 items-center justify-between gap-6 px-4">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2 text-lg font-black uppercase italic tracking-tighter"
        >
          <span className="size-2.5 rounded-full bg-foreground" />
          Cursor Gallery
        </Link>

        <div className="hidden items-center gap-5 xl:flex">
          <nav
            aria-label="Main"
            className="flex gap-6 text-[11px] font-black uppercase tracking-[0.16em] text-muted-foreground"
          >
            {NAV.map(({ label, href }) => (
              <Link
                key={href}
                href={href}
                aria-current={path.startsWith(href) ? "page" : undefined}
                className="py-2 transition-colors hover:text-foreground aria-[current=page]:text-foreground"
              >
                {label}
              </Link>
            ))}
          </nav>
          <div className="flex items-center gap-1 border-l border-border pl-5">
            <Search className={iconButton} />
            <Link href={SITE.repo} target="_blank" className={iconButton}>
              <GitHubMark className="size-4" />
              <span className="sr-only">GitHub</span>
            </Link>
            <ThemeToggle className={iconButton} />
          </div>
        </div>

        <div className="flex items-center gap-1 xl:hidden">
          <Search className={iconButton} />
          <ThemeToggle className={iconButton} />
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger className={iconButton}>
              <Menu className="size-5" aria-hidden="true" />
              <span className="sr-only">Open menu</span>
            </SheetTrigger>
            <SheetContent
              side="right"
              className="w-[300px] gap-0 border-l border-border bg-background p-0"
            >
              <SheetHeader className="h-16 justify-center border-b border-border px-6 text-left">
                <SheetTitle className="text-lg font-black uppercase italic tracking-tighter">
                  Cursor Gallery
                </SheetTitle>
              </SheetHeader>
              <nav aria-label="Main" className="flex flex-col px-6 py-4">
                {[
                  ...NAV,
                  { label: "Collections", href: "/collections" },
                  { label: "Mix", href: "/mix" },
                  { label: "CSS cursors", href: "/css-cursors" },
                  { label: "Docs", href: "/docs" },
                ].map(({ label, href }) => (
                  <Link
                    key={href}
                    href={href}
                    onClick={() => setOpen(false)}
                    className={cn(
                      "display py-2.5 text-2xl",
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
        </div>
      </div>
    </header>
  );
}
