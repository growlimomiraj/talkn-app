"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, Avatar, getSocket, LANGUAGES, LEVELS, Logo, Modal, useApp, type Message, type Participant, type Profile, type Room } from "@/lib/app";
import { ChatPanel } from "@/lib/chat";
import { Voice } from "@/lib/voice";

const REACTIONS = ["👍", "😂", "❤️", "👏", "🔥", "😮"];
type JoinAck = { error?: string; room?: Room; messages?: Message[]; peers?: string[] };

export default function RoomPage() {
  const { slug } = useParams<{ slug: string }>();
  const router = useRouter();
  const { me, requireLogin } = useApp();

  const [room, setRoom] = useState<Room | null>(null);
  const [gone, setGone] = useState("");
  const [joined, setJoined] = useState(false);
  const [joining, setJoining] = useState(false);
  const [notice, setNotice] = useState("");
  const [muted, setMuted] = useState(true);
  const [deaf, setDeaf] = useState(false);
  const [hand, setHand] = useState(false);
  const [speaking, setSpeaking] = useState<Set<string>>(new Set());
  const [messages, setMessages] = useState<Message[]>([]);
  const [typing, setTyping] = useState("");
  const [bursts, setBursts] = useState<{ key: number; userId: string; emoji: string }[]>([]);
  const [chatOpen, setChatOpen] = useState(true);
  const [unread, setUnread] = useState(0);
  const [selected, setSelected] = useState<Participant | null>(null);
  const [editing, setEditing] = useState(false);

  const voice = useRef<Voice | null>(null);
  const joinedRef = useRef(false);
  const chatOpenRef = useRef(true);
  useEffect(() => {
    chatOpenRef.current = chatOpen;
  }, [chatOpen]);
  const meId = me?.id;

  const flash = useCallback((text: string) => {
    setNotice(text);
    setTimeout(() => setNotice((n) => (n === text ? "" : n)), 4000);
  }, []);
  const markSpeaking = useCallback((userId: string, on: boolean) => {
    setSpeaking((prev) => {
      if (prev.has(userId) === on) return prev;
      const next = new Set(prev);
      if (on) next.add(userId);
      else next.delete(userId);
      return next;
    });
  }, []);

  const teardown = useCallback(() => {
    joinedRef.current = false;
    voice.current?.destroy();
    voice.current = null;
    setJoined(false);
    setSpeaking(new Set());
  }, []);

  const join = useCallback(async () => {
    if (!meId || joinedRef.current) return;
    setJoining(true);
    const s = getSocket();
    const { iceServers } = await api<{ iceServers: RTCIceServer[] }>("/api/config").catch(() => ({ iceServers: [] }));
    s.emit("room:join", { slug }, async (ack: JoinAck) => {
      setJoining(false);
      if (ack.error || !ack.room) {
        if (ack.error === "This room has ended.") setGone(ack.error);
        else flash(ack.error || "Could not join.");
        return;
      }
      voice.current?.destroy();
      const v = new Voice(s, iceServers, (on) => {
        s.emit("room:speaking", { speaking: on });
        markSpeaking(meId, on);
      });
      voice.current = v;
      joinedRef.current = true;
      setRoom(ack.room);
      setMessages(ack.messages || []);
      setJoined(true);
      setMuted(true);
      setHand(false);
      // Connect to everyone straight away so listening never waits on the mic
      // prompt; the microphone track is attached to the calls when it arrives.
      for (const id of ack.peers || []) v.call(id).catch(() => {});
      const ok = await v.enableMic();
      if (!ok) flash("Microphone is blocked, so you are listening only. Allow the mic in your browser to speak.");
    });
  }, [slug, meId, flash, markSpeaking]);

  // After logging in from this page, run the join that knows the new user.
  const joinRef = useRef(join);
  useEffect(() => {
    joinRef.current = join;
  }, [join]);

  // Room preview, and auto-join when arriving from the lobby.
  useEffect(() => {
    api<{ room: Room }>(`/api/rooms/${slug}`)
      .then((d) => setRoom((r) => r || d.room))
      .catch((e) => setGone((e as Error).message));
  }, [slug]);
  useEffect(() => {
    if (meId && new URLSearchParams(window.location.search).has("join")) {
      window.history.replaceState(null, "", window.location.pathname);
      join();
    }
  }, [meId, join]);

  useEffect(() => {
    const s = getSocket();
    const onState = (r: Room) => {
      if (r.slug !== slug) return;
      setRoom(r);
      voice.current?.sync(r.participants.map((p) => p.id));
      const mine = r.participants.find((p) => p.id === meId);
      if (mine) setHand(mine.hand);
      setSpeaking((prev) => {
        const live = new Set(r.participants.filter((p) => !p.muted).map((p) => p.id));
        const next = new Set([...prev].filter((id) => live.has(id)));
        return next.size === prev.size ? prev : next;
      });
    };
    const onSpeaking = (e: { userId: string; speaking: boolean }) => markSpeaking(e.userId, e.speaking);
    const onChat = (m: Message) => {
      setMessages((list) => [...list.slice(-199), m]);
      if (!chatOpenRef.current) setUnread((n) => n + 1);
    };
    const onDeleted = ({ id }: { id: string }) => setMessages((list) => list.filter((m) => m.id !== id));
    let typingTimer: ReturnType<typeof setTimeout>;
    const onTyping = ({ name }: { name: string }) => {
      setTyping(name);
      clearTimeout(typingTimer);
      typingTimer = setTimeout(() => setTyping(""), 2500);
    };
    const onReaction = (e: { userId: string; emoji: string }) => {
      const key = Date.now() + Math.random();
      setBursts((b) => [...b, { key, ...e }]);
      setTimeout(() => setBursts((b) => b.filter((x) => x.key !== key)), 2200);
    };
    const onForceMute = () => {
      voice.current?.setMuted(true);
      setMuted(true);
      flash("The host muted you.");
    };
    const onClosed = ({ reason }: { reason: string }) => {
      teardown();
      flash(reason);
    };
    const onSignal = ({ from, data }: { from: string; data: object }) => voice.current?.onSignal(from, data as Parameters<Voice["onSignal"]>[1]);
    const onReconnect = () => {
      // The server dropped us when the connection broke; go back in.
      if (joinedRef.current) {
        joinedRef.current = false;
        join();
      }
    };
    s.on("room:state", onState);
    s.on("room:speaking", onSpeaking);
    s.on("room:chat", onChat);
    s.on("room:chat:deleted", onDeleted);
    s.on("room:typing", onTyping);
    s.on("room:reaction", onReaction);
    s.on("room:force-mute", onForceMute);
    s.on("room:closed", onClosed);
    s.on("room:notice", flash);
    s.on("rtc:signal", onSignal);
    s.on("connect", onReconnect);
    return () => {
      s.off("room:state", onState);
      s.off("room:speaking", onSpeaking);
      s.off("room:chat", onChat);
      s.off("room:chat:deleted", onDeleted);
      s.off("room:typing", onTyping);
      s.off("room:reaction", onReaction);
      s.off("room:force-mute", onForceMute);
      s.off("room:closed", onClosed);
      s.off("room:notice", flash);
      s.off("rtc:signal", onSignal);
      s.off("connect", onReconnect);
    };
  }, [slug, meId, join, teardown, flash, markSpeaking]);

  // Leave when navigating away.
  useEffect(
    () => () => {
      if (joinedRef.current) getSocket().emit("room:leave");
      voice.current?.destroy();
      voice.current = null;
      joinedRef.current = false;
    },
    [],
  );

  async function toggleMic() {
    const v = voice.current;
    if (!v) return;
    if (muted && !v.hasMic && !(await v.enableMic())) {
      flash("Microphone is blocked. Allow it in your browser's site settings, then try again.");
      return;
    }
    const next = !muted;
    v.setMuted(next);
    setMuted(next);
    getSocket().emit("room:mute", { muted: next });
  }
  function leave() {
    getSocket().emit("room:leave");
    teardown();
    router.push("/rooms");
  }

  if (gone) {
    return (
      <div className="center-screen">
        <h1>This room has ended.</h1>
        <p className="sub">Rooms close a minute after the last person leaves.</p>
        <Link href="/rooms" className="btn primary">Browse live rooms</Link>
      </div>
    );
  }
  if (!room) return <div className="center-screen"><p className="sub">Loading room…</p></div>;

  const isHost = room.ownerId === meId;
  const people = [...room.participants].sort((a, b) => Number(b.id === room.ownerId) - Number(a.id === room.ownerId) || a.joinedAt - b.joinedAt);

  if (!joined) {
    return (
      <div className="center-screen">
        <Logo />
        <div className="prejoin">
          <p className="meta">{room.language} · {room.level}</p>
          <h1>{room.name}</h1>
          {room.topic && <p className="sub">{room.topic}</p>}
          <ul className="faces">
            {people.map((p) => (
              <li key={p.id}><Avatar user={p} size={48} /><span>{p.name}</span></li>
            ))}
            {people.length === 0 && <li className="empty">Nobody is here yet.</li>}
          </ul>
          <p className="hint">You join muted. Your browser will ask for the microphone so you can speak when you are ready.</p>
          {notice && <p className="error" role="alert">{notice}</p>}
          <div className="row center">
            <Link href="/rooms" className="btn ghost">Back</Link>
            <button className="btn primary" disabled={joining || me === undefined} onClick={() => requireLogin(() => joinRef.current()) && join()}>
              {joining ? "Joining…" : me ? "Join room" : "Log in to join"}
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className={`room ${chatOpen ? "with-chat" : ""}`}>
      <header className="room-head">
        <div>
          <h1>{room.name}</h1>
          <p className="meta">
            {room.language} · {room.level} · {people.length} / {room.max}
            {room.topic && <> · {room.topic}</>}
          </p>
        </div>
        <div className="head-actions">
          {isHost && <button className="btn small" onClick={() => setEditing(true)}>Room settings</button>}
          <button className="btn small" onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => flash("Invite link copied."))}>
            Copy invite link
          </button>
        </div>
      </header>

      <section className="stage" aria-label="People in this room">
        {people.map((p) => {
          const talking = speaking.has(p.id) && !p.muted;
          return (
            <button key={p.id} className={`seat ${talking ? "talking" : ""}`} onClick={() => setSelected(p)} aria-label={`${p.name}${p.muted ? ", muted" : ""}${talking ? ", speaking" : ""}`}>
              <span className="seat-face">
                <Avatar user={p} size={84} />
                {bursts.filter((b) => b.userId === p.id).map((b) => <span key={b.key} className="burst">{b.emoji}</span>)}
                {p.hand && <span className="badge hand" title="Hand raised">✋</span>}
                <span className={`badge mic ${p.muted ? "off" : ""}`} aria-hidden>{p.muted ? "🔇" : "🎤"}</span>
              </span>
              <span className="seat-name">
                {p.name}
                {p.id === meId && " (you)"}
              </span>
              {p.id === room.ownerId && <span className="tag">Host</span>}
            </button>
          );
        })}
      </section>

      {notice && <div className="toast" role="status">{notice}</div>}

      <footer className="controls">
        <button className={`ctl ${muted ? "" : "on"}`} onClick={toggleMic} aria-pressed={!muted}>
          <span aria-hidden>{muted ? "🔇" : "🎤"}</span>{muted ? "Unmute" : "Mute"}
        </button>
        <button className={`ctl ${deaf ? "warn" : ""}`} aria-pressed={deaf} onClick={() => { voice.current?.setDeafened(!deaf); setDeaf(!deaf); }}>
          <span aria-hidden>{deaf ? "🔈" : "🔊"}</span>{deaf ? "Sound off" : "Sound on"}
        </button>
        <button className={`ctl ${hand ? "on" : ""}`} aria-pressed={hand} onClick={() => { getSocket().emit("room:hand", { raised: !hand }); setHand(!hand); }}>
          <span aria-hidden>✋</span>{hand ? "Lower hand" : "Raise hand"}
        </button>
        <div className="reactions" role="group" aria-label="Send a reaction">
          {REACTIONS.map((e) => (
            <button key={e} onClick={() => getSocket().emit("room:reaction", { emoji: e })} aria-label={`React ${e}`}>{e}</button>
          ))}
        </div>
        <button className="ctl" aria-pressed={chatOpen} onClick={() => { setChatOpen(!chatOpen); setUnread(0); }}>
          <span aria-hidden>💬</span>Chat{unread > 0 && <b className="dot">{unread}</b>}
        </button>
        <button className="ctl danger" onClick={leave}><span aria-hidden>🚪</span>Leave</button>
      </footer>

      {chatOpen && (
        <ChatPanel
          messages={messages}
          typing={typing}
          meId={meId}
          canDelete={isHost}
          onSend={(text) => getSocket().emit("room:chat", { text })}
          onTyping={() => getSocket().emit("room:typing")}
          onDelete={(id) => getSocket().emit("host:delete-message", { id })}
        />
      )}

      {selected && (
        <PersonModal
          person={people.find((p) => p.id === selected.id) || selected}
          isHost={isHost}
          isSelf={selected.id === meId}
          isOwner={selected.id === room.ownerId}
          onClose={() => setSelected(null)}
        />
      )}
      {editing && <SettingsModal room={room} onClose={() => setEditing(false)} />}
    </div>
  );
}

