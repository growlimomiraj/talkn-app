"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { io, type Socket } from "socket.io-client";

export type User = { id: string; name: string; country: string; bio: string; guest: boolean; created: number; email?: string | null };
export type Participant = User & { muted: boolean; hand: boolean; speaking: boolean; joinedAt: number };
export type Room = {
  slug: string; name: string; language: string; level: string; topic: string;
  max: number; ownerId: string; createdAt: number; participants: Participant[];
};
export type Message = { id: string; text: string; at: number; user: User };
export type Profile = User & { followers: number; following: number; isFollowing: boolean; room: { slug: string; name: string } | null };

export const LEVELS = ["Any level", "Beginner", "Intermediate", "Advanced"];
export const LANGUAGES = ["English", "Spanish", "French", "German", "Arabic", "Urdu", "Hindi", "Japanese", "Korean", "Chinese", "Portuguese", "Turkish"];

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

type Ctx = {
  me: User | null | undefined; // undefined while loading
  setMe: (u: User | null) => void;
  requireLogin: (then?: () => void) => boolean;
  openLogin: () => void; // lets a guest turn their session into a real account
  logout: () => Promise<void>;
};
const AppContext = createContext<Ctx | null>(null);
export const useApp = () => useContext(AppContext)!;

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [me, setMeState] = useState<User | null | undefined>(undefined);
  const [loginOpen, setLoginOpen] = useState(false);
  const after = useRef<(() => void) | null>(null);

  useEffect(() => {
    api<{ user: User | null }>("/api/me")
      .then((d) => {
        setMeState(d.user);
        if (!d.user && new URLSearchParams(window.location.search).has("login")) setLoginOpen(true);
      })
      .catch(() => setMeState(null));
  }, []);

  const setMe = useCallback((u: User | null) => setMeState(u), []);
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
    refreshSocket();
  }, []);

  return (
    <AppContext.Provider value={{ me, setMe, requireLogin, openLogin: () => setLoginOpen(true), logout }}>
      {children}
      {loginOpen && (
        <LoginModal
          guestId={me?.guest ? me.id : null}
          onClose={() => setLoginOpen(false)}
          onDone={(u) => {
            setMeState(u);
            refreshSocket();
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

function LoginModal({ onClose, onDone, guestId }: { onClose: () => void; onDone: (u: User) => void; guestId: string | null }) {
  const [tab, setTab] = useState<"guest" | "login" | "signup">(guestId ? "signup" : "guest");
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
      onDone(d.user);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <Modal onClose={onClose} title="Pull up a chair.">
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
        <p className="hint">
          {tab === "guest"
            ? "No account needed. Sign up later to keep your name and followers on other devices."
            : "By continuing you confirm you are 18 or older."}
        </p>
      </form>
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
          <button className="icon-btn" onClick={onClose} aria-label="Close">✕</button>
        </div>
        {children}
      </div>
    </div>
  );
}

const HUES = [12, 38, 95, 150, 178, 205, 232, 262, 292, 328];
export function Avatar({ user, size = 40 }: { user: { id: string; name: string }; size?: number }) {
  let h = 0;
  for (const c of user.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  const initials = user.name.split(" ").filter(Boolean).slice(0, 2).map((w) => w[0]).join("").toUpperCase() || "?";
  return (
    <span className="avatar" aria-hidden style={{ width: size, height: size, fontSize: size * 0.38, background: `hsl(${HUES[h % HUES.length]} 62% 46%)` }}>
      {initials}
    </span>
  );
}

export function Logo() {
  return (
    <Link href="/" className="logo" aria-label="DunyaTalk home">
      <span className="logo-mark" aria-hidden><i /><i /><i /></span>
      DunyaTalk
    </Link>
  );
}

/** App frame used by the signed-in style pages (rooms, chat, profile). */
export function Shell({ children }: { children: React.ReactNode }) {
  const { me, requireLogin, openLogin, logout } = useApp();
  const path = usePathname();
  const item = (href: string, label: string, icon: string) => (
    <Link href={href} className="nav-item" aria-current={path === href || (href !== "/rooms" && path.startsWith(href)) ? "page" : undefined}>
      <span aria-hidden>{icon}</span>
      <span>{label}</span>
    </Link>
  );
  return (
    <div className="shell">
      <aside className="rail">
        <Logo />
        <nav aria-label="Main">
          {item("/rooms", "Rooms", "🎙")}
          {item("/chat", "Global chat", "💬")}
          {me && item(`/u/${me.id}`, "Profile", "👤")}
        </nav>
        <div className="rail-foot">
          {me ? (
            <>
              <Link href={`/u/${me.id}`} className="me-chip">
                <Avatar user={me} size={32} />
                <span>{me.name}</span>
              </Link>
              {me.guest && <button className="btn small" onClick={openLogin}>Save account</button>}
              <button className="btn small ghost" onClick={logout}>Log out</button>
            </>
          ) : me === null ? (
            <button className="btn primary" onClick={() => requireLogin()}>Log in</button>
          ) : null}
        </div>
      </aside>
      <main className="content">{children}</main>
    </div>
  );
}

export function timeOf(at: number) {
  return new Date(at).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}
