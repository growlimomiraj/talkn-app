"use client";

import { useState } from "react";
import { api } from "@/lib/app";
import { DocPage } from "@/lib/legal";

export default function ContactPage() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [state, setState] = useState<"idle" | "busy" | "sent">("idle");
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setState("busy");
    setError("");
    try {
      await api("/api/contact", { method: "POST", body: { email, message } });
      setState("sent");
    } catch (err) {
      setError((err as Error).message);
      setState("idle");
    }
  }
  return (
    <DocPage title="Contact us">
      {state === "sent" ? (
        <p role="status">Message sent. We will reply to {email}.</p>
      ) : (
        <>
          <p>Questions, privacy requests, a ban you disagree with, or something broken: write to us here. To report a person, use the Report button on their profile, so we know who you mean.</p>
          <form className="form" onSubmit={submit}>
            <label>Your email<input type="email" value={email} maxLength={120} onChange={(e) => setEmail(e.target.value)} required /></label>
            <label>Message<textarea rows={6} value={message} maxLength={2000} onChange={(e) => setMessage(e.target.value)} required /></label>
            {error && <p className="error" role="alert">{error}</p>}
            <button className="btn primary" disabled={state === "busy"}>Send message</button>
          </form>
        </>
      )}
    </DocPage>
  );
}
