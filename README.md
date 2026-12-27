# Talkn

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
| End-to-end check against a running server | `node scripts/smoke.mjs http://localhost:3000` |

## Going live

- **HTTPS is required.** Browsers only allow the microphone on `https://` (or `localhost`). Put the app behind a TLS proxy that also forwards WebSockets.
- **Add a TURN server.** Out of the box only public STUN servers are used, which connects most people but not those behind strict firewalls or some mobile networks. Set `ICE_SERVERS` in `.env` to a JSON list, for example:

  ```
  ICE_SERVERS=[{"urls":"stun:stun.l.google.com:19302"},{"urls":"turn:turn.example.com:3478","username":"user","credential":"pass"}]
  ```
- **Set `SESSION_SECRET`** in `.env` to a long random string (otherwise one is generated into `data/secret`).
- **One server process.** Live rooms are held in memory, so run a single instance. Rooms close a minute after the last person leaves, and all rooms end if the server restarts.
- **Room size.** Voice is peer-to-peer between everyone in a room, which is comfortable up to roughly 8 to 10 speakers. Larger rooms need a media server (an SFU such as LiveKit).
