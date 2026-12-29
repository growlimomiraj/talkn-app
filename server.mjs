// DunyaTalk server: Next.js UI + JSON API + realtime (presence, chat, WebRTC signaling).
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'

// `npm start` passes --prod; NODE_ENV must be set before Next.js loads.
if (process.argv.includes('--prod')) process.env.NODE_ENV = 'production'
const { default: next } = await import('next')

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const port = parseInt(process.env.PORT || '3000', 10)
const dev = process.env.NODE_ENV !== 'production'

// ---------- storage ----------
const dataDir = process.env.DATA_DIR || path.join(__dirname, 'data')
fs.mkdirSync(dataDir, { recursive: true })
// With TURSO_URL set, the data lives in a hosted database and survives restarts:
// a local copy is filled from it at boot, reads use the copy, writes go to both.
// Without it (local development) everything is one SQLite file in the data folder.
let db
if (process.env.TURSO_URL) {
  const { default: Database } = await import('libsql')
  db = new Database(path.join(dataDir, 'replica.db'), { syncUrl: process.env.TURSO_URL, authToken: process.env.TURSO_TOKEN || '' })
  db.sync()
  console.log('> Using the hosted database')
} else {
  db = new DatabaseSync(path.join(dataDir, 'talkn.db'))
  db.exec('PRAGMA journal_mode = WAL;')
}
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT UNIQUE, pass TEXT,
    country TEXT DEFAULT '', bio TEXT DEFAULT '', created INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS follows (
    follower TEXT NOT NULL, followee TEXT NOT NULL, created INTEGER NOT NULL,
    PRIMARY KEY (follower, followee)
  );
  CREATE TABLE IF NOT EXISTS global_messages (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, text TEXT NOT NULL, created INTEGER NOT NULL
  );
  CREATE TABLE IF NOT EXISTS blocks (
    blocker TEXT NOT NULL, blocked TEXT NOT NULL, created INTEGER NOT NULL,
    PRIMARY KEY (blocker, blocked)
  );
  CREATE TABLE IF NOT EXISTS dms (
    id TEXT PRIMARY KEY, pair TEXT NOT NULL, sender TEXT NOT NULL, recipient TEXT NOT NULL,
    text TEXT NOT NULL, created INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS dms_pair ON dms (pair, created);
  CREATE INDEX IF NOT EXISTS dms_unread ON dms (recipient, read);
  CREATE TABLE IF NOT EXISTS notifications (
    id TEXT PRIMARY KEY, user_id TEXT NOT NULL, type TEXT NOT NULL, actor TEXT NOT NULL,
    data TEXT DEFAULT '', created INTEGER NOT NULL, read INTEGER NOT NULL DEFAULT 0
  );
  CREATE INDEX IF NOT EXISTS notifications_user ON notifications (user_id, created);
`)
// Columns added after the first release.
for (const col of ["native TEXT DEFAULT ''", "learning TEXT DEFAULT ''", 'last_seen INTEGER DEFAULT 0']) {
  try {
    db.exec(`ALTER TABLE users ADD COLUMN ${col}`)
  } catch {}
}

const secretFile = path.join(dataDir, 'secret')
if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile, crypto.randomBytes(32).toString('hex'))
const SECRET = process.env.SESSION_SECRET || fs.readFileSync(secretFile, 'utf8').trim()

// ---------- helpers ----------
const uid = () => crypto.randomBytes(9).toString('base64url')
const clean = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max)
const sign = (id) => `${id}.${crypto.createHmac('sha256', SECRET).update(id).digest('base64url')}`
function unsign(token) {
  if (!token) return null
  const i = token.lastIndexOf('.')
  if (i < 1) return null
  const id = token.slice(0, i)
  const a = Buffer.from(sign(id))
  const b = Buffer.from(token)
  return a.length === b.length && crypto.timingSafeEqual(a, b) ? id : null
}
function parseCookies(header = '') {
  const out = {}
  for (const part of header.split(';')) {
    const i = part.indexOf('=')
    if (i > 0) out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim())
  }
  return out
}
function hashPassword(password, salt = crypto.randomBytes(16).toString('hex')) {
  return `${salt}:${crypto.scryptSync(password, salt, 32).toString('hex')}`
}
function checkPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':')
  if (!salt || !hash) return false
  const a = Buffer.from(hash, 'hex')
  const b = crypto.scryptSync(password, salt, 32)
  return a.length === b.length && crypto.timingSafeEqual(a, b)
}

const USER_COLS = 'id, name, email, country, bio, native, learning, last_seen, created'
const qUser = db.prepare(`SELECT ${USER_COLS} FROM users WHERE id = ?`)
const qFollowers = db.prepare('SELECT COUNT(*) AS n FROM follows WHERE followee = ?')
const qFollowing = db.prepare('SELECT COUNT(*) AS n FROM follows WHERE follower = ?')
const qIsFollowing = db.prepare('SELECT 1 AS x FROM follows WHERE follower = ? AND followee = ?')

const qBlock = db.prepare('SELECT 1 AS x FROM blocks WHERE blocker = ? AND blocked = ?')
const isFollowing = (a, b) => !!qIsFollowing.get(a, b)
const isFriend = (a, b) => isFollowing(a, b) && isFollowing(b, a)
const blockedEither = (a, b) => !!qBlock.get(a, b) || !!qBlock.get(b, a)
const pairOf = (a, b) => [a, b].sort().join(':')

// Who is connected right now: user id -> number of open sockets.
const online = new Map()
const isOnline = (id) => online.has(id)

function publicUser(u) {
  if (!u) return null
  return {
    id: u.id, name: u.name, country: u.country || '', bio: u.bio || '',
    native: u.native || '', learning: u.learning || '', guest: !u.email, created: u.created,
  }
}
/** A user as shown in lists: adds presence and how the viewer relates to them. */
function person(u, viewerId) {
  return {
    ...publicUser(u),
    online: isOnline(u.id),
    room: currentRoomOf(u.id),
    isFollowing: viewerId ? isFollowing(viewerId, u.id) : false,
    followsMe: viewerId ? isFollowing(u.id, viewerId) : false,
  }
}
function userFromCookie(cookieHeader) {
  const id = unsign(parseCookies(cookieHeader).tk)
  return id ? qUser.get(id) || null : null
}
function profile(u, viewerId) {
  return {
    ...publicUser(u),
    followers: qFollowers.get(u.id).n,
    following: qFollowing.get(u.id).n,
    isFollowing: viewerId ? isFollowing(viewerId, u.id) : false,
    followsMe: viewerId ? isFollowing(u.id, viewerId) : false,
    blocked: viewerId ? !!qBlock.get(viewerId, u.id) : false,
    canMessage: viewerId ? viewerId !== u.id && isFriend(viewerId, u.id) && !blockedEither(viewerId, u.id) : false,
    online: isOnline(u.id),
    lastSeen: u.last_seen || 0,
    room: currentRoomOf(u.id),
  }
}

// ---------- inbox: notifications and direct messages ----------
const qUnreadDm = db.prepare('SELECT COUNT(*) AS n FROM dms WHERE recipient = ? AND read = 0')
const qUnreadNote = db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0')
const inboxCounts = (id) => ({ messages: qUnreadDm.get(id).n, notifications: qUnreadNote.get(id).n })
let io = null
const toUser = (id, event, payload) => io?.to(`user:${id}`).emit(event, payload)
const pushInbox = (id) => toUser(id, 'inbox', inboxCounts(id))

function notify(userId, type, actor, data = {}) {
  if (userId === actor.id || blockedEither(userId, actor.id)) return
  const note = { id: uid(), type, actor: publicUser(actor), data, at: Date.now(), read: false }
  db.prepare('INSERT INTO notifications (id, user_id, type, actor, data, created) VALUES (?, ?, ?, ?, ?, ?)')
    .run(note.id, userId, type, actor.id, JSON.stringify(data), note.at)
  // Keep the list short. Checked on a read first, because writes are the slow part.
  if (db.prepare('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ?').get(userId).n > 120) {
    db.prepare(`DELETE FROM notifications WHERE user_id = ? AND id NOT IN
                (SELECT id FROM notifications WHERE user_id = ? ORDER BY created DESC LIMIT 100)`).run(userId, userId)
  }
  toUser(userId, 'notify', note)
  pushInbox(userId)
}
/** Mark everything `from` sent to `me` as read. Returns true if anything changed. */
const qUnreadFrom = db.prepare('SELECT 1 AS x FROM dms WHERE recipient = ? AND sender = ? AND read = 0 LIMIT 1')
function markRead(me, from) {
  if (!qUnreadFrom.get(me, from)) return false
  db.prepare('UPDATE dms SET read = 1 WHERE recipient = ? AND sender = ? AND read = 0').run(me, from)
  return true
}
const dmRow = (r) => ({ id: r.id, from: r.sender, to: r.recipient, text: r.text, at: r.created, read: !!r.read })

// ---------- live rooms (in memory) ----------
const ADJ = ['brisk', 'calm', 'bright', 'merry', 'quiet', 'bold', 'sunny', 'witty', 'gentle', 'keen', 'lively', 'mellow']
const NOUN = ['harbor', 'meadow', 'lantern', 'orchard', 'summit', 'river', 'canyon', 'garden', 'bridge', 'island', 'forest', 'plaza']
const pick = (a) => a[crypto.randomInt(a.length)]
const LEVELS = ['Any level', 'Beginner', 'Intermediate', 'Advanced']
const rooms = new Map() // slug -> room
const EMPTY_ROOM_TTL = 60_000

function publicRoom(r) {
  return {
    slug: r.slug, name: r.name, language: r.language, level: r.level, topic: r.topic,
    max: r.max, ownerId: r.ownerId, createdAt: r.createdAt, locked: r.locked,
    participants: [...r.participants.values()].map((p) => ({
      ...p.user, muted: p.muted, hand: p.hand, speaking: p.speaking, joinedAt: p.joinedAt,
    })),
  }
}
function currentRoomOf(userId) {
  for (const r of rooms.values()) if (r.participants.has(userId)) return { slug: r.slug, name: r.name }
  return null
}
function createRoom(owner, body) {
  let slug
  do slug = `${pick(ADJ)}-${pick(NOUN)}-${crypto.randomBytes(2).toString('hex')}`
  while (rooms.has(slug))
  const room = {
    slug,
    name: clean(body.name, 60) || `${owner.name}'s room`,
    language: clean(body.language, 30) || 'English',
    level: LEVELS.includes(body.level) ? body.level : 'Any level',
    topic: clean(body.topic, 120),
    max: Math.min(25, Math.max(2, parseInt(body.max, 10) || 10)),
    ownerId: owner.id,
    createdAt: Date.now(),
    participants: new Map(),
    messages: [],
    locked: false,
    banned: new Set(),
    emptyTimer: null,
  }
  rooms.set(slug, room)
  scheduleEmptyCheck(room)
  return room
}
function scheduleEmptyCheck(room) {
  clearTimeout(room.emptyTimer)
  if (room.participants.size > 0) return
  room.emptyTimer = setTimeout(() => {
    if (room.participants.size === 0) {
      rooms.delete(room.slug)
      pushLobby()
    }
  }, EMPTY_ROOM_TTL)
}

