import Link from "next/link";
import { Logo } from "./app";

export function LegalLinks() {
  return (
    <nav className="legal-links" aria-label="More pages">
      <Link href="/guides">Guides</Link>
      <Link href="/privacy">Privacy</Link>
      <Link href="/terms">Terms</Link>
      <Link href="/contact">Contact</Link>
    </nav>
  );
}

/** Plain reading page: guides, privacy policy, terms, contact. */
export function DocPage({ title, updated, back, children }: { title: string; updated?: string; back?: { href: string; label: string }; children: React.ReactNode }) {
  return (
    <div className="landing">
      <header className="top">
        <Logo />
        <nav>
          <Link href="/guides">Guides</Link>
          <Link className="btn small" href="/rooms">Rooms</Link>
        </nav>
      </header>
      <main className="doc">
        {back && <p><Link href={back.href}>{back.label}</Link></p>}
        <h1>{title}</h1>
        {updated && <p className="meta">Last updated {updated}</p>}
        {children}
      </main>
      <footer className="foot"><LegalLinks /></footer>
    </div>
  );
}
