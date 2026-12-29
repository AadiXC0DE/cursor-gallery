"use client";

import * as Tabs from "@radix-ui/react-tabs";
import type { ReactNode } from "react";

/** Tabs whose panels are rendered on the server and passed in. */
export function CodeTabs({
  tabs,
}: {
  tabs: { id: string; label: string; content: ReactNode }[];
}) {
  return (
    <Tabs.Root
      defaultValue={tabs[0].id}
      className="flex min-w-0 flex-col gap-6"
    >
      <Tabs.List
        aria-label="Format"
        className="flex gap-x-4 gap-y-2 sm:gap-x-7 no-scrollbar overflow-x-auto border-b-2 border-border"
      >
        {tabs.map(({ id, label }) => (
          <Tabs.Trigger
            key={id}
            value={id}
            className="display -mb-0.5 shrink-0 border-b-2 border-transparent pb-3 min-w-11 pr-1 pt-3 text-xl md:pt-0 whitespace-nowrap text-muted-foreground transition-colors hover:text-foreground data-[state=active]:border-foreground data-[state=active]:text-foreground md:text-2xl"
          >
            {label}
          </Tabs.Trigger>
        ))}
      </Tabs.List>
      {tabs.map(({ id, content }) => (
        <Tabs.Content
          key={id}
          value={id}
          // Keep every format in the HTML, for search engines and agents.
          forceMount
          className="flex min-w-0 flex-col gap-5 data-[state=inactive]:hidden"
        >
          {content}
        </Tabs.Content>
      ))}
    </Tabs.Root>
  );
}
