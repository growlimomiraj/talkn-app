"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Avatar, Icon, timeOf, type Message } from "./app";
import { ReportButton } from "./report";

export function ChatPanel(props: {
  messages: Message[];
  typing?: string;
  meId?: string;
  canDelete?: boolean;
  label?: string;
  where: string; // named in reports about a message
  onSend: (text: string) => void;
  onTyping?: () => void;
  onDelete?: (id: string) => void;
}) {
  const [text, setText] = useState("");
  const end = useRef<HTMLDivElement>(null);
  const lastTyping = useRef(0);
  useEffect(() => {
    // Scroll only the log itself, never the page around it.
    const log = end.current?.parentElement;
    if (log) log.scrollTop = log.scrollHeight;
  }, [props.messages.length]);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (!text.trim()) return;
    props.onSend(text);
    setText("");
  }
  return (
    <aside className="chat" aria-label={props.label || "Room chat"}>
      <div className="chat-log">
        {props.messages.length === 0 && <p className="hint pad">No messages yet. Say hello.</p>}
        {props.messages.map((m) => (
          <div key={m.id} className={`msg ${m.user.id === props.meId ? "mine" : ""}`}>
            <Avatar user={m.user} size={28} />
            <div>
              <p className="msg-head">
                {m.user.ai ? <b>{m.user.name} <span className="tag">AI</span></b> : <Link href={`/u/${m.user.id}`} target="_blank">{m.user.name}</Link>}
                <time>{timeOf(m.at)}</time>
                {props.canDelete && props.onDelete && (
                  <button className="link" onClick={() => props.onDelete!(m.id)}>Delete</button>
                )}
                {m.user.id !== props.meId && !m.user.ai && <ReportButton compact person={m.user} context={`${props.where} message: "${m.text}"`} />}
              </p>
              <p className="msg-text">{m.text}</p>
            </div>
          </div>
        ))}
        <div ref={end} />
      </div>
      <p className="typing" aria-live="polite">{props.typing ? `${props.typing} is typing…` : ""}</p>
      <form onSubmit={submit} className="chat-form">
        <input
          value={text}
          maxLength={500}
          placeholder="Write a message"
          aria-label="Message"
          onChange={(e) => {
            setText(e.target.value);
            if (props.onTyping && Date.now() - lastTyping.current > 1500) {
              lastTyping.current = Date.now();
              props.onTyping();
            }
          }}
        />
        <button className="btn primary icon-only" aria-label="Send"><Icon name="send" size={18} /></button>
      </form>
    </aside>
  );
}
