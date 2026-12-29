"use client";

import Link from "next/link";
import { Logo, useApp } from "@/lib/app";
import { RoomCard, useLiveRooms } from "@/lib/rooms";

const STEPS = [
  ["Choose a room", "Each room shows its language, level, topic and who is inside before you step in."],
  ["Listen for a bit", "You always arrive muted. Stay quiet for as long as you like and get a feel for the conversation."],
  ["Join the talk", "Unmute, raise your hand or drop a message in the chat. Nobody minds mistakes here."],
];
const FEATURES = [
  ["Voice that just works", "Real-time audio straight in the browser on phone or desktop. Nothing to install."],
  ["See who is speaking", "A ring lights up around whoever is talking, so you can follow a busy room."],
  ["Hosts keep order", "Room hosts can mute, remove people, hand the room over and tidy the chat."],
  ["Chat alongside", "Every room has its own text chat, plus a global chat to find people before you talk."],
  ["Follow good partners", "Found someone easy to talk with? Follow them and see when they are in a room."],
  ["Free to use", "Opening and joining rooms costs nothing. Start as a guest in a few seconds."],
];
const FAQ = [
  ["What is DunyaTalk?", "DunyaTalk is a place to practise speaking a language out loud with real people, in small live voice rooms."],
  ["Do I need an account?", "No. Pick a display name and you are in. Create an account later if you want to keep your name and followers."],
  ["Do I have to speak?", "No. You join muted and can simply listen. Speak when you feel ready."],
  ["Can I start my own room?", "Yes. Choose a name, language, level and number of seats, then share the invite link."],
  ["What do I need?", "A modern browser and a microphone. Headphones help avoid echo."],
];

export default function Home() {
  const rooms = useLiveRooms();
  const { me, requireLogin } = useApp();
  return (
    <div className="landing">
      <header className="top">
        <Logo />
        <nav>
          <Link href="/rooms">Rooms</Link>
          <Link href="/chat">Global chat</Link>
          {me ? <Link className="btn small" href={`/u/${me.id}`}>{me.name}</Link> : <button className="btn small" onClick={() => requireLogin()}>Log in</button>}
        </nav>
      </header>

      <section className="hero">
        <p className="eyebrow">Live voice rooms</p>
        <h1>Speak it out loud, with people who are learning too.</h1>
        <p className="lead">DunyaTalk is free speaking practice in small live rooms. Step in muted, listen for a while, and talk when you are ready.</p>
        <div className="row center">
          <Link href="/rooms" className="btn primary big">Find a room</Link>
          <a href="#how" className="btn ghost big">How it works</a>
        </div>
      </section>

      <section className="band">
        <h2>Talking right now</h2>
        {rooms && rooms.length > 0 ? (
          <div className="room-grid">{rooms.slice(0, 3).map((r) => <RoomCard key={r.slug} room={r} />)}</div>
        ) : (
          <p className="sub">{rooms ? "No rooms are open at the moment. Yours could be the first." : "Checking rooms…"}</p>
        )}
        <Link href="/rooms" className="link">See all rooms →</Link>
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

      <section className="band narrow">
        <h2>Questions</h2>
        {FAQ.map(([q, a]) => (
          <details key={q}><summary>{q}</summary><p>{a}</p></details>
        ))}
      </section>

      <section className="band cta">
        <h2>Your next conversation is a click away.</h2>
        <Link href="/rooms" className="btn primary big">Find a room</Link>
      </section>

      <footer className="foot">
        <Logo />
        <p>© {new Date().getFullYear()} DunyaTalk</p>
      </footer>
    </div>
  );
}
