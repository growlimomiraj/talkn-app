"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { api, Avatar, Shell, timeAgo, useApp, type Room, type User } from "@/lib/app";

type Mini = User & { banned: boolean };
type Report = { id: string; reason: string; details: string; context: string; at: number; reporter: Mini | null; target: Mini | null; reporters: number };
type Overview = { reports: Report[]; banned: Mini[]; members: number; guests: number; online: number; rooms: Room[] };

export default function AdminPage() {
  const { me, toast } = useApp();
  const [data, setData] = useState<Overview | null>(null);
  const admin = !!me?.admin;

  const load = useCallback(() => api<Overview>("/api/admin/overview").then(setData).catch((e) => toast((e as Error).message)), [toast]);
  useEffect(() => {
    if (!admin) return;
    load();
    const timer = setInterval(load, 30_000);
    return () => clearInterval(timer);
  }, [admin, load]);

  if (me === undefined) return <Shell><p className="sub">Loading…</p></Shell>;
  if (!admin) return <Shell><div className="empty-state"><h2>This page is for moderators.</h2><Link className="btn primary" href="/rooms">Browse rooms</Link></div></Shell>;

  const act = (path: string, done: string, ask?: string) => {
    if (ask && !window.confirm(ask)) return;
    api(`/api/admin/${path}`, { method: "POST" })
      .then(() => {
        toast(done);
        load();
      })
      .catch((e) => toast((e as Error).message));
  };
  const banButton = (u: Mini) =>
    u.banned ? (
      <button className="btn small" onClick={() => act(`users/${u.id}/ban`, `${u.name} can use DunyaTalk again.`)}>Lift ban</button>
    ) : (
      <button className="btn small danger" onClick={() => act(`users/${u.id}/ban`, `${u.name} is banned.`, `Ban ${u.name}? They are signed out now and their lounge messages are deleted.`)}>Ban {u.name}</button>
    );

  return (
    <Shell>
      <div className="page-head">
        <div>
          <h1>Moderation</h1>
          {data && <p className="sub">Online now: {data.online}. Members: {data.members}. Guests: {data.guests}.</p>}
        </div>
      </div>
      {data && (
        <div className="admin">
          <section>
            <h2>Waiting for you</h2>
            {data.reports.length === 0 ? (
              <p className="sub">Nothing to review.</p>
            ) : (
              <ul className="person-list">
                {data.reports.map((r) => (
                  <li key={r.id} className="report">
                    <p><b>{r.reason}</b> <small>{timeAgo(r.at)}</small></p>
                    {r.reason === "Contact" ? (
                      <p className="meta">From <a className="link" href={`mailto:${r.context}`}>{r.context}</a>{r.reporter ? ` (${r.reporter.name})` : ""}</p>
                    ) : (
                      <p className="meta">
                        {r.target ? <Link className="link" href={`/u/${r.target.id}`}>{r.target.name}</Link> : "A deleted account"} was reported by {r.reporter ? <Link className="link" href={`/u/${r.reporter.id}`}>{r.reporter.name}</Link> : "a deleted account"}
                        {r.reporters > 1 ? `. ${r.reporters} different people have reported them.` : "."}
                      </p>
                    )}
                    {r.details && <p className="quote">{r.details}</p>}
                    {r.reason !== "Contact" && r.context && <p className="meta">{r.context}</p>}
                    <div className="row wrap">
                      <button className="btn small" onClick={() => act(`reports/${r.id}/done`, "Marked as done.")}>Mark as done</button>
                      {r.target && banButton(r.target)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2>Open rooms</h2>
            {data.rooms.length === 0 ? <p className="sub">No rooms are open.</p> : (
              <ul className="person-list">
                {data.rooms.map((r) => (
                  <li key={r.slug} className="person-row">
                    <span className="person-id"><span><b>{r.name}</b><small>{r.language}, {r.participants.length} of {r.max} seats</small></span></span>
                    <div className="person-actions">
                      <Link className="btn small" href={`/rooms/${r.slug}`}>Open</Link>
                      <button className="btn small danger" onClick={() => act(`rooms/${r.slug}/close`, "Room closed.", `Close "${r.name}" and send everyone out?`)}>Close room</button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
          <section>
            <h2>Banned</h2>
            {data.banned.length === 0 ? <p className="sub">Nobody is banned.</p> : (
              <ul className="person-list">
                {data.banned.map((u) => (
                  <li key={u.id} className="person-row">
                    <span className="person-id"><Avatar user={u} size={40} /><span><b>{u.name}</b><small>{u.guest ? "Guest" : "Member"}</small></span></span>
                    <div className="person-actions">{banButton(u)}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>
      )}
    </Shell>
  );
}
