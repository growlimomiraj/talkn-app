"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";
import { analyticsState } from "./analytics";
import { LegalLinks } from "./legal";

export type User = {
  id: string; name: string; country: string; bio: string; native: string; learning: string;
  guest: boolean; created: number; email?: string | null; admin?: boolean;
  /** True for Dunya and Tanisha, the AI practice partners. */
  ai?: boolean;
};
export type RoomRef = { slug: string; name: string };
/** A user in a list, with presence and how you relate to them. */
export type Person = User & { online: boolean; room: RoomRef | null; isFollowing: boolean; followsMe: boolean };
export type Participant = User & { muted: boolean; hand: boolean; speaking: boolean; joinedAt: number };
export type Room = {
  slug: string; name: string; language: string; level: string; topic: string;
  max: number; ownerId: string; createdAt: number; locked: boolean; participants: Participant[];
  /** AI partners: on, off, or null when this site has none. */
  ai?: boolean | null; bots?: User[];
};
export type Message = { id: string; text: string; at: number; user: User };
export type Profile = Person & { followers: number; following: number; blocked: boolean; canMessage: boolean; lastSeen: number; banned?: boolean };
export type DirectMessage = { id: string; from: string; to: string; text: string; at: number; read: boolean };
export type Notice = { id: string; type: "follow" | "friend" | "invite"; actor: User; data: { slug?: string; name?: string }; at: number; read: boolean };

export const LEVELS = ["Any level", "Beginner", "Intermediate", "Advanced"];
export const MAX_SEATS = 10;
export const LANGUAGES = ["English", "Spanish", "French", "German", "Arabic", "Urdu", "Hindi", "Japanese", "Korean", "Chinese", "Portuguese", "Turkish", "Russian", "Italian", "Bengali", "Indonesian", "Persian"];

