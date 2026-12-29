"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Menu } from "lucide-react";
import { GitHubMark } from "@/components/brand-marks";
import { Search } from "@/components/site/search";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import { NAV } from "@/lib/nav";
import { SITE } from "@/lib/site";

const MobileMenu = dynamic(() => import("./mobile-menu"), { ssr: false });

const iconButton =
  "inline-flex size-11 items-center xl:size-9 justify-center text-muted-foreground transition-colors hover:text-foreground";

export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  const [used, setUsed] = useState(false);

  return (
    <header className="fixed top-0 z-40 w-full border-b border-border bg-background">
      <div className="container mx-auto flex h-16 items-center justify-between gap-6 px-4">
        <Link
          href="/"
          className="group flex shrink-0 items-start text-lg font-black uppercase italic leading-none tracking-tighter"
        >
          Cursor Gallery
          {/* The full stop, if full stops were any use for clicking. */}
          <svg
            viewBox="0 0 20 27"
            aria-hidden="true"
            className="-ml-px mt-2.5 h-4 transition-transform duration-200 ease-out group-hover:-translate-x-1 group-hover:-translate-y-1"
          >
            <path
              d="M0 0V22.5L5.8 17.4L9.6 25.6L14 23.6L10.3 15.7L18 15Z"
              fill="#ff5436"
            />
          </svg>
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

        <div className="-mr-3 flex items-center xl:hidden">
          <Search className={iconButton} />
          <ThemeToggle className={iconButton} />
          <button
            type="button"
            aria-haspopup="dialog"
            className={iconButton}
            onClick={() => {
              setUsed(true);
              setOpen(true);
            }}
          >
            <Menu className="size-5" aria-hidden="true" />
            <span className="sr-only">Open menu</span>
          </button>
          {used && <MobileMenu open={open} setOpen={setOpen} path={path} />}
        </div>
      </div>
    </header>
  );
}
