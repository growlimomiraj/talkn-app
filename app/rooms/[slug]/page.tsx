"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { api, Avatar, FollowButton, getSocket, Icon, LANGUAGES, LEVELS, Logo, MAX_SEATS, Modal, PersonRow, track, useApp, type Message, type Participant, type Person, type Profile, type Room } from "@/lib/app";
import { ChatPanel } from "@/lib/chat";
import { ReportButton } from "@/lib/report";
import { Voice } from "@/lib/voice";
import { sayAloud, startListening, stopListening, stopTalking, unlockVoice } from "@/lib/speech";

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
  // On a phone the chat starts closed so the people in the room get the screen.
  const [chatOpen, setChatOpen] = useState(() => typeof window === "undefined" || window.innerWidth > 900);
  const [unread, setUnread] = useState(0);
  const [selected, setSelected] = useState<Participant | null>(null);
  const [editing, setEditing] = useState(false);
  const [inviting, setInviting] = useState(false);
  const [listening, setListening] = useState(false);
  const deafRef = useRef(false);
  const askRef = useRef<string | true>(true); // which AI partner the spoken words are for
  const languageRef = useRef("English");
  useEffect(() => {
    languageRef.current = room?.language || "English";
  }, [room?.language]);

  const voice = useRef<Voice | null>(null);
  const joinedRef = useRef(false);
  const chatOpenRef = useRef(true);
  useEffect(() => {
    chatOpenRef.current = chatOpen;
  }, [chatOpen]);
  const meId = me?.id;
  const bots = room?.bots || [];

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
    stopTalking();
    stopListening();
    setListening(false);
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
      track("join_room", { language: ack.room.language, level: ack.room.level, people: ack.room.participants.length });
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

  // The first tap or key press on the page lets the AI partners' voices play.
  useEffect(() => {
    const events = ["click", "keydown"] as const;
    const unlock = () => {
      unlockVoice();
      events.forEach((e) => document.removeEventListener(e, unlock));
    };
    events.forEach((e) => document.addEventListener(e, unlock));
    return () => events.forEach((e) => document.removeEventListener(e, unlock));
  }, []);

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
        const live = new Set([...r.participants.filter((p) => !p.muted), ...(r.bots || [])].map((p) => p.id));
        const next = new Set([...prev].filter((id) => live.has(id)));
        return next.size === prev.size ? prev : next;
      });
    };
    const onSpeaking = (e: { userId: string; speaking: boolean }) => markSpeaking(e.userId, e.speaking);
    const onChat = (m: Message) => {
      setMessages((list) => [...list.slice(-199), m]);
      if (!chatOpenRef.current) setUnread((n) => n + 1);
      // The AI partners have no microphone: each listener's own device reads their words aloud.
      if (m.user.ai && joinedRef.current && !deafRef.current) {
        sayAloud(m.text, languageRef.current, m.user.id, {
          onTalking: (on) => markSpeaking(m.user.id, on),
          onSilent: () => flash(`This device could not play ${m.user.name}'s voice. You can read the answer in the chat.`),
        });
      }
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
      stopTalking();
      stopListening();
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
  /**
   * Talk with the AI partners by voice. It stays on until pressed again, so a conversation
   * needs one press. Tapping a partner's seat turns it on and addresses her.
   */
  function askAi(botId?: string) {
    if (listening && !botId) {
      stopListening();
      setListening(false);
      return;
    }
    askRef.current = botId || true;
    if (listening) return flash(`Go ahead, ${bots.find((b) => b.id === botId)?.name} is listening.`);
    const started = startListening(languageRef.current, {
      onText: (text) => getSocket().emit("room:chat", { text, ai: askRef.current }),
      onStop: (problem) => {
        setListening(false);
        if (problem) flash(problem);
      },
    });
    if (started) {
      setListening(true);
      track("ask_ai");
      flash("The AI partners are listening. Speak, and press AI again to stop.");
    } else {
      setChatOpen(true);
      flash("Type your message to Maya or Lily in the chat. Speaking to them works in Chrome and Edge.");
    }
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
          <p className="chips"><span className="chip accent">{room.language}</span><span className="chip">{room.level}</span>{room.locked && <span className="chip"><Icon name="lock" size={14} />Locked</span>}</p>
          <h1>{room.name}</h1>
          {room.topic && <p className="sub">{room.topic}</p>}
          <ul className="faces">
            {people.map((p) => (
              <li key={p.id}><Avatar user={p} size={48} /><span>{p.name}</span></li>
            ))}
            {bots.map((b) => (
              <li key={b.id}><Avatar user={b} size={48} /><span>{b.name} (AI)</span></li>
            ))}
            {people.length === 0 && bots.length === 0 && <li className="empty">Nobody is here yet.</li>}
          </ul>
          <p className="hint">You join muted. Your browser will ask for the microphone so you can speak when you are ready.</p>
          {notice && <p className="error" role="alert">{notice}</p>}
          <div className="row center">
            <Link href="/rooms" className="btn ghost">Back to rooms</Link>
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
          <p className="chips">
            <span className="chip accent">{room.language}</span>
            <span className="chip">{room.level}</span>
            <span className="chip">{people.length} of {room.max} seats</span>
            {room.locked && <span className="chip"><Icon name="lock" size={14} />Locked</span>}
          </p>
          {room.topic && <p className="meta">{room.topic}</p>}
        </div>
        <div className="head-actions">
          {isHost && <button className="btn small" onClick={() => setEditing(true)}><Icon name="sliders" size={16} />Settings</button>}
          <button className="btn small" onClick={() => setInviting(true)}><Icon name="invite" size={16} />Invite</button>
        </div>
      </header>

      <section className="stage" aria-label="People in this room">
        {people.map((p) => {
          const talking = speaking.has(p.id) && !p.muted;
          return (
            <button key={p.id} className={`seat ${talking ? "talking" : ""}`} onClick={() => setSelected(p)} aria-label={`${p.name}${p.muted ? ", muted" : ""}${talking ? ", speaking" : ""}`}>
              <span className="seat-face">
                <Avatar user={p} size={92} />
                {bursts.filter((b) => b.userId === p.id).map((b) => <span key={b.key} className="burst">{b.emoji}</span>)}
                {p.hand && <span className="badge hand" title="Hand raised">✋</span>}
                <span className={`badge mic ${p.muted ? "off" : ""}`} aria-hidden><Icon name={p.muted ? "micOff" : "mic"} size={15} /></span>
              </span>
              <span className="seat-name">
                {p.name}
                {p.id === meId && " (you)"}
              </span>
              {p.id === room.ownerId && <span className="tag">Host</span>}
            </button>
          );
        })}
        {bots.map((b) => (
          <button key={b.id} className={`seat ${speaking.has(b.id) ? "talking" : ""}`} onClick={() => askAi(b.id)} aria-label={`${b.name}, AI practice partner. Talk to ${b.name}`}>
            <span className="seat-face"><Avatar user={b} size={92} /></span>
            <span className="seat-name">{b.name}</span>
            <span className="tag">AI partner</span>
          </button>
        ))}
      </section>

      {notice && <div className="toast" role="status">{notice}</div>}

      <footer className="controls">
        <button className={`ctl ${muted ? "" : "on"}`} onClick={toggleMic} aria-pressed={!muted}>
          <Icon name={muted ? "micOff" : "mic"} /><span>{muted ? "Unmute" : "Mute"}</span>
        </button>
        <button className={`ctl ${deaf ? "warn" : ""}`} aria-pressed={deaf} onClick={() => { voice.current?.setDeafened(!deaf); deafRef.current = !deaf; if (!deaf) stopTalking(); setDeaf(!deaf); }}>
          <Icon name={deaf ? "soundOff" : "sound"} /><span>{deaf ? "Sound off" : "Sound on"}</span>
        </button>
        <button className={`ctl ${hand ? "on" : ""}`} aria-pressed={hand} onClick={() => { getSocket().emit("room:hand", { raised: !hand }); setHand(!hand); }}>
          <b aria-hidden>✋</b><span>{hand ? "Lower hand" : "Raise hand"}</span>
        </button>
        {bots.length > 0 && (
          <button className={`ctl ${listening ? "on" : ""}`} onClick={() => askAi()} aria-pressed={listening}>
            <b aria-hidden>AI</b><span>{listening ? "AI is listening" : "Talk to AI"}</span>
          </button>
        )}
        <div className="reactions" role="group" aria-label="Send a reaction">
          {REACTIONS.map((e) => (
            <button key={e} onClick={() => getSocket().emit("room:reaction", { emoji: e })} aria-label={`React ${e}`}>{e}</button>
          ))}
        </div>
        <button className="ctl" aria-pressed={chatOpen} onClick={() => { setChatOpen(!chatOpen); setUnread(0); }}>
          <Icon name="chat" /><span>Chat</span>{unread > 0 && <b className="dot">{unread}</b>}
        </button>
        <button className="ctl danger" onClick={leave}><Icon name="leave" /><span>Leave</span></button>
      </footer>

      {chatOpen && (
        <ChatPanel
          messages={messages}
          typing={typing}
          meId={meId}
          canDelete={isHost}
          where="Room chat"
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
          roomName={room.name}
          onClose={() => setSelected(null)}
        />
      )}
      {editing && <SettingsModal room={room} onClose={() => setEditing(false)} />}
      {inviting && <InviteModal room={room} onClose={() => setInviting(false)} flash={flash} />}
    </div>
  );
}

