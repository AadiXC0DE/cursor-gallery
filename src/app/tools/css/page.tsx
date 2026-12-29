import type { Metadata } from "next";
import { Faq } from "@/components/seo/faq";
import { PageTitle } from "@/components/site/page-title";
import { CssChecker } from "@/components/tools/css-checker";
import { ToolSwitch } from "@/components/tools/tool-switch";

export const metadata: Metadata = {
  title: "CSS cursor checker",
  description:
    "Paste a CSS cursor line and see why it doesn’t work: syntax, fallback, hotspot, image size and file type. Try it live and copy a fixed version.",
  alternates: { canonical: "/tools/css" },
};

export default function CssCheckerPage() {
  return (
    <>
      <PageTitle title="CSS checker">
        Custom cursors fail without a word of complaint. Paste yours and find
        out what the browser didn’t tell you.
      </PageTitle>
      <ToolSwitch current="/tools/css" />
      <CssChecker />
      <Faq page="css-check" />
    </>
  );
}
