import type { MetadataRoute } from "next";
import { getEventSlugs } from "@/lib/events";
import { sitemapEntries } from "@/lib/seo";

/** /sitemap.xml: built on each request, so newly published races appear at once. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  return sitemapEntries(await getEventSlugs());
}
