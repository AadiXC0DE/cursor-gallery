"use client";

import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

export function ThemeToggle({ className }: { className?: string }) {
  const { resolvedTheme, setTheme } = useTheme();
  return (
    <button
      type="button"
      className={className}
      onClick={() => setTheme(resolvedTheme === "dark" ? "light" : "dark")}
    >
      <Sun className="size-[1.1rem] dark:hidden" aria-hidden="true" />
      <Moon className="hidden size-[1.1rem] dark:block" aria-hidden="true" />
      <span className="sr-only">Switch between light and dark</span>
    </button>
  );
}
