"use client";

import Link from "next/link";
import { Avatar, Icon, Logo, useApp } from "@/lib/app";
import { LegalLinks } from "@/lib/legal";
import { RoomCard, useLiveRooms } from "@/lib/rooms";
import { SITE } from "@/lib/seo";

const STEPS = [
  ["Choose a room", "Each room shows its language, level, topic and who is inside before you step in."],
  ["Listen for a bit", "You always arrive muted. Stay quiet for as long as you like and get a feel for the conversation."],
  ["Join the talk", "Unmute, raise your hand or write in the chat. Nobody minds mistakes here."],
];
const FEATURES = [
  ["Voice that just works", "Real-time audio in the browser, on phone or desktop. Nothing to install."],
  ["Private messages", "Follow someone. When they follow you back, the two of you can message privately."],
  ["See who is speaking", "A ring lights up around whoever is talking, so a busy room stays easy to follow."],
  ["Invite your friends", "Pull friends into the room you are in with one tap, or share the room link."],
  ["Hosts keep order", "Hosts can mute, remove people, lock the room, hand it over and tidy the chat."],
  ["Free to use", "Opening and joining rooms costs nothing. Start as a guest in a few seconds."],
];
const FAQ = [
  ["What is DunyaTalk?", "DunyaTalk is a place to practice speaking a language out loud with real people, in small live voice rooms."],
  ["Do I need an account?", "No. Pick a display name and you are in. Create an account later to keep your name, followers and messages."],
  ["How do private messages work?", "Follow a person. Once they follow you back, a private conversation opens for the two of you under Messages."],
  ["Do I have to speak?", "No. You join muted and can simply listen. Speak when you feel ready."],
  ["Can I start my own room?", "Yes. Choose a name, language, level and number of seats, then invite friends or share the link."],
  ["What do I need?", "A modern browser and a microphone. Headphones help avoid echo."],
];
const GUIDES = [
  ["practice-english-speaking-online-free", "Practice English speaking online for free"],
  ["scared-to-speak-english", "What to do when you are scared to speak"],
  ["english-conversation-topics", "100 conversation questions by level"],
  ["practice-english-speaking-alone", "How to practice alone at home"],
  ["english-small-talk", "Small talk: questions and answers"],
  ["ielts-speaking-practice", "IELTS speaking practice"],
];
const ABOUT = {
  "@context": "https://schema.org",
  "@graph": [
    { "@type": "Organization", "@id": `${SITE}/#org`, name: "DunyaTalk", url: SITE, logo: `${SITE}/brand/icon-512.png` },
    { "@type": "WebSite", name: "DunyaTalk", url: SITE, inLanguage: "en", publisher: { "@id": `${SITE}/#org` } },
  ],
};
// The sample room in the hero: an illustration of what a room looks like.
const SAMPLE = [
  { id: "amina", name: "Amina", from: "Lahore", speaks: true },
  { id: "kenji", name: "Kenji", from: "Osaka" },
  { id: "lucia", name: "Lucía", from: "Bogotá" },
  { id: "omar-k", name: "Omar", from: "Cairo", speaks: true },
  { id: "elif", name: "Elif", from: "Izmir" },
  { id: "tomasz", name: "Tomasz", from: "Kraków" },
];

export default function Home() {
  const rooms = useLiveRooms();
  const { me, requireLogin } = useApp();
  return (
    <div className="landing">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(ABOUT) }} />
      <header className="top">
        <Logo />
        <nav>
          <Link href="/rooms">Rooms</Link>
          <Link href="/people">People</Link>
          <Link href="/chat">Lounge</Link>
          <Link href="/guides">Guides</Link>
          {me ? <Link className="btn small" href={`/u/${me.id}`}>{me.name}</Link> : <button className="btn small" onClick={() => requireLogin()}>Log in</button>}
        </nav>
      </header>

      <section className="hero">
        <div className="hero-copy">
          <h1>Practice speaking with the whole world.</h1>
          <p className="lead">DunyaTalk is free live voice rooms for language learners. Step in muted, listen for a while, and talk when you are ready.</p>
          <div className="row wrap">
            <Link href="/rooms" className="btn primary big">Find a room</Link>
            <a href="#how" className="btn big">How it works</a>
          </div>
        </div>
        <div className="hero-stage" aria-label="Example of a live room">
          <header>
            <p className="chips"><span className="chip accent">English</span><span className="chip">Intermediate</span><span className="chip">6 of 8 seats</span></p>
            <h2>Coffee and small talk</h2>
          </header>
          <ul className="hero-seats">
            {SAMPLE.map((p) => (
              <li key={p.id} className={p.speaks ? "speaks" : ""}>
                <span className="seat-face"><Avatar user={p} size={68} /></span>
                {p.name}
                <small>{p.from}</small>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="band">
        <h2>Talking right now</h2>
        {rooms && rooms.length > 0 ? (
          <div className="room-grid">{rooms.slice(0, 3).map((r) => <RoomCard key={r.slug} room={r} />)}</div>
        ) : (
          <p className="sub">{rooms ? "No rooms are open at the moment. Yours could be the first." : "Checking rooms…"}</p>
        )}
        <div><Link href="/rooms" className="btn"><Icon name="rooms" size={18} />See all rooms</Link></div>
      </section>

      <section className="band" id="how">
        <h2>How it works</h2>
        <ol className="steps">
          {STEPS.map(([t, d], i) => (
            <li key={t}><span>{i + 1}</span><h3>{t}</h3><p>{d}</p></li>
          ))}
        </ol>
      </section>

      <section className="band">
        <h2>Built for real conversation</h2>
        <dl className="features">
          {FEATURES.map(([t, d]) => (
            <div key={t}><dt>{t}</dt><dd>{d}</dd></div>
          ))}
        </dl>
      </section>

      <section className="band">
        <h2>Guides to speaking English</h2>
        <ul className="guide-links">
          {GUIDES.map(([slug, label]) => <li key={slug}><Link href={`/guides/${slug}`}>{label}</Link></li>)}
        </ul>
        <div><Link href="/guides" className="btn">See all guides</Link></div>
      </section>

      <section className="band narrow">
        <h2>Questions</h2>
        <div>
          {FAQ.map(([q, a]) => (
            <details key={q}><summary>{q}</summary><p>{a}</p></details>
          ))}
        </div>
      </section>

      <section className="band cta">
        <h2>Your next conversation is one click away.</h2>
        <Link href="/rooms" className="btn primary big">Find a room</Link>
      </section>

      <footer className="foot">
        <Logo />
        <LegalLinks />
        <p>© {new Date().getFullYear()} DunyaTalk</p>
      </footer>
    </div>
  );
}
