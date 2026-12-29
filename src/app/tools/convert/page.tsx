import type { Metadata } from "next";
import { Faq } from "@/components/seo/faq";
import { PageTitle } from "@/components/site/page-title";
import { Converter } from "@/components/tools/converter";
import { ToolSwitch } from "@/components/tools/tool-switch";

export const metadata: Metadata = {
  title: "Cursor converter: PNG, SVG and GIF to .cur and .ani",
  description:
    "Turn a PNG, SVG, JPG, WebP or GIF into a Windows .cur or animated .ani cursor, or open a .cur or .ani and get the pictures out. Runs in your browser, nothing is uploaded.",
  alternates: { canonical: "/tools/convert" },
};

export default function ConverterPage() {
  return (
    <>
      <PageTitle title="Convert">
        Pictures into cursors, and cursors back into pictures. It happens in
        this tab, so your files never leave your computer.
      </PageTitle>
      <ToolSwitch current="/tools/convert" />
      <Converter />
      <Faq page="convert" />
    </>
  );
}
