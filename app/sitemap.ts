import type { MetadataRoute } from "next";
import { GUIDES } from "@/lib/guides";
import { SITE } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...["", "/rooms", "/guides", "/contact", "/privacy", "/terms"].map((p) => ({ url: SITE + p })),
    ...GUIDES.map((g) => ({ url: `${SITE}/guides/${g.slug}`, lastModified: g.updated })),
  ];
}
