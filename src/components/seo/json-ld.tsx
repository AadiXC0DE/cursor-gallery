import { SITE } from "@/lib/site";

export function JsonLd({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      // Escaped so nothing in the data can close the tag early.
      dangerouslySetInnerHTML={{
        __html: JSON.stringify({
          "@context": "https://schema.org",
          ...data,
        }).replace(/</g, "\\u003c"),
      }}
    />
  );
}

/** Where a page sits. The last step is the page itself. */
export function Breadcrumbs({
  trail,
}: {
  trail: [name: string, path: string][];
}) {
  return (
    <JsonLd
      data={{
        "@type": "BreadcrumbList",
        itemListElement: [["Cursor Gallery", "/"], ...trail].map(
          ([name, path], i) => ({
            "@type": "ListItem",
            position: i + 1,
            name,
            item: `${SITE.url}${path === "/" ? "" : path}`,
          })
        ),
      }}
    />
  );
}
