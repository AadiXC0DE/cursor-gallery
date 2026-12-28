import Link from "next/link";
import { cn } from "@/lib/utils";

/** The studio's two rooms. */
export function StudioSwitch({ current }: { current: "shape" | "pixels" }) {
  return (
    <nav
      aria-label="Studio"
      className="shell flex gap-7 pb-10 text-xl md:text-2xl"
    >
      {(
        [
          ["shape", "From a shape", "/studio"],
          ["pixels", "Pixel by pixel", "/studio/pixels"],
        ] as const
      ).map(([id, label, href]) => (
        <Link
          key={id}
          href={href}
          aria-current={id === current ? "page" : undefined}
          className={cn(
            "display border-b-2 pb-2 pr-1 transition-colors",
            id === current
              ? "border-foreground"
              : "border-transparent text-muted-foreground hover:text-foreground"
          )}
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}
