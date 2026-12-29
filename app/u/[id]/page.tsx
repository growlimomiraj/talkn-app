"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { api, Avatar, FollowButton, Icon, LANGUAGES, Modal, PersonRow, Shell, timeAgo, useApp, type Person, type Profile, type User } from "@/lib/app";
import { ReportButton } from "@/lib/report";

type Form = { name: string; country: string; bio: string; native: string; learning: string };

export default function ProfilePage() {
  const { id } = useParams<{ id: string }>();
  const { me, setMe, signedIn, toast } = useApp();
  const [deleting, setDeleting] = useState(false);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [error, setError] = useState("");
  const [form, setForm] = useState<Form | null>(null);
  const [saveError, setSaveError] = useState("");
  const [listing, setListing] = useState<{ kind: "followers" | "following"; of: string } | null>(null);

  useEffect(() => {
    api<{ profile: Profile }>(`/api/users/${id}`)
      .then((d) => setProfile(d.profile))
      .catch((e) => setError((e as Error).message));
  }, [id, me?.id]);

  if (error) return <Shell><div className="empty-state"><h2>{error}</h2><Link className="btn primary" href="/rooms">Browse rooms</Link></div></Shell>;
  if (!profile || profile.id !== id) return <Shell><p className="sub">Loading profile…</p></Shell>;

  const mine = me?.id === profile.id;
  const friends = profile.isFollowing && profile.followsMe;

  async function save(e: React.FormEvent) {
    e.preventDefault();
    try {
      const d = await api<{ user: User }>("/api/me", { method: "PATCH", body: form });
      setMe({ ...me!, ...d.user });
      setProfile((p) => (p ? { ...p, ...d.user } : p));
      setForm(null);
      setSaveError("");
      toast("Profile saved.");
    } catch (err) {
      setSaveError((err as Error).message);
    }
  }
  const block = () =>
    api<{ profile: Profile }>(`/api/users/${id}/block`, { method: "POST" })
      .then((d) => {
        setProfile(d.profile);
        toast(d.profile.blocked ? `You blocked ${d.profile.name}.` : `You unblocked ${d.profile.name}.`);
      })
      .catch((e) => toast((e as Error).message));

  const ban = () => {
    if (!profile.banned && !window.confirm(`Ban ${profile.name}? They are signed out now and their lounge messages are deleted.`)) return;
    api<{ profile: Profile }>(`/api/admin/users/${id}/ban`, { method: "POST" })
      .then((d) => {
        setProfile(d.profile);
        toast(d.profile.banned ? `${d.profile.name} is banned.` : `${d.profile.name} can use DunyaTalk again.`);
      })
      .catch((e) => toast((e as Error).message));
  };

  const status = profile.room ? null : profile.online ? "Online now" : profile.lastSeen ? (timeAgo(profile.lastSeen) === "now" ? "Last seen just now" : `Last seen ${timeAgo(profile.lastSeen)} ago`) : null;

  return (
    <Shell>
      <article className="profile">
        <Avatar user={profile} size={112} online={profile.online} />
        <div className="profile-main">
          <h1>{profile.name}</h1>
          <p className="meta">
            {[profile.country, profile.guest ? "Guest" : "Member", `Joined ${new Date(profile.created).toLocaleDateString([], { month: "long", year: "numeric" })}`, status].filter(Boolean).join(", ")}
          </p>
          {(profile.native || profile.learning) && (
            <p className="chips">
              {profile.native && <span className="chip">Speaks {profile.native}</span>}
              {profile.learning && <span className="chip accent">Learning {profile.learning}</span>}
            </p>
          )}
          {profile.bio && <p className="bio">{profile.bio}</p>}

          <p className="stats">
            <button className="stat" onClick={() => setListing({ kind: "followers", of: profile.id })}><b>{profile.followers}</b> followers</button>
            <button className="stat" onClick={() => setListing({ kind: "following", of: profile.id })}><b>{profile.following}</b> following</button>
          </p>

          {profile.room && (
            <Link className="live-banner" href={`/rooms/${profile.room.slug}`}>
              <span className="live-dot" />
              <span>Talking now in <b>{profile.room.name}</b></span>
              <span className="btn small primary">Join</span>
            </Link>
          )}

          <div className="row wrap">
            {mine ? (
              <>
                <button className="btn" onClick={() => setForm({ name: profile.name, country: profile.country, bio: profile.bio, native: profile.native, learning: profile.learning })}>Edit profile</button>
                <button className="btn ghost danger" onClick={() => setDeleting(true)}>Delete account</button>
              </>
            ) : profile.blocked ? (
              <button className="btn" onClick={block}>Unblock</button>
            ) : (
              <>
                <FollowButton person={profile} onChange={setProfile} />
                {profile.canMessage && <Link className="btn" href={`/messages?u=${profile.id}`}><Icon name="chat" size={18} />Message</Link>}
                {me && <button className="btn ghost danger" onClick={block}>Block</button>}
              </>
            )}
            {!mine && <ReportButton person={profile} context="From their profile" />}
            {!mine && me?.admin && <button className="btn danger" onClick={ban}>{profile.banned ? "Lift ban" : "Ban from DunyaTalk"}</button>}
          </div>
          {!mine && !profile.blocked && !friends && (
            <p className="hint">
              {profile.followsMe
                ? `${profile.name} follows you. Follow back to message each other.`
                : profile.isFollowing
                  ? `You can message ${profile.name} once they follow you back.`
                  : "Private messages open when you both follow each other."}
            </p>
          )}
        </div>
      </article>

      {form && (
        <Modal title="Edit profile" onClose={() => setForm(null)}>
          <form className="form" onSubmit={save}>
            <label>Display name<input value={form.name} maxLength={24} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></label>
            <label>Country<input value={form.country} maxLength={40} onChange={(e) => setForm({ ...form, country: e.target.value })} /></label>
            <div className="row">
              <label>I speak
                <select value={form.native} onChange={(e) => setForm({ ...form, native: e.target.value })}>
                  <option value="">Not set</option>
                  {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
                </select>
              </label>
              <label>I am learning
                <select value={form.learning} onChange={(e) => setForm({ ...form, learning: e.target.value })}>
                  <option value="">Not set</option>
                  {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
                </select>
              </label>
            </div>
            <label>About you<textarea value={form.bio} maxLength={200} rows={3} onChange={(e) => setForm({ ...form, bio: e.target.value })} /></label>
            {saveError && <p className="error" role="alert">{saveError}</p>}
            <button className="btn primary">Save profile</button>
          </form>
        </Modal>
      )}
      {deleting && me && <DeleteModal me={me} onClose={() => setDeleting(false)} onGone={() => signedIn(null)} />}
      {listing?.of === profile.id && <PeopleModal id={profile.id} kind={listing.kind} onClose={() => setListing(null)} />}
    </Shell>
  );
}

function DeleteModal({ me, onClose, onGone }: { me: User; onClose: () => void; onGone: () => void }) {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/api/me", { method: "DELETE", body: { password } });
      onGone();
      router.push("/");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <Modal title="Delete your account?" onClose={onClose}>
      <form className="form" onSubmit={submit}>
        <p>This removes your profile, followers and messages for good, including your side and theirs of every private conversation. It cannot be undone.</p>
        {!me.guest && <label>Your password<input type="password" autoComplete="current-password" autoFocus value={password} onChange={(e) => setPassword(e.target.value)} required /></label>}
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row wrap">
          <button type="button" className="btn" onClick={onClose}>Keep my account</button>
          <button className="btn danger" disabled={busy}>Delete account</button>
        </div>
      </form>
    </Modal>
  );
}

function PeopleModal({ id, kind, onClose }: { id: string; kind: "followers" | "following"; onClose: () => void }) {
  const { me } = useApp();
  const [people, setPeople] = useState<Person[] | null>(null);
  useEffect(() => {
    api<{ people: Person[] }>(`/api/users/${id}/${kind}`).then((d) => setPeople(d.people)).catch(() => setPeople([]));
  }, [id, kind]);
  return (
    <Modal title={kind === "followers" ? "Followers" : "Following"} onClose={onClose}>
      {people === null ? (
        <p className="sub">Loading…</p>
      ) : people.length === 0 ? (
        <p className="sub">{kind === "followers" ? "No followers yet." : "Not following anyone yet."}</p>
      ) : (
        <ul className="person-list plain">
          {people.map((p) => (
            <PersonRow key={p.id} person={p}>
              {p.id !== me?.id && (
                <FollowButton small person={p} onChange={(n) => setPeople((l) => l && l.map((x) => (x.id === n.id ? { ...x, isFollowing: n.isFollowing, followsMe: n.followsMe } : x)))} />
              )}
            </PersonRow>
          ))}
        </ul>
      )}
    </Modal>
  );
}
