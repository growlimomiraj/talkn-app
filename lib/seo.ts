import type { Metadata } from "next";

export const SITE = "https://dunyatalk.com";

/** Title, description, canonical address and share preview for one public page. */
export function pageMeta({ title, description, path, type = "website" }: { title: string; description: string; path: string; type?: "website" | "article" }): Metadata {
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: { title, description, url: path, siteName: "DunyaTalk", type, images: "/opengraph-image" },
    twitter: { card: "summary_large_image", title, description, images: "/opengraph-image" },
  };
}

/** For pages about people or private things: reachable, but kept out of search engines. */
export const hiddenMeta = (title: string): Metadata => ({
  title: `${title} – DunyaTalk`,
  robots: { index: false },
  alternates: {},
});
