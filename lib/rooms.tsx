"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, Avatar, getSocket, LANGUAGES, LEVELS, Modal, useApp, type Room } from "./app";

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
  return (
    <article className="room-card">
      <header>
        <h3>{room.name}</h3>
        <p className="meta">
          {room.language} · {room.level}
        </p>
        {room.topic && <p className="topic">{room.topic}</p>}
      </header>
      <ul className="faces" aria-label="People in this room">
        {room.participants.slice(0, 8).map((p) => (
          <li key={p.id} title={p.name}>
            <Avatar user={p} size={44} />
            <span>{p.name}</span>
          </li>
        ))}
        {room.participants.length === 0 && <li className="empty">Nobody yet. Be the first.</li>}
      </ul>
      <footer>
        <span className="count">
          {room.participants.length} / {room.max}
        </span>
        <button className="btn primary small" disabled={full} onClick={() => requireLogin(go) && go()}>
          {full ? "Full" : "Join"}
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
            <input type="number" min={2} max={25} value={form.max} onChange={(e) => set("max", Number(e.target.value))} />
          </label>
        </div>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>Open the room</button>
      </form>
    </Modal>
  );
}
