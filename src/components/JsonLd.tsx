import { jsonLdHtml } from "@/lib/seo";

/** Structured data for search engines (see src/lib/seo.ts). Invisible on the page. */
export function JsonLd({ data }: { data: object }) {
  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(data) }} />;
}
