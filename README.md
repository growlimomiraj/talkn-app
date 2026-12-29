---
title: DunyaTalk
emoji: 🎙
colorFrom: red
colorTo: yellow
sdk: docker
app_port: 7860
pinned: false
---

# DunyaTalk

Live voice rooms for language practice. People open a room, others join muted, listen, and speak when ready.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Production:

```bash
npm run build
npm start
```

Set `PORT` to change the port. Data (accounts, follows, global chat) is stored in `data/talkn.db` (SQLite, created on first run).

## What is in here

| Part | Where |
| --- | --- |
| Server: JSON API, live rooms, chat, WebRTC signaling | `server.mjs` |
| Voice engine (audio-only WebRTC mesh) | `lib/voice.ts` |
| Login, app frame, shared UI | `lib/app.tsx`, `lib/rooms.tsx`, `lib/chat.tsx` |
| Pages: landing, lobby, room, global chat, profile | `app/` |
| Privacy, terms, contact, password reset, moderation | `app/privacy`, `app/terms`, `app/contact`, `app/reset`, `app/admin` |
| End-to-end check against a running server (never the live site: it creates users) | `node scripts/smoke.mjs http://localhost:3000` |
| Safety checks: limits, reports, bans, reset, deletion (starts its own server) | `npm run build`, then `node scripts/safety.mjs` |

## Going live

**Hosting.** DunyaTalk needs a server that stays running and accepts WebSockets. Serverless hosts such as Vercel or Netlify only serve the pages, so login, rooms, chat and calls all fail there. Use an always-on Node host instead. For Render, this repo includes `render.yaml`:

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/growlimomiraj/talkn-app)

On Render's free plan the service sleeps when idle (the first visit then takes about a minute) and its disk is wiped on each deploy, which resets accounts and global chat. A paid plan with a persistent disk mounted at the app's `data` folder (or `DATA_DIR` pointing at the disk) keeps them.

- **HTTPS is required.** Browsers only allow the microphone on `https://` (or `localhost`). Put the app behind a TLS proxy that also forwards WebSockets.
- **Add a TURN server.** Out of the box only public STUN servers are used, which connects most people but not those behind strict firewalls or some mobile networks. Set `ICE_SERVERS` in `.env` to a JSON list, for example:

  ```
  ICE_SERVERS=[{"urls":"stun:stun.l.google.com:19302"},{"urls":"turn:turn.example.com:3478","username":"user","credential":"pass"}]
  ```
- **Set `SESSION_SECRET`** in `.env` to a long random string (otherwise one is generated into `data/secret`).
- **Moderators.** Set `ADMIN_IDS` to a comma-separated list of user ids (the last part of a profile address, `/u/<id>`). They get a Moderation page with reports, contact messages, open rooms and bans.
- **Password reset emails.** Set `RESEND_API_KEY` (resend.com) and verify the sending domain. `MAIL_FROM` and `SITE_URL` default to dunyatalk.com. Without the key the "Forgot your password?" link stays hidden.
- **Hosted database.** Set `TURSO_URL` and `TURSO_TOKEN` to keep data across restarts on hosts with a temporary disk.
- **Analytics.** Set `NEXT_PUBLIC_GTM_ID` at build time. Visitors in Europe and the UK are asked first.
- **Allowed sources.** `server.mjs` sends a Content-Security-Policy. A new outside script or service (for example another tag added in Tag Manager) must be added there, or browsers block it.
- **One server process.** Live rooms are held in memory, so run a single instance. Rooms close a minute after the last person leaves, and all rooms end if the server restarts.
- **Room size.** Voice is peer-to-peer between everyone in a room, so rooms are capped at 10 seats. Larger rooms need a media server (an SFU such as LiveKit).
