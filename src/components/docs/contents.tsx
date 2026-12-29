"use client";

import { useEffect, useState } from "react";

/** What is on the page and where you are in it. Plain links without JavaScript. */
export function Contents({
  parts,
}: {
  parts: { id: string; title: string }[];
}) {
  const [current, setCurrent] = useState(parts[0].id);

  useEffect(() => {
    let frame = 0;
    const read = () => {
      frame = 0;
      const end =
        window.innerHeight + window.scrollY >=
        document.documentElement.scrollHeight - 4;
      const reached = parts.filter(
        ({ id }) =>
          document.getElementById(id)!.getBoundingClientRect().top <
          window.innerHeight * 0.35
      );
      const here = end ? parts.at(-1) : (reached.at(-1) ?? parts[0]);
      setCurrent(here!.id);
    };
    const wake = () => {
      if (!frame) frame = requestAnimationFrame(read);
    };
    wake();
    window.addEventListener("scroll", wake, { passive: true });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", wake);
    };
  }, [parts]);

  return (
    <nav
      aria-label="On this page"
      className="z-30 bg-background max-lg:sticky max-lg:top-16 max-lg:-mx-4 max-lg:border-b max-lg:border-border max-lg:px-4 lg:sticky lg:top-28 lg:self-start"
    >
      <ul className="no-scrollbar flex gap-6 overflow-x-auto lg:flex-col lg:gap-1">
        {parts.map(({ id, title }) => (
          <li key={id} className="shrink-0">
            <a
              href={`#${id}`}
              aria-current={id === current ? "true" : undefined}
              className="flex h-14 items-center text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground aria-[current]:text-foreground lg:h-auto lg:font-black lg:uppercase lg:italic lg:leading-none lg:tracking-tighter lg:py-1.5 lg:text-xl"
            >
              {title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
