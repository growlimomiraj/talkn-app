"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { api, Avatar, FollowButton, getSocket, noticeHref, noticeText, Shell, timeAgo, useApp, type Notice, type Person } from "@/lib/app";

type Item = Omit<Notice, "actor"> & { actor: Person };

export default function ActivityPage() {
  const { me, requireLogin } = useApp();
  const [items, setItems] = useState<Item[] | null>(null);

  useEffect(() => {
    if (!me) return;
    const load = () =>
      api<{ items: Item[] }>("/api/notifications")
        .then((d) => {
          setItems(d.items);
          if (d.items.some((i) => !i.read)) api("/api/notifications/read", { method: "POST" }).catch(() => {});
        })
        .catch(() => setItems([]));
    load();
    const s = getSocket();
    s.on("notify", load);
    return () => {
      s.off("notify", load);
    };
  }, [me]);

  return (
    <Shell>
      <div className="page-head">
        <div>
          <h1>Activity</h1>
          <p className="sub">New followers, follow-backs and room invites.</p>
        </div>
      </div>
      {me === null ? (
        <div className="empty-state">
          <h2>Log in to see your activity.</h2>
          <button className="btn primary" onClick={() => requireLogin()}>Log in</button>
        </div>
      ) : items === null ? (
        <p className="sub">Loading…</p>
      ) : items.length === 0 ? (
        <div className="empty-state">
          <h2>Nothing here yet.</h2>
          <p>When someone follows you or invites you to a room, it shows up here.</p>
          <Link href="/rooms" className="btn primary">Browse rooms</Link>
        </div>
      ) : (
        <ul className="person-list">
          {items.map((n) => (
            <li key={n.id} className={`person-row ${n.read ? "" : "unread"}`}>
              <Link href={noticeHref(n)} className="person-id">
                <Avatar user={n.actor} size={44} online={n.actor.online} />
                <span>
                  <b>{n.type === "follow" && n.actor.isFollowing ? `${n.actor.name} started following you. You follow each other now.` : noticeText(n)}</b>
                  <small>{timeAgo(n.at)}</small>
                </span>
              </Link>
              <div className="person-actions">
                {n.type === "invite" && n.data.slug && <Link href={`/rooms/${n.data.slug}?join=1`} className="btn small primary">Join room</Link>}
                {(n.type === "friend" || (n.type === "follow" && n.actor.isFollowing && n.actor.followsMe)) && <Link href={`/messages?u=${n.actor.id}`} className="btn small primary">Message</Link>}
                {n.type === "follow" && !n.actor.isFollowing && (
                  <FollowButton
                    small
                    person={n.actor}
                    onChange={(p) => setItems((list) => list && list.map((x) => (x.actor.id === p.id ? { ...x, actor: { ...x.actor, isFollowing: p.isFollowing, followsMe: p.followsMe } } : x)))}
                  />
                )}
              </div>
            </li>
          ))}
        </ul>
      )}
    </Shell>
  );
}
