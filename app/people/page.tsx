"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, FollowButton, Icon, PersonRow, Shell, useApp, type Person } from "@/lib/app";

type Tab = "discover" | "friends";

export default function PeoplePage() {
  const { me } = useApp();
  const [tab, setTab] = useState<Tab>("discover");
  const [q, setQ] = useState("");
  const [people, setPeople] = useState<Person[] | null>(null);

  useEffect(() => {
    let live = true;
    const url = tab === "friends" ? "/api/friends" : `/api/people?q=${encodeURIComponent(q.trim())}`;
    const t = setTimeout(
      () =>
        api<{ people: Person[] }>(url)
          .then((d) => live && setPeople(d.people))
          .catch(() => live && setPeople([])),
      q ? 250 : 0,
    );
    return () => {
      live = false;
      clearTimeout(t);
    };
  }, [tab, q, me?.id]);

  const patch = (id: string, next: Partial<Person>) => setPeople((list) => list && list.map((p) => (p.id === id ? { ...p, ...next } : p)));
  const needle = q.trim().toLowerCase();
  const shown = (people || []).filter((p) => tab !== "friends" || !needle || p.name.toLowerCase().includes(needle));

  return (
    <Shell>
      <div className="page-head">
        <div>
          <h1>People</h1>
          <p className="sub">Follow someone. When they follow you back, you can message each other privately.</p>
        </div>
      </div>

      <div className="toolbar">
        <div className="tabs" role="tablist">
          <button role="tab" aria-selected={tab === "discover"} onClick={() => { setPeople(null); setTab("discover"); }}>Discover</button>
          <button role="tab" aria-selected={tab === "friends"} onClick={() => { setPeople(null); setTab("friends"); }}>Friends</button>
        </div>
        <label className="search">
          <Icon name="search" size={18} />
          <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name" aria-label="Search people" />
        </label>
      </div>

      {people === null ? (
        <p className="sub">Loading people…</p>
      ) : shown.length === 0 ? (
        <div className="empty-state">
          <h2>{tab === "friends" ? (me ? "No friends yet." : "Log in to see your friends.") : needle ? "Nobody by that name." : "Nobody else is here yet."}</h2>
          <p>
            {tab === "friends"
              ? "Friends are people you follow who follow you back. Meet people in a room, then follow them."
              : "Join a room to meet people, or share DunyaTalk with a friend."}
          </p>
          <Link href="/rooms" className="btn primary">Browse rooms</Link>
        </div>
      ) : (
        <ul className="person-list">
          {shown.map((p) => (
            <PersonRow key={p.id} person={p}>
              {p.room && <Link href={`/rooms/${p.room.slug}`} className="btn small">Join room</Link>}
              {p.isFollowing && p.followsMe && <Link href={`/messages?u=${p.id}`} className="btn small"><Icon name="chat" size={16} />Message</Link>}
              <FollowButton small person={p} onChange={(next) => patch(p.id, { isFollowing: next.isFollowing, followsMe: next.followsMe })} />
            </PersonRow>
          ))}
        </ul>
      )}
    </Shell>
  );
}
