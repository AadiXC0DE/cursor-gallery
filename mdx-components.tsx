import type { MDXComponents } from "mdx/types";
import Link from "next/link";
import type { ComponentProps } from "react";
import { Code } from "@/components/code/code";
import {
  EffectFigure,
  Drawings,
  PackFigure,
} from "@/components/journal/figures";

const components: MDXComponents = {
  h2: (props) => (
    <h2
      className="display mt-10 scroll-mt-28 text-3xl md:text-4xl"
      {...props}
    />
  ),
  h3: (props) => <h3 className="mt-4 text-xl font-bold" {...props} />,
  p: (props) => <p {...props} />,
  a: ({ href = "", ...props }: ComponentProps<"a">) => (
    <Link
      href={href}
      className="font-semibold text-foreground underline decoration-foreground/40 decoration-2 underline-offset-4 hover:decoration-foreground"
      {...props}
    />
  ),
  ul: (props) => (
    <ul className="flex list-disc flex-col gap-2.5 pl-5" {...props} />
  ),
  ol: (props) => (
    <ol className="flex list-decimal flex-col gap-2.5 pl-5" {...props} />
  ),
  blockquote: (props) => (
    <blockquote className="my-2 text-2xl font-bold leading-snug" {...props} />
  ),
  table: (props) => (
    <div className="overflow-x-auto" tabIndex={0}>
      <table className="w-full text-left text-base" {...props} />
    </div>
  ),
  th: (props) => (
    <th
      className="border-b-2 border-foreground py-2 pr-6 font-bold"
      {...props}
    />
  ),
  td: (props) => (
    <td className="border-b border-border py-2.5 pr-6 align-top" {...props} />
  ),
  code: (props) => (
    <code
      className="bg-muted px-1.5 py-0.5 font-mono text-[0.86em]"
      {...props}
    />
  ),
  pre: ({ children }: ComponentProps<"pre">) => {
    const { className = "", children: code } = (
      children as React.ReactElement<ComponentProps<"code">>
    ).props;
    return (
      <Code
        code={String(code).trimEnd()}
        language={className.replace("language-", "") || "txt"}
        className="my-3 md:-mx-10"
      />
    );
  },
  Drawings,
  EffectFigure,
  PackFigure,
};

export const useMDXComponents = (): MDXComponents => components;
