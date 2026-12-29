"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, Avatar, getSocket, Icon, LANGUAGES, LEVELS, MAX_SEATS, Modal, track, useApp, type Room } from "./app";

/** Live list of rooms, kept current over the socket. */
export function useLiveRooms() {
  const [rooms, setRooms] = useState<Room[] | null>(null);
  useEffect(() => {
    const s = getSocket();
    const sub = () => s.emit("lobby:subscribe");
    s.on("lobby:rooms", setRooms);
    s.on("connect", sub);
    sub();
    return () => {
      s.emit("lobby:unsubscribe");
      s.off("lobby:rooms", setRooms);
      s.off("connect", sub);
    };
  }, []);
  return rooms;
}

export function RoomCard({ room }: { room: Room }) {
  const router = useRouter();
  const { requireLogin } = useApp();
  const full = room.participants.length >= room.max;
  const go = () => router.push(`/rooms/${room.slug}?join=1`);
  const talking = room.participants.some((p) => p.speaking && !p.muted);
  const extra = room.participants.length - 6;
  return (
    <article className={`room-card ${talking ? "talking" : ""}`}>
      <header>
        <p className="chips">
          <span className="chip accent">{room.language}</span>
          <span className="chip">{room.level}</span>
          {room.locked && <span className="chip"><Icon name="lock" size={14} />Locked</span>}
        </p>
        <h3>{room.name}</h3>
        {room.topic && <p className="topic">{room.topic}</p>}
      </header>
      <ul className="faces" aria-label="People in this room">
        {room.participants.slice(0, 6).map((p) => (
          <li key={p.id} title={p.name} className={p.id === room.ownerId ? "host" : ""}>
            <Avatar user={p} size={46} />
            <span>{p.name}</span>
          </li>
        ))}
        {extra > 0 && <li className="more"><span className="avatar more-count">+{extra}</span><span>more</span></li>}
        {room.participants.length === 0 && <li className="empty">Nobody yet. Be the first.</li>}
      </ul>
      <footer>
        <span className="count">
          <Icon name="people" size={16} />
          {room.participants.length} of {room.max}
        </span>
        <button className="btn primary small" disabled={full || room.locked} onClick={() => requireLogin(go) && go()}>
          {room.locked ? "Locked" : full ? "Full" : "Join room"}
        </button>
      </footer>
    </article>
  );
}

export function CreateRoomModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", topic: "", language: "English", level: "Any level", max: 10 });
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const set = (k: string, v: string | number) => setForm((f) => ({ ...f, [k]: v }));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const d = await api<{ room: Room }>("/api/rooms", { method: "POST", body: form });
      track("create_room", { language: d.room.language, level: d.room.level });
      router.push(`/rooms/${d.room.slug}?join=1`);
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Modal title="Start a room" onClose={onClose}>
      <form onSubmit={submit} className="form">
        <label>
          Room name
          <input autoFocus value={form.name} onChange={(e) => set("name", e.target.value)} maxLength={60} placeholder="Morning small talk" />
        </label>
        <label>
          Topic <small>(optional)</small>
          <input value={form.topic} onChange={(e) => set("topic", e.target.value)} maxLength={120} placeholder="What will you talk about?" />
        </label>
        <div className="row">
          <label>
            Language
            <select value={form.language} onChange={(e) => set("language", e.target.value)}>
              {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label>
            Level
            <select value={form.level} onChange={(e) => set("level", e.target.value)}>
              {LEVELS.map((l) => <option key={l}>{l}</option>)}
            </select>
          </label>
          <label>
            Seats
            <input type="number" min={2} max={MAX_SEATS} value={form.max} onChange={(e) => set("max", Number(e.target.value))} />
          </label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>Open the room</button>
      </form>
    </Modal>
  );
}