function PersonModal({ person, isHost, isSelf, isOwner, roomName, onClose }: { person: Participant; isHost: boolean; isSelf: boolean; isOwner: boolean; roomName: string; onClose: () => void }) {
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
          <p className="meta">{[profile?.country, profile?.native && `Speaks ${profile.native}`, profile?.learning && `Learning ${profile.learning}`, profile ? `${profile.followers} followers` : ""].filter(Boolean).join(", ") || " "}</p>
          {!isSelf && profile && !profile.canMessage && <p className="hint">{profile.followsMe ? "Follows you. Follow back to message each other." : "Follow each other to message privately."}</p>}
          {profile?.bio && <p>{profile.bio}</p>}
        </div>
      </div>
      <div className="row wrap">
        {!isSelf && profile && <FollowButton person={profile} onChange={setProfile} />}
        {!isSelf && profile?.canMessage && <Link className="btn" href={`/messages?u=${person.id}`} target="_blank"><Icon name="chat" size={18} />Message</Link>}
        <Link className="btn" href={`/u/${person.id}`} target="_blank">View profile</Link>
        {isHost && !isSelf && (
          <>
            {!person.muted && <button className="btn" onClick={() => act("host:mute")}>Mute</button>}
            <button className="btn" onClick={() => act("host:transfer")}>Make host</button>
            {!isOwner && <button className="btn danger" onClick={() => act("host:kick")}>Remove from room</button>}
          </>
        )}
        {!isSelf && <ReportButton person={person} context={`In the room "${roomName}"`} />}
      </div>
    </Modal>
  );
}

