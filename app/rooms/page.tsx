"use client";

import { useState } from "react";
import { Icon, LANGUAGES, Shell, useApp } from "@/lib/app";
import { CreateRoomModal, RoomCard, useLiveRooms } from "@/lib/rooms";

export default function RoomsPage() {
  const rooms = useLiveRooms();
  const { requireLogin } = useApp();
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);
  const [lang, setLang] = useState("");

  const needle = q.trim().toLowerCase();
  const shown = (rooms || []).filter(
    (r) =>
      (!lang || r.language === lang) &&
      (!needle ||
      [r.name, r.topic, r.language, r.level, ...r.participants.map((p) => p.name)].some((v) => v.toLowerCase().includes(needle))),
  );
  const langs = LANGUAGES.filter((l) => (rooms || []).some((r) => r.language === l));
  const people = (rooms || []).reduce((n, r) => n + r.participants.length, 0);
  const open = () => setCreating(true);

  return (
    <Shell>
      <div className="page-head">
        <div>
          <h1>Rooms</h1>
          <p className="sub">
            {rooms === null
              ? "Loading rooms…"
              : `${people} ${people === 1 ? "person" : "people"} talking in ${rooms.length} ${rooms.length === 1 ? "room" : "rooms"} right now`}
          </p>
        </div>
        <div className="head-actions">
          <button className="btn primary" onClick={() => requireLogin(open) && open()}><Icon name="plus" size={18} />Create room</button>
        </div>
      </div>

      <div className="toolbar">
        <label className="search">
          <Icon name="search" size={18} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search rooms, people or languages" aria-label="Search rooms" />
        </label>
        {langs.length > 1 && (
          <div className="filters" role="group" aria-label="Filter by language">
            <button className="chip-btn" aria-pressed={!lang} onClick={() => setLang("")}>All</button>
            {langs.map((l) => <button key={l} className="chip-btn" aria-pressed={lang === l} onClick={() => setLang(lang === l ? "" : l)}>{l}</button>)}
          </div>
        )}
      </div>

      {rooms !== null && shown.length === 0 && (
        <div className="empty-state">
          <h2>{needle || lang ? "No rooms match." : "No rooms are open right now."}</h2>
          <p>{needle || lang ? "Try a different search, or open the room you were looking for." : "Open one and it shows up here for everyone straight away."}</p>
          <button className="btn primary" onClick={() => requireLogin(open) && open()}>Create room</button>
        </div>
      )}
      <div className="room-grid">
        {shown.map((r) => <RoomCard key={r.slug} room={r} />)}
      </div>
      {creating && <CreateRoomModal onClose={() => setCreating(false)} />}
    </Shell>
  );
}
