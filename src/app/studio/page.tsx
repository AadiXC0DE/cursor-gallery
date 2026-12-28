import type { Metadata } from "next";
import { Faq } from "@/components/seo/faq";
import { PageTitle } from "@/components/site/page-title";
import { StudioSwitch } from "@/components/studio/switch";
import { Studio } from "@/components/studio/studio";

export const metadata: Metadata = {
  title: "Cursor maker",
  description:
    "Make a custom cursor in your browser. Start from a shape or your own image, set the hotspot, and export PNG, SVG, CSS or a Windows .cur file. Nothing is uploaded.",
  alternates: { canonical: "/studio" },
};

export default function StudioPage() {
  return (
    <>
      <PageTitle title="Studio">
        Make a pointer of your own. It all happens in this tab, so nothing you
        open here gets uploaded anywhere.
      </PageTitle>
      <StudioSwitch current="shape" />
      <Studio />
      <Faq page="studio" />
    </>
  );
}