function SettingsModal({ room, onClose }: { room: Room; onClose: () => void }) {
  const [form, setForm] = useState({ name: room.name, topic: room.topic, language: room.language, level: room.level, max: room.max, locked: room.locked, ai: room.ai !== false });
  const set = (k: string, v: string | number | boolean) => setForm((f) => ({ ...f, [k]: v }));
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
          <label>Seats<input type="number" min={2} max={MAX_SEATS} value={form.max} onChange={(e) => set("max", Number(e.target.value))} /></label>
        </div>
        <label className="check">
          <input type="checkbox" checked={form.locked} onChange={(e) => set("locked", e.target.checked)} />
          <span>Lock the room<small>Nobody new can join until you unlock it.</small></span>
        </label>
        {room.ai != null && (
          <label className="check">
            <input type="checkbox" checked={form.ai} onChange={(e) => set("ai", e.target.checked)} />
            <span>AI practice partners<small>Maya and Lily answer when someone talks to them.</small></span>
          </label>
        )}
        <button className="btn primary">Save settings</button>
      </form>
    </Modal>
  );
}

function InviteModal({ room, onClose, flash }: { room: Room; onClose: () => void; flash: (t: string) => void }) {
  const [friends, setFriends] = useState<Person[] | null>(null);
  const [sent, setSent] = useState<Set<string>>(new Set());
  useEffect(() => {
    api<{ people: Person[] }>("/api/friends").then((d) => setFriends(d.people)).catch(() => setFriends([]));
  }, []);
  const here = new Set(room.participants.map((p) => p.id));
  const invite = (p: Person) =>
    getSocket().emit("room:invite", { userId: p.id }, (ack: { error?: string }) => {
      if (ack.error) return flash(ack.error);
      track("invite_friend");
      setSent((s) => new Set(s).add(p.id));
    });
  const list = (friends || []).filter((p) => !here.has(p.id));
  return (
    <Modal title="Invite people" onClose={onClose}>
      <button className="btn" onClick={() => navigator.clipboard?.writeText(window.location.href).then(() => flash("Invite link copied."))}>
        <Icon name="link" size={18} />Copy invite link
      </button>
      <h3>Your friends</h3>
      {friends === null ? (
        <p className="sub">Loading…</p>
      ) : list.length === 0 ? (
        <p className="sub">{friends.length ? "All your friends are already here." : "Friends are people you follow who follow you back. They will be listed here."}</p>
      ) : (
        <ul className="person-list plain">
          {list.map((p) => (
            <PersonRow key={p.id} person={p}>
              <button className="btn small primary" disabled={sent.has(p.id)} onClick={() => invite(p)}>{sent.has(p.id) ? "Invited" : "Invite"}</button>
            </PersonRow>
          ))}
        </ul>
      )}
    </Modal>
  );
}