// ---------- HTTP API ----------
function send(res, status, body, headers = {}) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers })
  res.end(JSON.stringify(body))
}
function readJson(req) {
  return new Promise((resolve) => {
    let raw = ''
    req.on('data', (c) => {
      raw += c
      if (raw.length > 20_000) req.destroy()
    })
    req.on('end', () => {
      try {
        resolve(raw ? JSON.parse(raw) : {})
      } catch {
        resolve({})
      }
    })
    req.on('error', () => resolve({}))
  })
}
const sessionCookie = (id) =>
  `tk=${encodeURIComponent(sign(id))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 90}${dev ? '' : '; Secure'}`

const iceServers = (() => {
  try {
    if (process.env.ICE_SERVERS) return JSON.parse(process.env.ICE_SERVERS)
  } catch {}
  return [{ urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] }]
})()

async function api(req, res, url) {
  const p = url.pathname
  const m = req.method
  const me = userFromCookie(req.headers.cookie)

  if (p === '/api/me' && m === 'GET') return send(res, 200, { user: me ? { ...publicUser(me), email: me.email } : null })
  if (p === '/api/config' && m === 'GET') return send(res, 200, { iceServers, levels: LEVELS })

  if (p === '/api/auth/guest' && m === 'POST') {
    const b = await readJson(req)
    const name = clean(b.name, 24)
    if (name.length < 2) return send(res, 400, { error: 'Pick a name with at least 2 characters.' })
    const id = uid()
    db.prepare('INSERT INTO users (id, name, created) VALUES (?, ?, ?)').run(id, name, Date.now())
    return send(res, 200, { user: publicUser(qUser.get(id)) }, { 'Set-Cookie': sessionCookie(id) })
  }
  if (p === '/api/auth/signup' && m === 'POST') {
    const b = await readJson(req)
    const name = clean(b.name, 24)
    const email = clean(b.email, 120).toLowerCase()
    const password = String(b.password || '')
    if (name.length < 2) return send(res, 400, { error: 'Pick a name with at least 2 characters.' })
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return send(res, 400, { error: 'Enter a valid email address.' })
    if (password.length < 8) return send(res, 400, { error: 'Password must be at least 8 characters.' })
    if (db.prepare('SELECT 1 AS x FROM users WHERE email = ?').get(email))
      return send(res, 409, { error: 'An account with this email already exists. Log in instead.' })
    // A guest who signs up keeps their identity.
    const id = me && !me.email ? me.id : uid()
    if (id === me?.id) db.prepare('UPDATE users SET name = ?, email = ?, pass = ? WHERE id = ?').run(name, email, hashPassword(password), id)
    else db.prepare('INSERT INTO users (id, name, email, pass, created) VALUES (?, ?, ?, ?, ?)').run(id, name, email, hashPassword(password), Date.now())
    return send(res, 200, { user: publicUser(qUser.get(id)) }, { 'Set-Cookie': sessionCookie(id) })
  }
  if (p === '/api/auth/login' && m === 'POST') {
    const b = await readJson(req)
    const row = db.prepare('SELECT id, pass FROM users WHERE email = ?').get(clean(b.email, 120).toLowerCase())
    if (!row || !checkPassword(String(b.password || ''), row.pass)) return send(res, 401, { error: 'Wrong email or password.' })
    return send(res, 200, { user: publicUser(qUser.get(row.id)) }, { 'Set-Cookie': sessionCookie(row.id) })
  }
  if (p === '/api/auth/logout' && m === 'POST')
    return send(res, 200, { ok: true }, { 'Set-Cookie': 'tk=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' })

  if (p === '/api/me' && m === 'PATCH') {
    if (!me) return send(res, 401, { error: 'Log in first.' })
    const b = await readJson(req)
    const name = clean(b.name, 24)
    if (name.length < 2) return send(res, 400, { error: 'Pick a name with at least 2 characters.' })
    db.prepare('UPDATE users SET name = ?, country = ?, bio = ?, native = ?, learning = ? WHERE id = ?')
      .run(name, clean(b.country, 40), clean(b.bio, 200), clean(b.native, 30), clean(b.learning, 30), me.id)
    return send(res, 200, { user: publicUser(qUser.get(me.id)) })
  }

  if (p === '/api/rooms' && m === 'GET') return send(res, 200, { rooms: [...rooms.values()].map(publicRoom) })
  if (p === '/api/rooms' && m === 'POST') {
    if (!me) return send(res, 401, { error: 'Log in to create a room.' })
    const room = createRoom(me, await readJson(req))
    pushLobby()
    return send(res, 200, { room: publicRoom(room) })
  }
  let match = p.match(/^\/api\/rooms\/([a-z0-9-]+)$/)
  if (match && m === 'GET') {
    const room = rooms.get(match[1])
    return room ? send(res, 200, { room: publicRoom(room) }) : send(res, 404, { error: 'This room has ended.' })
  }

  match = p.match(/^\/api\/users\/([\w-]+)$/)
  if (match && m === 'GET') {
    const u = qUser.get(match[1])
    return u ? send(res, 200, { profile: profile(u, me?.id) }) : send(res, 404, { error: 'User not found.' })
  }
  match = p.match(/^\/api\/users\/([\w-]+)\/follow$/)
  if (match && m === 'POST') {
    if (!me) return send(res, 401, { error: 'Log in to follow people.' })
    const u = qUser.get(match[1])
    if (!u || u.id === me.id) return send(res, 400, { error: 'You cannot follow this user.' })
    if (isFollowing(me.id, u.id)) db.prepare('DELETE FROM follows WHERE follower = ? AND followee = ?').run(me.id, u.id)
    else {
      if (blockedEither(me.id, u.id)) return send(res, 403, { error: 'You cannot follow this user.' })
      db.prepare('INSERT INTO follows (follower, followee, created) VALUES (?, ?, ?)').run(me.id, u.id, Date.now())
      notify(u.id, isFollowing(u.id, me.id) ? 'friend' : 'follow', me)
    }
    return send(res, 200, { profile: profile(u, me.id) })
  }
  match = p.match(/^\/api\/users\/([\w-]+)\/(followers|following)$/)
  if (match && m === 'GET') {
    const [a, b] = match[2] === 'followers' ? ['follower', 'followee'] : ['followee', 'follower']
    const rows = db.prepare(`SELECT ${USER_COLS} FROM users WHERE id IN (SELECT ${a} FROM follows WHERE ${b} = ?) LIMIT 200`).all(match[1])
    return send(res, 200, { people: rows.map((u) => person(u, me?.id)) })
  }
  match = p.match(/^\/api\/users\/([\w-]+)\/block$/)
  if (match && m === 'POST') {
    if (!me) return send(res, 401, { error: 'Log in first.' })
    const u = qUser.get(match[1])
    if (!u || u.id === me.id) return send(res, 400, { error: 'You cannot block this user.' })
    if (qBlock.get(me.id, u.id)) db.prepare('DELETE FROM blocks WHERE blocker = ? AND blocked = ?').run(me.id, u.id)
    else {
      db.prepare('INSERT INTO blocks (blocker, blocked, created) VALUES (?, ?, ?)').run(me.id, u.id, Date.now())
      db.prepare('DELETE FROM follows WHERE (follower = ? AND followee = ?) OR (follower = ? AND followee = ?)').run(me.id, u.id, u.id, me.id)
    }
    return send(res, 200, { profile: profile(u, me.id) })
  }

  // People: search by name, or (with no search) whoever is online now, then newest members.
  if (p === '/api/people' && m === 'GET') {
    const q = clean(url.searchParams.get('q'), 40)
    let rows
    if (q) {
      rows = db.prepare(`SELECT ${USER_COLS} FROM users WHERE name LIKE ? ESCAPE '!' ORDER BY (email IS NULL), created DESC LIMIT 60`)
        .all(`%${q.replace(/[!%_]/g, '!$&')}%`)
    } else {
      const ids = [...online.keys()].slice(0, 60)
      rows = ids.map((id) => qUser.get(id)).filter(Boolean)
      if (rows.length < 30) {
        const have = new Set(ids)
        rows.push(...db.prepare(`SELECT ${USER_COLS} FROM users WHERE email IS NOT NULL ORDER BY created DESC LIMIT 40`).all().filter((u) => !have.has(u.id)))
      }
    }
    const people = rows.filter((u) => u.id !== me?.id && !(me && blockedEither(me.id, u.id))).slice(0, 60).map((u) => person(u, me?.id))
    return send(res, 200, { people })
  }

  // Everything below belongs to the signed-in user.
  if (p === '/api/inbox' && m === 'GET') return send(res, 200, me ? inboxCounts(me.id) : { messages: 0, notifications: 0 })
  if (p === '/api/friends' && m === 'GET') {
    if (!me) return send(res, 401, { error: 'Log in first.' })
    const rows = db.prepare(`SELECT ${USER_COLS} FROM users WHERE id IN (SELECT followee FROM follows WHERE follower = ?)
                             AND id IN (SELECT follower FROM follows WHERE followee = ?) LIMIT 300`).all(me.id, me.id)
    return send(res, 200, { people: rows.map((u) => person(u, me.id)).sort((a, b) => Number(b.online) - Number(a.online) || a.name.localeCompare(b.name)) })
  }
  if (p === '/api/notifications' && m === 'GET') {
    if (!me) return send(res, 401, { error: 'Log in first.' })
    const rows = db.prepare('SELECT * FROM notifications WHERE user_id = ? ORDER BY created DESC LIMIT 60').all(me.id)
    const items = rows.map((r) => {
      const actor = qUser.get(r.actor)
      let data = {}
      try {
        data = JSON.parse(r.data || '{}')
      } catch {}
      return actor && { id: r.id, type: r.type, actor: person(actor, me.id), data, at: r.created, read: !!r.read }
    }).filter(Boolean)
    return send(res, 200, { items })
  }
  if (p === '/api/notifications/read' && m === 'POST') {
    if (!me) return send(res, 401, { error: 'Log in first.' })
    if (qUnreadNote.get(me.id).n) db.prepare('UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0').run(me.id)
    pushInbox(me.id)
    return send(res, 200, inboxCounts(me.id))
  }
  if (p === '/api/dm' && m === 'GET') {
    if (!me) return send(res, 401, { error: 'Log in first.' })
    const rows = db.prepare('SELECT * FROM dms WHERE sender = ? OR recipient = ? ORDER BY created DESC LIMIT 2000').all(me.id, me.id)
    const seen = new Map()
    for (const r of rows) {
      const other = r.sender === me.id ? r.recipient : r.sender
      if (!seen.has(other)) seen.set(other, { last: dmRow(r), unread: 0 })
      if (r.recipient === me.id && !r.read) seen.get(other).unread++
    }
    const conversations = [...seen].map(([id, c]) => {
      const u = qUser.get(id)
      return u && { peer: person(u, me.id), last: c.last, unread: c.unread, canMessage: isFriend(me.id, id) && !blockedEither(me.id, id) }
    }).filter(Boolean)
    return send(res, 200, { conversations })
  }
  match = p.match(/^\/api\/dm\/([\w-]+)$/)
  if (match && m === 'GET') {
    if (!me) return send(res, 401, { error: 'Log in first.' })
    const u = qUser.get(match[1])
    if (!u || u.id === me.id) return send(res, 404, { error: 'User not found.' })
    const messages = db.prepare('SELECT * FROM dms WHERE pair = ? ORDER BY created DESC LIMIT 200').all(pairOf(me.id, u.id)).reverse().map(dmRow)
    if (markRead(me.id, u.id)) {
      pushInbox(me.id)
      toUser(u.id, 'dm:read', { by: me.id })
    }
    return send(res, 200, { peer: profile(u, me.id), messages })
  }
  return send(res, 404, { error: 'Not found.' })
}

