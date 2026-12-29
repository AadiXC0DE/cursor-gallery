import { codeToHtml } from "shiki";
import { CopyButton } from "@/components/code/copy-button";
import { cn } from "@/lib/utils";

const escape = (code: string) =>
  code.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/** A code panel, highlighted at build time. Always dark, in both themes. */
export async function Code({
  code,
  language = "tsx",
  title,
  className,
}: {
  code: string;
  language?: string;
  title?: string;
  className?: string;
}) {
  // Generated files can be long, and colour on every token triples their size.
  const html =
    code.length < 9000
      ? (await codeToHtml(code, { lang: language, theme: "vesper" }))
          // Its comments are too faint to read.
          .replace(/#8B8B8B94/gi, "#9A9A9A")
      : `<pre><code>${escape(code)}</code></pre>`;
  return (
    <figure className={cn("min-w-0 bg-[#101010] text-white", className)}>
      <figcaption className="flex items-center justify-between border-b border-white/10 pl-5">
        <span className="truncate font-mono text-xs text-white/60">
          {title}
        </span>
        <CopyButton text={code} />
      </figcaption>
      <div
        tabIndex={0}
        className="max-h-[30rem] overflow-auto overscroll-x-contain p-5 font-mono text-[13px] leading-relaxed text-white/80 [&_pre]:!bg-transparent"
        dangerouslySetInnerHTML={{ __html: html }}
      />
    </figure>
  );
}

/** One command, on one line, that copies. */
export function Command({ children }: { children: string }) {
  return (
    <div className="flex items-center justify-between gap-4 bg-[#101010] pl-5 text-white">
      <code className="no-scrollbar overflow-x-auto whitespace-nowrap py-3.5 font-mono text-[13px]">
        {children}
      </code>
      <CopyButton text={children} className="shrink-0" />
    </div>
  );
}
