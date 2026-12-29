"use client";

import { useEffect, useState } from "react";
import { getSocket, Shell, useApp, type Message } from "@/lib/app";
import { ChatPanel } from "@/lib/chat";

export default function GlobalChatPage() {
  const { me, requireLogin } = useApp();
  const [messages, setMessages] = useState<Message[]>([]);
  const [online, setOnline] = useState(0);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    const s = getSocket();
    const sub = () => s.emit("global:subscribe", null, (d: { messages: Message[] }) => setMessages(d.messages));
    const onMessage = (m: Message) => setMessages((list) => [...list.slice(-199), m]);
    const onNotice = (t: string) => {
      setNotice(t);
      setTimeout(() => setNotice(""), 3000);
    };
    s.on("global:message", onMessage);
    s.on("global:online", setOnline);
    s.on("global:notice", onNotice);
    s.on("connect", sub);
    sub();
    return () => {
      s.emit("global:unsubscribe");
      s.off("global:message", onMessage);
      s.off("global:online", setOnline);
      s.off("global:notice", onNotice);
      s.off("connect", sub);
    };
  }, []);

  const send = (text: string) => {
    const go = () => getSocket().emit("global:send", { text });
    if (requireLogin(go)) go();
  };

  return (
    <Shell>
      <div className="page-head">
        <div>
          <h1>Lounge</h1>
          <p className="sub">{online} {online === 1 ? "person" : "people"} here now. An open chat for everyone: find someone to talk to, then open a room.</p>
        </div>
      </div>
      {notice && <p className="error" role="status">{notice}</p>}
      <div className="global-chat">
        <ChatPanel label="Lounge chat" messages={messages} meId={me?.id} onSend={send} />
      </div>
    </Shell>
  );
}
