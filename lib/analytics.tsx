"use client";

import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";

// Google Tag Manager container, e.g. GTM-ABC1234. Set at build time; analytics stay off without it.
const GTM_ID = /^GTM-[A-Z0-9]+$/.test(process.env.NEXT_PUBLIC_GTM_ID || "") ? process.env.NEXT_PUBLIC_GTM_ID! : "";
const KEY = "analytics";

/** ask: nothing loads until the visitor answers. */
type State = "off" | "ask" | "on";
let choice: "yes" | "no" | null = null; // fallback when the browser blocks storage
let loaded = false;
const listeners = new Set<() => void>();

/** Europe (including the UK) must opt in first. The device time zone tells us without looking anyone up. */
function mustAsk() {
  const zone = Intl.DateTimeFormat().resolvedOptions().timeZone || "";
  return !zone || /^(UTC|GMT|Etc\/|GB|Europe\/|Arctic\/|Atlantic\/(Canary|Madeira|Azores|Reykjavik|Fa)|Asia\/(Nicosia|Famagusta))/.test(zone);
}
export function analyticsState(): State {
  if (!GTM_ID || typeof window === "undefined") return "off";
  let saved: string | null = choice;
  try {
    saved = localStorage.getItem(KEY) || choice;
  } catch {}
  if (saved === "yes") return "on";
  if (saved === "no") return "off";
  return mustAsk() ? "ask" : "on";
}
function choose(next: "yes" | "no") {
  choice = next;
  try {
    localStorage.setItem(KEY, next);
  } catch {}
  if (next === "no") {
    const base = window.location.hostname.replace(/^www\./, "");
    for (const c of document.cookie.split(";")) {
      const name = c.split("=")[0].trim();
      if (!name.startsWith("_ga")) continue;
      for (const domain of ["", `; domain=${base}`, `; domain=.${base}`]) document.cookie = `${name}=; Max-Age=0; path=/${domain}`;
    }
    // A script that is already running can only be stopped by a fresh page.
    if (loaded) return window.location.reload();
  }
  listeners.forEach((l) => l());
}
const useAnalyticsState = () =>
  useSyncExternalStore<State>(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    analyticsState,
    () => "off",
  );

/** Loads Tag Manager when allowed, and asks first where that is required. */
export function Analytics() {
  const state = useAnalyticsState();
  useEffect(() => {
    if (state !== "on" || loaded || window.location.pathname.startsWith("/reset")) return;
    loaded = true;
    const w = window as unknown as { dataLayer?: object[] };
    (w.dataLayer ||= []).push({ "gtm.start": Date.now(), event: "gtm.js" });
    const script = document.createElement("script");
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtm.js?id=${GTM_ID}`;
    document.head.appendChild(script);
  }, [state]);

  if (state !== "ask") return null;
  return (
    <section className="consent" aria-label="Cookie choice">
      <p>May we use analytics cookies to see which parts of DunyaTalk get used? The site works the same either way. <Link className="link" href="/privacy#cookies">Read more</Link></p>
      <div className="row">
        <button className="btn small" onClick={() => choose("no")}>Decline</button>
        <button className="btn small" onClick={() => choose("yes")}>Allow</button>
      </div>
    </section>
  );
}

/** The switch on the privacy page. */
export function AnalyticsChoice() {
  const state = useAnalyticsState();
  if (!GTM_ID) return null;
  return (
    <p className="row wrap">
      <span>Analytics cookies are <b>{state === "on" ? "on" : "off"}</b> in this browser.</span>
      <button className="btn small" onClick={() => choose(state === "on" ? "no" : "yes")}>{state === "on" ? "Turn off" : "Turn on"}</button>
    </p>
  );
}
