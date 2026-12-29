import Link from "next/link";
import { cn } from "@/lib/utils";

const TOOLS = [
  ["/tools/convert", "Convert"],
  ["/tools/mouse-test", "Mouse test"],
  ["/tools/css", "CSS checker"],
  ["/tools", "All tools"],
] as const;

export function ToolSwitch({ current }: { current: string }) {
  return (
    <nav
      aria-label="Tools"
      className="shell flex flex-wrap gap-x-7 pb-10 md:gap-y-3 text-xl md:text-2xl"
    >
      {TOOLS.map(([href, label]) => (
        <Link
          key={href}
          href={href}
          aria-current={href === current ? "page" : undefined}
          className={cn(
            "display border-b-2 pb-2 pr-1 pt-4 md:pt-0 transition-colors",
            href === current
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