export async function api<T = Record<string, unknown>>(path: string, init?: { method?: string; body?: unknown }): Promise<T> {
  const res = await fetch(path, {
    method: init?.method || "GET",
    headers: init?.body ? { "Content-Type": "application/json" } : undefined,
    body: init?.body ? JSON.stringify(init.body) : undefined,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || "Something went wrong.");
  return data as T;
}

let socket: Socket | null = null;
export function getSocket(): Socket {
  if (!socket) socket = io({ transports: ["websocket", "polling"] });
  return socket;
}
/** Reconnect so the server sees the current login cookie. */
function refreshSocket() {
  if (socket) socket.disconnect().connect();
}

/** Report something a person did to Google Tag Manager (no-op when analytics are off). Never pass names, emails or message text. */
export function track(event: string, params: Record<string, string | number | boolean> = {}) {
  if (analyticsState() !== "on") return;
  const w = window as unknown as { dataLayer?: object[] };
  // Tag Manager remembers values between pushes, so clear the ones this event doesn't set.
  const cleared = { method: undefined, language: undefined, level: undefined, people: undefined };
  (w.dataLayer ||= []).push({ event, ...cleared, ...params });
}

// ---------- icons ----------
const ICONS = {
  rooms: "M3 10v4M7.5 6v12M12 3v18M16.5 7v10M21 10v4",
  people: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75",
  user: "M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z",
  chat: "M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z",
  globe: "M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20zM2 12h20M12 2a15.3 15.3 0 0 1 0 20 15.3 15.3 0 0 1 0-20z",
  bell: "M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0",
  mic: "M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3zM19 10v2a7 7 0 0 1-14 0v-2M12 19v3",
  micOff: "M9 9v3a3 3 0 0 0 5.1 2.1M15 9.3V5a3 3 0 0 0-5.7-1.3M19 10v2a7 7 0 0 1-.6 2.8M5 10v2a7 7 0 0 0 11.2 5.6M12 19v3M3 3l18 18",
  sound: "M11 5 6 9H2v6h4l5 4zM15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14",
  soundOff: "M11 5 6 9H2v6h4l5 4zM22 9l-6 6M16 9l6 6",
  leave: "M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9",
  plus: "M12 5v14M5 12h14",
  search: "M11 19a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM21 21l-4.3-4.3",
  lock: "M5 11h14v10H5zM8 11V7a4 4 0 0 1 8 0v4",
  link: "M10 13a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7M14 11a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7",
  sliders: "M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M16 4v4M10 10v4M18 16v4",
  flag: "M4 22V4s1-1 4-1 5 2 8 2 4-1 4-1v11s-1 1-4 1-5-2-8-2-4 1-4 1",
  shield: "M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z",
  close: "M18 6 6 18M6 6l12 12",
  back: "M19 12H5M12 19l-7-7 7-7",
  send: "M22 2 11 13M22 2l-7 20-4-9-9-4z",
  check: "M20 6 9 17l-5-5",
  invite: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2M9 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM19 8v6M22 11h-6",
} as const;
export type IconName = keyof typeof ICONS;
export function Icon({ name, size = 20 }: { name: IconName; size?: number }) {
  return (
    <svg className="icon" width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={ICONS[name]} />
    </svg>
  );
}

// ---------- app state ----------
type Toast = { id: number; text: string; href?: string };
type Ctx = {
  me: User | null | undefined; // undefined while loading
  setMe: (u: User | null) => void;
  signedIn: (u: User | null) => void; // the login cookie changed: update the page and the live connection
  requireLogin: (then?: () => void) => boolean;
  openLogin: () => void; // lets a guest turn their session into a real account
  logout: () => Promise<void>;
  inbox: { messages: number; notifications: number };
  toast: (text: string, href?: string) => void;
};
const AppContext = createContext<Ctx | null>(null);
export const useApp = () => useContext(AppContext)!;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [me, setMeState] = useState<User | null | undefined>(undefined);
  const [loginOpen, setLoginOpen] = useState(false);
  const [inbox, setInbox] = useState({ messages: 0, notifications: 0 });
  const [toasts, setToasts] = useState<Toast[]>([]);
  const after = useRef<(() => void) | null>(null);
  const meId = me?.id;

  useEffect(() => {
    api<{ user: User | null }>("/api/me")
      .then((d) => {
        setMeState(d.user);
        if (!d.user && new URLSearchParams(window.location.search).has("login")) setLoginOpen(true);
      })
      .catch(() => setMeState(null));
  }, []);

  const toast = useCallback((text: string, href?: string) => {
    const id = Date.now() + Math.random();
    setToasts((t) => [...t.slice(-2), { id, text, href }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 6000);
  }, []);

  // Unread counts, new-message and notification pop-ups.
  useEffect(() => {
    if (!meId) return;
    const s = getSocket();
    const load = () => api<Ctx["inbox"]>("/api/inbox").then(setInbox).catch(() => {});
    const onDm = (e: { message: DirectMessage; user: User }) => {
      if (e.message.from === meId || window.location.pathname.startsWith("/messages")) return;
      toast(`${e.user.name}: ${e.message.text.slice(0, 80)}`, `/messages?u=${e.user.id}`);
    };
    const onNotify = (n: Notice) => toast(noticeText(n), noticeHref(n));
    load();
    s.on("inbox", setInbox);
    s.on("dm:message", onDm);
    s.on("notify", onNotify);
    s.on("connect", load);
    const onClosed = ({ reason }: { reason: string }) => {
      setMeState(null);
      toast(reason);
    };
    s.on("account:closed", onClosed);
    return () => {
      s.off("account:closed", onClosed);
      s.off("inbox", setInbox);
      s.off("dm:message", onDm);
      s.off("notify", onNotify);
      s.off("connect", load);
    };
  }, [meId, toast]);

  const setMe = useCallback((u: User | null) => setMeState(u), []);
  const signedIn = useCallback((u: User | null) => {
    setMeState(u);
    refreshSocket();
  }, []);
  const requireLogin = useCallback(
    (then?: () => void) => {
      if (me) return true;
      after.current = then || null;
      setLoginOpen(true);
      return false;
    },
    [me],
  );
  const logout = useCallback(async () => {
    await api("/api/auth/logout", { method: "POST" });
    setMeState(null);
    setInbox({ messages: 0, notifications: 0 });
    refreshSocket();
  }, []);

  return (
    <AppContext.Provider value={{ me, setMe, signedIn, requireLogin, openLogin: () => setLoginOpen(true), logout, inbox: me ? inbox : { messages: 0, notifications: 0 }, toast }}>
      {children}
      <div className="toasts" aria-live="polite">
        {toasts.map((t) =>
          t.href ? (
            <Link key={t.id} href={t.href} className="toast" onClick={() => setToasts((l) => l.filter((x) => x.id !== t.id))}>{t.text}</Link>
          ) : (
            <p key={t.id} className="toast">{t.text}</p>
          ),
        )}
      </div>
      {loginOpen && (
        <LoginModal
          guestId={me?.guest ? me.id : null}
          onClose={() => setLoginOpen(false)}
          onDone={(u) => {
            signedIn(u);
            setLoginOpen(false);
            const fn = after.current;
            after.current = null;
            if (fn) setTimeout(fn, 50);
          }}
        />
      )}
    </AppContext.Provider>
  );
}

export function noticeText(n: Notice) {
  if (n.type === "friend") return `${n.actor.name} followed you back. You can now message each other.`;
  if (n.type === "invite") return `${n.actor.name} invited you to "${n.data.name || "a room"}".`;
  return `${n.actor.name} started following you. Follow back to message each other.`;
}
export function noticeHref(n: Notice) {
  if (n.type === "friend") return `/messages?u=${n.actor.id}`;
  if (n.type === "invite" && n.data.slug) return `/rooms/${n.data.slug}`;
  return `/u/${n.actor.id}`;
}

function LoginModal({ onClose, onDone, guestId }: { onClose: () => void; onDone: (u: User) => void; guestId: string | null }) {
  const [tab, setTab] = useState<"guest" | "login" | "signup">(guestId ? "signup" : "guest");
  const [forgot, setForgot] = useState(false);
  const [canReset, setCanReset] = useState(false);
  useEffect(() => {
    api<{ passwordReset: boolean }>("/api/config").then((d) => setCanReset(d.passwordReset)).catch(() => {});
  }, []);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = await api<{ user: User }>(`/api/auth/${tab}`, { method: "POST", body: { name, email, password } });
      track(tab === "login" ? "login" : "sign_up", { method: tab === "guest" ? "guest" : "email" });
      onDone(d.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  if (forgot) return <ForgotModal initial={email} onBack={() => setForgot(false)} onClose={onClose} />;
  return (
    <Modal onClose={onClose} title={guestId ? "Save your account" : "Join the conversation"}>
      <div className="tabs" role="tablist">
        {!guestId && (
          <button role="tab" aria-selected={tab === "guest"} onClick={() => setTab("guest")}>Quick start</button>
        )}
        <button role="tab" aria-selected={tab === "signup"} onClick={() => setTab("signup")}>Sign up</button>
        <button role="tab" aria-selected={tab === "login"} onClick={() => setTab("login")}>Log in</button>
      </div>
      <form onSubmit={submit} className="form">
        {tab !== "login" && (
          <label>
            Display name
            <input autoFocus value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="What should people call you?" required />
          </label>
        )}
        {tab !== "guest" && (
          <>
            <label>
              Email
              <input type="email" autoFocus={tab === "login"} value={email} onChange={(e) => setEmail(e.target.value)} required />
            </label>
            <label>
              Password
              <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} minLength={tab === "signup" ? 8 : undefined} required />
            </label>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>
          {tab === "guest" ? "Start talking" : tab === "signup" ? "Create account" : "Log in"}
        </button>
        {tab === "login" && canReset && <button type="button" className="link" onClick={() => setForgot(true)}>Forgot your password?</button>}
        {tab === "guest" && <p className="hint">No email needed. Sign up later to keep your name, followers and messages on other devices.</p>}
        <p className="hint">
          By continuing you confirm you are 13 or older and agree to the <Link className="link" href="/terms" target="_blank">terms</Link> and <Link className="link" href="/privacy" target="_blank">privacy policy</Link>.
        </p>
      </form>
    </Modal>
  );
}

function ForgotModal({ initial, onBack, onClose }: { initial: string; onBack: () => void; onClose: () => void }) {
  const [email, setEmail] = useState(initial);
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    setError("");
    try {
      await api("/api/auth/forgot", { method: "POST", body: { email } });
      setState("sent");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }
  return (
    <Modal onClose={onClose} title="Reset your password">
      {state === "sent" ? (
        <p role="status">If {email} has an account, a reset link is on its way. It works for one hour. Check your spam folder too.</p>
      ) : (
        <form className="form" onSubmit={submit}>
          <label>Email<input type="email" autoFocus value={email} onChange={(e) => setEmail(e.target.value)} required /></label>
          {error && <p className="error" role="alert">{error}</p>}
          <button className="btn primary" disabled={state === "busy"}>Email me a reset link</button>
        </form>
      )}
      <button className="link" onClick={onBack}>Back to log in</button>
    </Modal>
  );
}

export function Modal({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);
  return (
    <div className="overlay" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <div className="modal-head">
          <h2>{title}</h2>
          <button className="icon-btn" onClick={onClose} aria-label="Close"><Icon name="close" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

const HUES = [222, 262, 292, 328, 12, 32, 150, 178, 198];
export function Avatar({ user, size = 40, online }: { user: { id: string; name: string }; size?: number; online?: boolean }) {
  let h = 0;
  for (const c of user.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const initials = user.name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  return (
    <span className="avatar" aria-hidden style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${HUES[h % HUES.length]} 58% 48%)` }}>
      {initials}
      {online && <i className="presence" />}
    </span>
  );
}

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="DunyaTalk home">
      <span className="logo-art" aria-hidden />
    </Link>
  );
}

/** Follow / Following / Follow back, used wherever a person is listed. */
export function FollowButton({ person, onChange, small }: { person: { id: string; isFollowing: boolean; followsMe: boolean }; onChange: (p: Profile) => void; small?: boolean }) {
  const { requireLogin, toast } = useApp();
  const go = () =>
    api<{ profile: Profile }>(`/api/users/${person.id}/follow`, { method: "POST" })
      .then((d) => {
        if (d.profile.isFollowing) track(d.profile.followsMe ? "follow_back" : "follow");
        onChange(d.profile);
      })
      .catch((e) => toast((e as Error).message));
  return (
    <button className={`btn ${small ? "small" : ""} ${person.isFollowing ? "" : "primary"}`} onClick={() => requireLogin(go) && go()}>
      {person.isFollowing ? <><Icon name="check" size={16} />Following</> : person.followsMe ? "Follow back" : "Follow"}
    </button>
  );
}

/** One row for a person: avatar, name, what they are doing, and actions. */
export function PersonRow({ person, children }: { person: Person; children?: React.ReactNode }) {
  const langs = [person.native && `Speaks ${person.native}`, person.learning && `Learning ${person.learning}`].filter(Boolean).join(", ");
  return (
    <li className="person-row">
      <Link href={`/u/${person.id}`} className="person-id">
        <Avatar user={person} size={44} online={person.online} />
        <span>
          <b>{person.name}</b>
          <small>
            {person.room ? `In "${person.room.name}"` : langs || person.country || (person.online ? "Online" : person.guest ? "Guest" : "Member")}
          </small>
        </span>
      </Link>
      <div className="person-actions">{children}</div>
    </li>
  );
}

/** App frame used by every page except the landing page and the live room. */
export function Shell({ children }: { children: React.ReactNode }) {
  const { me, requireLogin, openLogin, logout, inbox } = useApp();
  const path = usePathname();
  const item = (href: string, label: string, icon: IconName, badge = 0) => (
    <Link href={href} className="nav-item" aria-current={path === href || path.startsWith(`${href}/`) ? "page" : undefined}>
      <span className="nav-icon"><Icon name={icon} size={22} />{badge > 0 && <b className="dot">{badge > 99 ? "99+" : badge}</b>}</span>
      <span className="nav-label">{label}</span>
    </Link>
  );
  return (
    <div className="shell">
      <aside className="rail">
        <Logo />
        <nav aria-label="Main">
          {item("/rooms", "Rooms", "rooms")}
          {item("/people", "People", "people")}
          {item("/messages", "Messages", "chat", inbox.messages)}
          {item("/notifications", "Activity", "bell", inbox.notifications)}
          {item("/chat", "Lounge", "globe")}
          {me?.admin && item("/admin", "Moderation", "shield")}
        </nav>
        <div className="rail-foot">
          {me ? (
            <>
              <Link href={`/u/${me.id}`} className="me-chip" aria-current={path === `/u/${me.id}` ? "page" : undefined}>
                <Avatar user={me} size={34} />
                <span>
                  <b>{me.name}</b>
                  <small>{me.guest ? "Guest" : "View profile"}</small>
                </span>
              </Link>
              {me.guest && <button className="btn small primary" onClick={openLogin}>Save account</button>}
              <button className="btn small ghost" onClick={logout}>Log out</button>
            </>
          ) : me === null ? (
            <button className="btn primary" onClick={() => requireLogin()}>Log in</button>
          ) : null}
          <LegalLinks />
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}

export function timeOf(at: number) {
  return new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
export function timeAgo(at: number) {
  const s = Math.max(0, (Date.now() - at) / 1000);
  if (s < 60) return "now";
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  if (s < 604800) return `${Math.floor(s / 86400)}d`;
  return new Date(at).toLocaleDateString([], { month: "short", day: "numeric" });
}
