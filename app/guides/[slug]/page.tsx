import Link from "next/link";
import { notFound } from "next/navigation";
import { guide, GUIDES } from "@/lib/guides";
import { DocPage } from "@/lib/legal";
import { pageMeta, SITE } from "@/lib/seo";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => GUIDES.map(({ slug }) => ({ slug }));

export async function generateMetadata({ params }: Props) {
  const g = guide((await params).slug);
  return g ? pageMeta({ title: g.title, description: g.description, path: `/guides/${g.slug}`, type: "article" }) : {};
}

export default async function GuidePage({ params }: Props) {
  const g = guide((await params).slug);
  if (!g) notFound();
  const url = `${SITE}/guides/${g.slug}`;
  const publisher = { "@type": "Organization", name: "DunyaTalk", url: SITE, logo: { "@type": "ImageObject", url: `${SITE}/brand/icon-512.png` } };
  const data = [
    { "@context": "https://schema.org", "@type": "Article", headline: g.heading, description: g.description, image: `${SITE}/opengraph-image`, dateModified: g.updated, inLanguage: "en", mainEntityOfPage: url, author: publisher, publisher },
    { "@context": "https://schema.org", "@type": "BreadcrumbList", itemListElement: [
      { "@type": "ListItem", position: 1, name: "Guides", item: `${SITE}/guides` },
      { "@type": "ListItem", position: 2, name: g.heading, item: url },
    ] },
  ];
  const updated = new Date(g.updated).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return (
    <DocPage title={g.heading} updated={updated} back={{ href: "/guides", label: "All guides" }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }} />
      {g.body}
      <aside className="guide-next">
        <h2>Say it out loud</h2>
        <p>Join a free voice room in your browser. You arrive muted and speak when you are ready.</p>
        <Link href="/rooms" className="btn primary">Find a room</Link>
      </aside>
      <h2>Read next</h2>
      <ul>
        {g.related.map((slug) => {
          const r = guide(slug);
          return r && <li key={slug}><Link href={`/guides/${slug}`}>{r.heading}</Link></li>;
        })}
      </ul>
    </DocPage>
  );
}
