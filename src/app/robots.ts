import type { MetadataRoute } from "next";
import { robotsRules } from "@/lib/seo";

/** /robots.txt */
export default function robots(): MetadataRoute.Robots {
  return robotsRules();
}
