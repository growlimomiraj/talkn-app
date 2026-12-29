"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { api, Logo, useApp, type User } from "@/lib/app";

export default function ResetPage() {
  const router = useRouter();
  const { signedIn, toast } = useApp();
  const token = useRef("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  // Take the one-time token out of the address bar and history right away.
  useEffect(() => {
    if (!window.location.hash) return;
    token.current = window.location.hash.slice(1);
    window.history.replaceState(null, "", "/reset");
  }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      const d = await api<{ user: User }>("/api/auth/reset", { method: "POST", body: { token: token.current, password } });
      signedIn(d.user);
      toast("Password changed. You are logged in.");
      router.push("/rooms");
    } catch (err) {
      setError((err as Error).message);
      setBusy(false);
    }
  }
  return (
    <div className="center-screen">
      <Logo />
      <form className="form prejoin reset" onSubmit={submit}>
        <h1>Choose a new password</h1>
        <label>New password<input type="password" autoComplete="new-password" autoFocus minLength={8} maxLength={200} value={password} onChange={(e) => setPassword(e.target.value)} required /></label>
        <p className="hint">At least 8 characters. This logs you out on your other devices.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <button className="btn primary" disabled={busy}>Save password</button>
        <Link className="link" href="/rooms">Back to rooms</Link>
      </form>
    </div>
  );
}