function PersonModal({ person, isHost, isSelf, isOwner, onClose }: { person: Participant; isHost: boolean; isSelf: boolean; isOwner: boolean; onClose: () => void }) {
  const [profile, setProfile] = useState<Profile | null>(null);
  useEffect(() => {
    api<{ profile: Profile }>(`/api/users/${person.id}`).then((d) => setProfile(d.profile)).catch(() => {});
  }, [person.id]);
  const s = getSocket();
  const act = (event: string) => {
    s.emit(event, { userId: person.id });
    onClose();
  };
  return (
    <Modal title={person.name} onClose={onClose}>
      <div className="person">
        <Avatar user={person} size={72} />
        <div>
          <p className="meta">{[profile?.country, profile ? `${profile.followers} followers` : ""].filter(Boolean).join(" · ") || " "}</p>
          {profile?.bio && <p>{profile.bio}</p>}
        </div>
      </div>
      <div className="row wrap">
        {!isSelf && profile && (
          <button
            className={`btn ${profile.isFollowing ? "" : "primary"}`}
            onClick={() => api<{ profile: Profile }>(`/api/users/${person.id}/follow`, { method: "POST" }).then((d) => setProfile(d.profile)).catch(() => {})}
          >
            {profile.isFollowing ? "Following" : "Follow"}
          </button>
        )}
        <Link className="btn" href={`/u/${person.id}`} target="_blank">View profile</Link>
        {isHost && !isSelf && (
          <>
            {!person.muted && <button className="btn" onClick={() => act("host:mute")}>Mute</button>}
            <button className="btn" onClick={() => act("host:transfer")}>Make host</button>
            {!isOwner && <button className="btn danger" onClick={() => act("host:kick")}>Remove from room</button>}
          </>
        )}
      </div>
    </Modal>
  );
}

function SettingsModal({ room, onClose }: { room: Room; onClose: () => void }) {
  const [form, setForm] = useState({ name: room.name, topic: room.topic, language: room.language, level: room.level, max: room.max });
  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));
  return (
    <Modal title="Room settings" onClose={onClose}>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault();
          getSocket().emit("host:update", form);
          onClose();
        }}
      >
        <label>Room name<input value={form.name} maxLength={60} onChange={(e) => set("name", e.target.value)} required /></label>
        <label>Topic<input value={form.topic} maxLength={120} onChange={(e) => set("topic", e.target.value)} /></label>
        <div className="row">
          <label>Language
            <select value={form.language} onChange={(e) => set("language", e.target.value)}>{LANGUAGES.map((l) => <option key={l}>{l}</option>)}</select>
          </label>
          <label>Level
            <select value={form.level} onChange={(e) => set("level", e.target.value)}>{LEVELS.map((l) => <option key={l}>{l}</option>)}</select>
          </label>
          <label>Seats<input type="number" min={2} max={25} value={form.max} onChange={(e) => set("max", Number(e.target.value))} /></label>
        </div>
        <button className="btn primary">Save</button>
      </form>
    </Modal>
  );
}
