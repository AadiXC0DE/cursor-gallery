import type { MDXComponents } from "mdx/types";
import { Children, isValidElement, type ReactNode } from "react";

const words = (node: ReactNode): string =>
  Children.toArray(node)
    .map((child) =>
      isValidElement<{ children?: ReactNode }>(child)
        ? words(child.props.children)
        : String(child)
    )
    .join("");

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/['’`]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

/** Headings in articles are links to themselves, so a part can be shared. */
export const articleParts: MDXComponents = {
  h2: ({ children }) => {
    const id = slug(words(children));
    return (
      <h2 id={id} className="display mt-10 scroll-mt-24 text-3xl md:text-4xl">
        <a
          href={`#${id}`}
          className="group/link hover:underline hover:decoration-4 hover:underline-offset-4"
        >
          {children}
          <span
            aria-hidden="true"
            className="pl-3 text-muted-foreground opacity-0 group-hover/link:opacity-100 group-focus-visible/link:opacity-100"
          >
            #
          </span>
        </a>
      </h2>
    );
  },
};
