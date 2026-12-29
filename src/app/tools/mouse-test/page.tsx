import type { Metadata } from "next";
import { Faq } from "@/components/seo/faq";
import { PageTitle } from "@/components/site/page-title";
import { MouseTest } from "@/components/tools/mouse-test";
import { ToolSwitch } from "@/components/tools/tool-switch";

export const metadata: Metadata = {
  title: "Mouse test: buttons, double click, scroll and polling rate",
  description:
    "Test every mouse button, catch accidental double clicks, check the scroll wheel and measure the polling rate. Free, in your browser, nothing to install.",
  alternates: { canonical: "/tools/mouse-test" },
};

export default function MouseTestPage() {
  return (
    <>
      <PageTitle title="Mouse test">
        Is it you or is it the mouse? Press everything on the blue pad and find
        out.
      </PageTitle>
      <ToolSwitch current="/tools/mouse-test" />
      <MouseTest />
      <Faq page="mouse-test" />
    </>
  );
}
