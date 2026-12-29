"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { api, Avatar, getSocket, Icon, Shell, timeAgo, timeOf, track, useApp, type DirectMessage, type Person, type Profile, type User } from "@/lib/app";
import { ReportButton } from "@/lib/report";

type Conversation = { peer: Person; last: DirectMessage | null; unread: number; canMessage: boolean };

export default function MessagesPage() {
  const { me, requireLogin } = useApp();
  const [list, setList] = useState<Conversation[] | null>(null);
  const [active, setActive] = useState<string | null>(null);

  // The open conversation lives in the address bar so links and refreshes work.
  useEffect(() => {
    const read = () => setActive(new URLSearchParams(window.location.search).get("u"));
    read();
    window.addEventListener("popstate", read);
    return () => window.removeEventListener("popstate", read);
  }, []);
  const open = (id: string | null) => {
    window.history.pushState(null, "", id ? `/messages?u=${id}` : "/messages");
    setActive(id);
  };

  useEffect(() => {
    if (!me) return;
    const load = () =>
      Promise.all([api<{ conversations: Conversation[] }>("/api/dm"), api<{ people: Person[] }>("/api/friends")])
        .then(([c, f]) => {
          const have = new Set(c.conversations.map((x) => x.peer.id));
          // Friends you have not written to yet are listed too, ready to start.
          setList([...c.conversations, ...f.people.filter((p) => !have.has(p.id)).map((peer) => ({ peer, last: null, unread: 0, canMessage: true }))]);
        })
        .catch(() => setList([]));
    load();
    const s = getSocket();
    s.on("dm:message", load);
    s.on("inbox", load);
    return () => {
      s.off("dm:message", load);
      s.off("inbox", load);
    };
  }, [me]);

  if (me === null) {
    return (
      <Shell>
        <div className="page-head"><div><h1>Messages</h1></div></div>
        <div className="empty-state">
          <h2>Log in to read your messages.</h2>
          <button className="btn primary" onClick={() => requireLogin()}>Log in</button>
        </div>
      </Shell>
    );
  }

  return (
    <Shell>
      <div className={`inbox ${active ? "thread-open" : ""}`}>
        <section className="inbox-list" aria-label="Conversations">
          <h1>Messages</h1>
          {list === null ? (
            <p className="sub pad">Loading…</p>
          ) : list.length === 0 ? (
            <div className="inbox-empty">
              <p><b>No conversations yet.</b></p>
              <p className="sub">Private messages open when you and another person follow each other.</p>
              <Link href="/people" className="btn primary small">Find people</Link>
            </div>
          ) : (
            <ul>
              {list.map((c) => (
                <li key={c.peer.id}>
                  <button className="convo" aria-current={active === c.peer.id ? "true" : undefined} onClick={() => open(c.peer.id)}>
                    <Avatar user={c.peer} size={46} online={c.peer.online} />
                    <span className="convo-main">
                      <b>{c.peer.name}</b>
                      <small className={c.unread ? "strong" : ""}>
                        {c.last ? `${c.last.from === me?.id ? "You: " : ""}${c.last.text}` : "You follow each other. Say hello."}
                      </small>
                    </span>
                    <span className="convo-side">
                      {c.last && <time>{timeAgo(c.last.at)}</time>}
                      {c.unread > 0 && <b className="dot static">{c.unread}</b>}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="thread" aria-label="Conversation">
          {active && me ? (
            <Thread key={active} peerId={active} me={me} onBack={() => open(null)} />
          ) : (
            <div className="thread-blank">
              <Icon name="chat" size={40} />
              <p><b>Pick a conversation</b></p>
              <p className="sub">Your private messages show up here.</p>
            </div>
          )}
        </section>
      </div>
    </Shell>
  );
}

function Thread({ peerId, me, onBack }: { peerId: string; me: User; onBack: () => void }) {
  const [peer, setPeer] = useState<Profile | null>(null);
  const [messages, setMessages] = useState<DirectMessage[]>([]);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [typing, setTyping] = useState(false);
  const log = useRef<HTMLDivElement>(null);
  const lastTyping = useRef(0);

  useEffect(() => {
    api<{ peer: Profile; messages: DirectMessage[] }>(`/api/dm/${peerId}`)
      .then((d) => {
        setPeer(d.peer);
        setMessages(d.messages);
      })
      .catch((e) => setError((e as Error).message));
  }, [peerId]);

  useEffect(() => {
    const s = getSocket();
    let timer: ReturnType<typeof setTimeout>;
    const onMessage = ({ message }: { message: DirectMessage }) => {
      const mine = message.from === me.id && message.to === peerId;
      const theirs = message.from === peerId && message.to === me.id;
      if (!mine && !theirs) return;
      setMessages((l) => (l.some((m) => m.id === message.id) ? l : [...l, message]));
      if (theirs) {
        setTyping(false);
        s.emit("dm:read", { from: peerId });
      }
    };
    const onRead = ({ by }: { by: string }) => by === peerId && setMessages((l) => l.map((m) => (m.read ? m : { ...m, read: true })));
    const onTyping = ({ from }: { from: string }) => {
      if (from !== peerId) return;
      setTyping(true);
      clearTimeout(timer);
      timer = setTimeout(() => setTyping(false), 2500);
    };
    s.on("dm:message", onMessage);
    s.on("dm:read", onRead);
    s.on("dm:typing", onTyping);
    return () => {
      clearTimeout(timer);
      s.off("dm:message", onMessage);
      s.off("dm:read", onRead);
      s.off("dm:typing", onTyping);
    };
  }, [peerId, me.id]);

  useEffect(() => {
    if (log.current) log.current.scrollTop = log.current.scrollHeight;
  }, [messages.length, typing]);

  function send(e: React.FormEvent) {
    e.preventDefault();
    const body = text.trim();
    if (!body) return;
    setText("");
    setError("");
    getSocket().emit("dm:send", { to: peerId, text: body }, (ack: { error?: string; message?: DirectMessage }) => {
      if (ack.error || !ack.message) {
        setError(ack.error || "Message could not be sent.");
        setText(body);
        return;
      }
      const sent = ack.message;
      track("send_private_message");
      setMessages((l) => (l.some((m) => m.id === sent.id) ? l : [...l, sent]));
    });
  }

  if (!peer) return <div className="thread-blank"><p className="sub">{error || "Loading…"}</p></div>;

  const lastMine = [...messages].reverse().find((m) => m.from === me.id);
  return (
    <>
      <header className="thread-head">
        <button className="icon-btn back" onClick={onBack} aria-label="Back to conversations"><Icon name="back" /></button>
        <Link href={`/u/${peer.id}`} className="person-id">
          <Avatar user={peer} size={40} online={peer.online} />
          <span>
            <b>{peer.name}</b>
            <small>{peer.room ? `In "${peer.room.name}"` : peer.online ? "Online" : peer.lastSeen ? `Last seen ${timeAgo(peer.lastSeen)}` : "Offline"}</small>
          </span>
        </Link>
        {peer.room && <Link href={`/rooms/${peer.room.slug}`} className="btn small">Join room</Link>}
        <ReportButton person={peer} context="In private messages" />
      </header>

      <div className="thread-log" ref={log}>
        {messages.length === 0 && <p className="hint center">This is the start of your conversation with {peer.name}.</p>}
        {messages.map((m, i) => {
          const mine = m.from === me.id;
          const newDay = i === 0 || new Date(messages[i - 1].at).toDateString() !== new Date(m.at).toDateString();
          return (
            <div key={m.id} className="bubble-wrap">
              {newDay && <p className="day">{new Date(m.at).toLocaleDateString([], { weekday: "long", month: "long", day: "numeric" })}</p>}
              <div className={`bubble ${mine ? "mine" : ""}`}>
                <p>{m.text}</p>
                <time>{timeOf(m.at)}{mine && m.id === lastMine?.id && m.read ? ", seen" : ""}</time>
              </div>
            </div>
          );
        })}
        {typing && <p className="hint">{peer.name} is typing…</p>}
      </div>

      {peer.canMessage ? (
        <form className="chat-form" onSubmit={send}>
          <input
            autoFocus
            value={text}
            maxLength={1000}
            placeholder={`Message ${peer.name}`}
            aria-label="Message"
            onChange={(e) => {
              setText(e.target.value);
              if (Date.now() - lastTyping.current > 1500) {
                lastTyping.current = Date.now();
                getSocket().emit("dm:typing", { to: peerId });
              }
            }}
          />
          <button className="btn primary icon-only" aria-label="Send"><Icon name="send" size={18} /></button>
        </form>
      ) : (
        <p className="thread-locked">
          <Icon name="lock" size={16} />
          {peer.blocked ? "You blocked this person." : "You can message each other once you both follow each other."}
          <Link className="link" href={`/u/${peer.id}`}>Open profile</Link>
        </p>
      )}
      {error && <p className="error pad" role="alert">{error}</p>}
    </>
  );
}
