"use client";

import { useState } from "react";
import { Shell, useApp } from "@/lib/app";
import { CreateRoomModal, RoomCard, useLiveRooms } from "@/lib/rooms";

export default function RoomsPage() {
  const rooms = useLiveRooms();
  const { requireLogin } = useApp();
  const [q, setQ] = useState("");
  const [creating, setCreating] = useState(false);

  const needle = q.trim().toLowerCase();
  const shown = (rooms || []).filter(
    (r) =>
      !needle ||
      [r.name, r.topic, r.language, r.level, ...r.participants.map((p) => p.name)].some((v) => v.toLowerCase().includes(needle)),
  );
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
          <input className="search" type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search rooms, people or languages" aria-label="Search rooms" />
          <button className="btn primary" onClick={() => requireLogin(open) && open()}>Create room</button>
        </div>
      </div>

      {rooms !== null && shown.length === 0 && (
        <div className="empty-state">
          <h2>{needle ? "No rooms match that search." : "It's quiet right now."}</h2>
          <p>{needle ? "Try a different word, or start the room you were looking for." : "Open a room and others will see it here straight away."}</p>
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
