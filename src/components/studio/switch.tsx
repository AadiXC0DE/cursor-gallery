import Link from "next/link";
import { cn } from "@/lib/utils";

/** The studio's title and its two rooms, in one row to leave space to work. */
export function StudioSwitch({ current }: { current: "shape" | "pixels" }) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-x-10 gap-y-4 px-4 pb-4 pt-20 md:pt-24">
      <h1 className="display text-5xl">Studio</h1>
      <nav aria-label="Studio" className="flex gap-6 text-lg md:text-xl">
        {(
          [
            ["shape", "Build one", "/studio"],
            ["pixels", "Pixel by pixel", "/studio/pixels"],
          ] as const
        ).map(([id, label, href]) => (
          <Link
            key={id}
            href={href}
            aria-current={id === current ? "page" : undefined}
            className={cn(
              "display border-b-2 pb-2 pr-1 pt-4 md:pb-1 md:pt-0 transition-colors",
              id === current
                ? "border-foreground"
                : "border-transparent text-muted-foreground hover:text-foreground"
            )}
          >
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
