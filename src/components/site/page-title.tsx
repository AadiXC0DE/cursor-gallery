import type { ReactNode } from "react";

export function PageTitle({
  title,
  children,
}: {
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="shell grid gap-6 pb-12 pt-32 md:grid-cols-[1.5fr_1fr] md:items-end md:pb-16 md:pt-44">
      <h1 className="display text-[clamp(2.75rem,14.5vw,3.75rem)] md:text-8xl">
        {title}
      </h1>
      {children && (
        <p className="max-w-md leading-relaxed text-muted-foreground md:justify-self-end">
          {children}
        </p>
      )}
    </div>
  );
}