// ---------- boot ----------
const app = next({ dev })
const handle = app.getRequestHandler()
await app.prepare()
const upgrade = app.getUpgradeHandler()

const server = createServer((req, res) => {
  const url = new URL(req.url, 'http://x')
  if (url.pathname.startsWith('/api/')) {
    api(req, res, url).catch((err) => {
      console.error(err)
      if (!res.headersSent) send(res, 500, { error: 'Something went wrong.' })
    })
  } else handle(req, res)
})
server.on('upgrade', (req, socket, head) => {
  if (!req.url.startsWith('/socket.io')) upgrade(req, socket, head)
})

// ---------- realtime ----------
io = new Server(server, { destroyUpgrade: false, maxHttpBufferSize: 100_000 })

let lobbyTimer = null
function pushLobby() {
  if (lobbyTimer) return
  lobbyTimer = setTimeout(() => {
    lobbyTimer = null
    io.to('lobby').emit('lobby:rooms', [...rooms.values()].map(publicRoom))
  }, 150)
}
const pushRoom = (room) => {
  io.to(`room:${room.slug}`).emit('room:state', publicRoom(room))
  pushLobby()
}
const pushOnline = () => io.to('global').emit('global:online', io.of('/').adapter.rooms.get('global')?.size || 0)

function allow(socket, key, limit, windowMs) {
  const now = Date.now()
  const bucket = (socket.data.rate[key] ||= [])
  while (bucket.length && now - bucket[0] > windowMs) bucket.shift()
  if (bucket.length >= limit) return false
  bucket.push(now)
  return true
}

