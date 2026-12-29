import Link from "next/link";
import { Logo } from "./app";

export function LegalLinks() {
  return (
    <nav className="legal-links" aria-label="Legal">
      <Link href="/privacy">Privacy</Link>
      <Link href="/terms">Terms</Link>
      <Link href="/contact">Contact</Link>
    </nav>
  );
}

/** Plain reading page: privacy policy, terms, contact. */
export function DocPage({ title, updated, children }: { title: string; updated?: string; children: React.ReactNode }) {
  return (
    <div className="landing">
      <header className="top">
        <Logo />
        <nav><Link className="btn small" href="/rooms">Rooms</Link></nav>
      </header>
      <main className="doc">
        <h1>{title}</h1>
        {updated && <p className="meta">Last updated {updated}</p>}
        {children}
      </main>
      <footer className="foot"><LegalLinks /></footer>
    </div>
  );
}
