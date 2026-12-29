import Link from "next/link";
import { GUIDES } from "@/lib/guides";
import { DocPage } from "@/lib/legal";
import { pageMeta } from "@/lib/seo";

export const metadata = pageMeta({
  title: "English Speaking Guides: Practice, Topics, Phrases | DunyaTalk",
  description: "Free guides to speaking English: how to practice alone or with others, conversation topics, small talk, IELTS speaking and more.",
  path: "/guides",
});

export default function GuidesPage() {
  return (
    <DocPage title="Guides to speaking English">
      <p>Short, practical guides you can use the same day. Read one, then go and say something.</p>
      <ul className="guide-list">
        {GUIDES.map((g) => (
          <li key={g.slug}>
            <h2><Link href={`/guides/${g.slug}`}>{g.heading}</Link></h2>
            <p>{g.description}</p>
          </li>
        ))}
      </ul>
    </DocPage>
  );
}