function leaveRoom(socket, reason) {
  const slug = socket.data.slug
  if (!slug) return
  socket.data.slug = null
  socket.leave(`room:${slug}`)
  const room = rooms.get(slug)
  const me = socket.data.user
  if (!room || !me) return
  const p = room.participants.get(me.id)
  if (!p || p.socketId !== socket.id) return // replaced by a newer tab
  room.participants.delete(me.id)
  if (room.ownerId === me.id && room.participants.size > 0) {
    room.ownerId = [...room.participants.values()].sort((a, b) => a.joinedAt - b.joinedAt)[0].user.id
  }
  if (reason) socket.emit('room:closed', { reason })
  pushRoom(room)
  scheduleEmptyCheck(room)
}

io.on('connection', (socket) => {
  const u = userFromCookie(socket.handshake.headers.cookie)
  socket.data.user = publicUser(u)
  socket.data.rate = {}
  if (u) {
    socket.join(`user:${u.id}`)
    online.set(u.id, (online.get(u.id) || 0) + 1)
  }
  const roomOf = () => (socket.data.slug ? rooms.get(socket.data.slug) : null)
  const meIn = (room) => room?.participants.get(socket.data.user?.id)

  socket.on('lobby:subscribe', () => {
    socket.join('lobby')
    socket.emit('lobby:rooms', [...rooms.values()].map(publicRoom))
  })
  socket.on('lobby:unsubscribe', () => socket.leave('lobby'))

  socket.on('room:join', ({ slug } = {}, ack) => {
    if (typeof ack !== 'function') return
    const me = socket.data.user
    if (!me) return ack({ error: 'Log in to join a room.' })
    const room = rooms.get(String(slug))
    if (!room) return ack({ error: 'This room has ended.' })
    if (room.banned.has(me.id)) return ack({ error: 'The host removed you from this room.' })
    const existing = room.participants.get(me.id)
    if (!existing && room.locked && room.ownerId !== me.id) return ack({ error: 'The host locked this room. Nobody new can join right now.' })
    if (!existing && room.participants.size >= room.max) return ack({ error: 'This room is full.' })
    if (socket.data.slug && socket.data.slug !== room.slug) leaveRoom(socket)
    if (existing && existing.socketId !== socket.id) {
      const old = io.sockets.sockets.get(existing.socketId)
      if (old) {
        old.data.slug = null
        old.leave(`room:${room.slug}`)
        old.emit('room:closed', { reason: 'You joined this room from another tab.' })
      }
    }
    // Refresh the profile in case the name changed since the socket connected.
    const fresh = publicUser(qUser.get(me.id)) || me
    socket.data.user = fresh
    const others = [...room.participants.keys()].filter((id) => id !== me.id)
    room.participants.set(me.id, { user: fresh, socketId: socket.id, muted: true, hand: false, speaking: false, joinedAt: existing?.joinedAt || Date.now() })
    if (!room.participants.has(room.ownerId)) room.ownerId = me.id
    clearTimeout(room.emptyTimer)
    socket.data.slug = room.slug
    socket.join(`room:${room.slug}`)
    ack({ room: publicRoom(room), messages: room.messages, peers: others })
    pushRoom(room)
  })

  socket.on('room:leave', () => leaveRoom(socket))

  // WebRTC signaling relay between two participants of the same room.
  socket.on('rtc:signal', ({ to, data } = {}) => {
    const room = roomOf()
    const target = room?.participants.get(String(to))
    if (!meIn(room) || !target || !data) return
    io.to(target.socketId).emit('rtc:signal', { from: socket.data.user.id, data })
  })

  socket.on('room:mute', ({ muted } = {}) => {
    const room = roomOf()
    const p = meIn(room)
    if (!p) return
    p.muted = !!muted
    if (p.muted) p.speaking = false
    pushRoom(room)
  })
  socket.on('room:hand', ({ raised } = {}) => {
    const room = roomOf()
    const p = meIn(room)
    if (!p) return
    p.hand = !!raised
    pushRoom(room)
  })
  socket.on('room:speaking', ({ speaking } = {}) => {
    const room = roomOf()
    const p = meIn(room)
    if (!p || p.muted || p.speaking === !!speaking) return
    p.speaking = !!speaking
    socket.to(`room:${room.slug}`).emit('room:speaking', { userId: p.user.id, speaking: p.speaking })
  })
  socket.on('room:reaction', ({ emoji } = {}) => {
    const room = roomOf()
    if (!meIn(room) || !allow(socket, 'react', 8, 5000)) return
    io.to(`room:${room.slug}`).emit('room:reaction', { userId: socket.data.user.id, emoji: clean(emoji, 8) })
  })
  socket.on('room:chat', ({ text } = {}) => {
    const room = roomOf()
    const p = meIn(room)
    const body = clean(text, 500)
    if (!p || !body) return
    if (!allow(socket, 'chat', 6, 5000)) return socket.emit('room:notice', 'You are sending messages too fast.')
    const msg = { id: uid(), user: p.user, text: body, at: Date.now() }
    room.messages.push(msg)
    if (room.messages.length > 200) room.messages.shift()
    io.to(`room:${room.slug}`).emit('room:chat', msg)
  })
  socket.on('room:typing', () => {
    const room = roomOf()
    if (meIn(room) && allow(socket, 'typing', 3, 3000)) socket.to(`room:${room.slug}`).emit('room:typing', { userId: socket.data.user.id, name: socket.data.user.name })
  })

  // Host controls.
  const asHost = (fn) => (payload = {}) => {
    const room = roomOf()
    if (!meIn(room) || room.ownerId !== socket.data.user.id) return
    fn(room, payload)
  }
  socket.on('host:update', asHost((room, b) => {
    room.name = clean(b.name, 60) || room.name
    room.topic = clean(b.topic, 120)
    room.language = clean(b.language, 30) || room.language
    if (LEVELS.includes(b.level)) room.level = b.level
    const max = parseInt(b.max, 10)
    if (max) room.max = Math.min(25, Math.max(room.participants.size, 2, max))
    if (typeof b.locked === 'boolean') room.locked = b.locked
    pushRoom(room)
  }))
  socket.on('host:mute', asHost((room, { userId }) => {
    const p = room.participants.get(String(userId))
    if (!p) return
    p.muted = true
    p.speaking = false
    io.to(p.socketId).emit('room:force-mute')
    pushRoom(room)
  }))
  socket.on('host:kick', asHost((room, { userId }) => {
    const p = room.participants.get(String(userId))
    if (!p || p.user.id === room.ownerId) return
    room.banned.add(p.user.id)
    const target = io.sockets.sockets.get(p.socketId)
    if (target) leaveRoom(target, 'The host removed you from this room.')
    else {
      room.participants.delete(p.user.id)
      pushRoom(room)
    }
  }))
  socket.on('host:transfer', asHost((room, { userId }) => {
    if (!room.participants.has(String(userId))) return
    room.ownerId = String(userId)
    pushRoom(room)
  }))
  socket.on('host:delete-message', asHost((room, { id }) => {
    room.messages = room.messages.filter((x) => x.id !== id)
    io.to(`room:${room.slug}`).emit('room:chat:deleted', { id })
  }))

  // Invite a friend into the room you are in.
  socket.on('room:invite', ({ userId } = {}, ack) => {
    const room = roomOf()
    const me = socket.data.user
    const reply = typeof ack === 'function' ? ack : () => {}
    if (!meIn(room)) return reply({ error: 'Join the room first.' })
    const target = qUser.get(String(userId))
    if (!target || !isFriend(me.id, target.id)) return reply({ error: 'You can invite people once you follow each other.' })
    if (room.participants.has(target.id)) return reply({ error: `${target.name} is already here.` })
    if (!allow(socket, 'invite', 6, 30_000)) return reply({ error: 'You are sending invites too fast.' })
    notify(target.id, 'invite', me, { slug: room.slug, name: room.name })
    reply({ ok: true })
  })

  // Direct messages: only between two people who follow each other.
  socket.on('dm:send', ({ to, text } = {}, ack) => {
    const me = socket.data.user
    const reply = typeof ack === 'function' ? ack : () => {}
    const body = clean(text, 1000)
    if (!me) return reply({ error: 'Log in first.' })
    const target = qUser.get(String(to))
    if (!target || target.id === me.id || !body) return reply({ error: 'Message could not be sent.' })
    if (blockedEither(me.id, target.id)) return reply({ error: 'You cannot message this person.' })
    if (!isFriend(me.id, target.id)) return reply({ error: 'You can message each other once you both follow each other.' })
    if (!allow(socket, 'dm', 12, 10_000)) return reply({ error: 'You are sending messages too fast.' })
    const msg = { id: uid(), from: me.id, to: target.id, text: body, at: Date.now(), read: false }
    db.prepare('INSERT INTO dms (id, pair, sender, recipient, text, created) VALUES (?, ?, ?, ?, ?, ?)')
      .run(msg.id, pairOf(me.id, target.id), me.id, target.id, body, msg.at)
    const payload = { message: msg, user: publicUser(qUser.get(me.id)) || me }
    toUser(target.id, 'dm:message', payload)
    socket.to(`user:${me.id}`).emit('dm:message', payload) // my other tabs
    pushInbox(target.id)
    reply({ message: msg })
  })
  socket.on('dm:read', ({ from } = {}) => {
    const me = socket.data.user
    if (!me || !from) return
    if (markRead(me.id, String(from))) {
      pushInbox(me.id)
      toUser(String(from), 'dm:read', { by: me.id })
    }
  })
  socket.on('dm:typing', ({ to } = {}) => {
    const me = socket.data.user
    if (me && to && allow(socket, 'dmtyping', 3, 3000) && isFriend(me.id, String(to))) toUser(String(to), 'dm:typing', { from: me.id })
  })

  // Global chat.
  socket.on('global:subscribe', (_, ack) => {
    socket.join('global')
    const rows = db
      .prepare(`SELECT g.id, g.text, g.created AS at, u.id AS uid, u.name, u.country, u.email
                FROM global_messages g JOIN users u ON u.id = g.user_id ORDER BY g.created DESC LIMIT 80`)
      .all()
      .reverse()
      .map((r) => ({ id: r.id, text: r.text, at: r.at, user: { id: r.uid, name: r.name, country: r.country || '', guest: !r.email } }))
    if (typeof ack === 'function') ack({ messages: rows })
    pushOnline()
  })
  socket.on('global:unsubscribe', () => {
    socket.leave('global')
    pushOnline()
  })
  socket.on('global:send', ({ text } = {}) => {
    const me = socket.data.user
    const body = clean(text, 500)
    if (!me || !body) return
    if (!allow(socket, 'global', 5, 8000)) return socket.emit('global:notice', 'You are sending messages too fast.')
    const msg = { id: uid(), text: body, at: Date.now(), user: publicUser(qUser.get(me.id)) || me }
    db.prepare('INSERT INTO global_messages (id, user_id, text, created) VALUES (?, ?, ?, ?)').run(msg.id, me.id, body, msg.at)
    io.to('global').emit('global:message', msg)
  })

  socket.on('disconnecting', () => leaveRoom(socket))
  socket.on('disconnect', () => {
    pushOnline()
    if (!u) return
    const left = (online.get(u.id) || 1) - 1
    if (left > 0) online.set(u.id, left)
    else {
      online.delete(u.id)
      db.prepare('UPDATE users SET last_seen = ? WHERE id = ?').run(Date.now(), u.id)
    }
  })
})

server.listen(port, () => console.log(`> DunyaTalk ready on http://localhost:${port} (${dev ? 'development' : 'production'})`))
