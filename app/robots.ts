import type { MetadataRoute } from "next";
import { SITE } from "@/lib/seo";

// Private pages say "noindex" themselves. Blocking them here would hide that from search engines.
export default function robots(): MetadataRoute.Robots {
  return { rules: { userAgent: "*", allow: "/" }, sitemap: `${SITE}/sitemap.xml` };
}
