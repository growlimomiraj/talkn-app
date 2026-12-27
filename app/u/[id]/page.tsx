"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { api, Avatar, Shell, useApp, type Profile, type User } from "@/lib/app";

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { me, setMe, requireLogin } = useApp();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState<{ name: string; country: string; bio: string } | null>(null);
  const [saved, setSaved] = useState("");

  useEffect(() => {
    api<{ profile: Profile }>(`/api/users/${id}`)
      .then((d) => setProfile(d.profile))
      .catch((e) => setError((e as Error).message));
  }, [id, me?.id]);

  if (error) return <Shell><div className="empty-state"><h2>{error}</h2><Link className="btn primary" href="/rooms">Browse rooms</Link></div></Shell>;
  if (!profile) return <Shell><p className="sub">Loading profile…</p></Shell>;

  const mine = me?.id === profile.id;
  const follow = () =>
    api<{ profile: Profile }>(`/api/users/${id}/follow`, { method: "POST" }).then((d) => setProfile(d.profile)).catch((e) => setError((e as Error).message));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      const d = await api<{ user: User }>("/api/me", { method: "PATCH", body: form });
      setMe({ ...me!, ...d.user });
      setProfile((p) => (p ? { ...p, ...d.user } : p));
      setForm(null);
      setSaved("");
    } catch (err) {
      setSaved((err as Error).message);
    }
  }

  return (
    <Shell>
      <div className="profile">
        <Avatar user={profile} size={104} />
        <div className="profile-main">
          <h1>{profile.name}</h1>
          <p className="meta">
            {[profile.country, profile.guest ? "Guest" : "Member", `Joined ${new Date(profile.created).toLocaleDateString([], { month: "long", year: "numeric" })}`].filter(Boolean).join(" · ")}
          </p>
          {profile.bio && <p className="bio">{profile.bio}</p>}
          <p className="stats"><b>{profile.followers}</b> followers <b>{profile.following}</b> following</p>
          {profile.room && (
            <p>
              In a room now: <Link className="link" href={`/rooms/${profile.room.slug}`}>{profile.room.name}</Link>
            </p>
          )}
          <div className="row wrap">
            {mine ? (
              <button className="btn" onClick={() => setForm({ name: profile.name, country: profile.country, bio: profile.bio })}>Edit profile</button>
            ) : (
              <button className={`btn ${profile.isFollowing ? "" : "primary"}`} onClick={() => requireLogin(follow) && follow()}>
                {profile.isFollowing ? "Following" : "Follow"}
              </button>
            )}
          </div>
        </div>
      </div>

      {form && (
        <form className="form card" onSubmit={save}>
          <label>Display name<input value={form.name} maxLength={24} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
          <label>Country<input value={form.country} maxLength={40} onChange={(e) => setForm({ ...form, country: e.target.value })} /></label>
          <label>About you<textarea value={form.bio} maxLength={200} rows={3} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
          {saved && <p className="error" role="alert">{saved}</p>}
          <div className="row">
            <button type="button" className="btn ghost" onClick={() => setForm(null)}>Cancel</button>
            <button className="btn primary">Save</button>
          </div>
        </form>
      )}
    </Shell>
  );
}
