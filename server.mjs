// DunyaTalk server: Next.js UI + JSON API + realtime (presence, chat, WebRTC signaling).
import { createServer } from 'node:http'
import { DatabaseSync } from 'node:sqlite'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { Server } from 'socket.io'
import { Anthropic, BOT_USERS, botReply, botsOn, chooseBot } from './bots.mjs'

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
  CREATE TABLE IF NOT EXISTS reports (
    id TEXT PRIMARY KEY, reporter TEXT DEFAULT '', target TEXT DEFAULT '', reason TEXT NOT NULL,
    details TEXT DEFAULT '', context TEXT DEFAULT '', created INTEGER NOT NULL, status TEXT NOT NULL DEFAULT 'open'
  );
  CREATE TABLE IF NOT EXISTS ip_bans (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, until INTEGER NOT NULL);
  CREATE TABLE IF NOT EXISTS password_resets (hash TEXT PRIMARY KEY, user_id TEXT NOT NULL, expires INTEGER NOT NULL);
`)
// Columns added after the first release.
for (const col of ["native TEXT DEFAULT ''", "learning TEXT DEFAULT ''", 'last_seen INTEGER DEFAULT 0', 'banned INTEGER DEFAULT 0', 'sv INTEGER DEFAULT 0']) {
  try {
    db.exec(`ALTER TABLE users ADD COLUMN ${col}`)
  } catch {}
}

const secretFile = path.join(dataDir, 'secret')
if (!fs.existsSync(secretFile)) fs.writeFileSync(secretFile, crypto.randomBytes(32).toString('hex'))
const SECRET = process.env.SESSION_SECRET || fs.readFileSync(secretFile, 'utf8').trim()

// ---------- helpers ----------
const uid = () => crypto.randomBytes(9).toString('base64url')
const clean = (v, max) => (typeof v === 'string' || typeof v === 'number' ? String(v) : '').replace(/\s+/g, ' ').trim().slice(0, max)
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
    if (i < 1) continue
    try {
      out[part.slice(0, i).trim()] = decodeURIComponent(part.slice(i + 1).trim())
    } catch {} // not a cookie we wrote
  }
  return out
}
// A session is the signed user id. After a password reset the user's session version (sv)
// goes up and is added to it, which signs out every older session.
const sessionOf = (u) => (u.sv ? `${u.id}~${u.sv}` : u.id)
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

const USER_COLS = 'id, name, email, country, bio, native, learning, last_seen, created, banned, sv'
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
  const session = unsign(parseCookies(cookieHeader).tk)
  const u = session ? qUser.get(session.split('~')[0]) : null
  return u && !u.banned && sessionOf(u) === session ? u : null
}
// Moderators, by user id (not email: sign-up does not prove who owns an address).
const ADMIN_IDS = new Set((process.env.ADMIN_IDS || '').split(',').map((x) => x.trim()).filter(Boolean))
const isAdmin = (id) => !!id && ADMIN_IDS.has(id)
/** What a person sees about their own account. */
const selfUser = (u) => ({ ...publicUser(u), email: u.email, admin: isAdmin(u.id) })

// ---------- limits ----------
// Render puts Cloudflare in front of the app, and Cloudflare sets this header itself.
const ipOf = (headers, sock) => String(headers['cf-connecting-ip'] || headers['x-forwarded-for']?.split(',')[0] || sock?.remoteAddress || '').trim()
const hashIp = (ip) => crypto.createHmac('sha256', SECRET).update(`ip:${ip}`).digest('base64url').slice(0, 22)
const lastIp = new Map() // user id -> hashed address of their latest visit, kept in memory only
const hits = new Map()
const MIN = 60_000
/** Count one attempt. Returns false once there were `limit` attempts within the window. */
function hit(key, limit, windowMs) {
  const now = Date.now()
  const list = (hits.get(key)?.list || []).filter((t) => now - t < windowMs)
  const ok = list.length < limit
  if (ok) list.push(now)
  hits.set(key, { list, until: now + windowMs })
  return ok
}
const spent = (key, limit, windowMs) => (hits.get(key)?.list || []).filter((t) => Date.now() - t < windowMs).length >= limit
setInterval(() => {
  for (const [k, v] of hits) if (v.until < Date.now()) hits.delete(k)
}, 5 * MIN).unref()

// ---------- email (Resend) ----------
const MAIL_KEY = process.env.RESEND_API_KEY || ''
const MAIL_URL = process.env.MAIL_API_URL || 'https://api.resend.com/emails'
const MAIL_FROM = process.env.MAIL_FROM || 'DunyaTalk <no-reply@dunyatalk.com>'
const SITE_URL = (process.env.SITE_URL || (dev ? `http://localhost:${port}` : 'https://dunyatalk.com')).replace(/\/$/, '')
async function sendMail(to, subject, text) {
  const r = await fetch(MAIL_URL, {
    method: 'POST',
    headers: { Authorization: `Bearer ${MAIL_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ from: MAIL_FROM, to: [to], subject, text }),
  })
  if (!r.ok) throw new Error(`Email was not sent: ${r.status} ${(await r.text()).slice(0, 200)}`)
}
const tokenHash = (t) => crypto.createHash('sha256').update(String(t)).digest('hex')

// ---------- moderation ----------
const REPORT_REASONS = ['Harassment or bullying', 'Hate speech', 'Sexual content', 'Someone under 13', 'Spam or scam', 'Something else']
const BANNED = 'This account was removed for breaking the rules. Contact us if you think that is a mistake.'
function ban(u) {
  db.prepare('UPDATE users SET banned = ? WHERE id = ?').run(Date.now(), u.id)
  const hash = lastIp.get(u.id)
  if (hash) db.prepare('INSERT OR REPLACE INTO ip_bans (hash, user_id, until) VALUES (?, ?, ?)').run(hash, u.id, Date.now() + 7 * 24 * 60 * MIN)
  db.prepare('DELETE FROM global_messages WHERE user_id = ?').run(u.id)
  io.to('global').emit('global:removed', { userId: u.id })
  disconnectUser(u.id, BANNED)
}
function unban(u) {
  db.prepare('UPDATE users SET banned = 0 WHERE id = ?').run(u.id)
  db.prepare('DELETE FROM ip_bans WHERE user_id = ?').run(u.id)
}
function disconnectUser(id, reason) {
  for (const s of [...io.sockets.sockets.values()]) {
    if (s.data.user?.id !== id) continue
    leaveRoom(s, reason)
    s.emit('account:closed', { reason })
    s.disconnect(true)
  }
}
/** New accounts are refused for a while from an address whose user was just banned. */
function newAccountProblem(ip) {
  if (db.prepare('SELECT 1 AS x FROM ip_bans WHERE hash = ? AND until > ?').get(hashIp(ip), Date.now())) return 'New accounts are paused on this connection. Contact us if you think that is a mistake.'
  if (!hit(`new:${ip}`, 20, 60 * MIN)) return 'Too many new accounts from this connection. Try again in an hour.'
  return ''
}
function deleteAccount(u) {
  disconnectUser(u.id, 'This account was deleted.')
  const both = (sql) => db.prepare(sql).run(u.id, u.id)
  both('DELETE FROM follows WHERE follower = ? OR followee = ?')
  both('DELETE FROM blocks WHERE blocker = ? OR blocked = ?')
  both('DELETE FROM dms WHERE sender = ? OR recipient = ?')
  both('DELETE FROM notifications WHERE user_id = ? OR actor = ?')
  both('DELETE FROM reports WHERE reporter = ? OR target = ?')
  db.prepare('DELETE FROM global_messages WHERE user_id = ?').run(u.id)
  db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(u.id)
  db.prepare('DELETE FROM users WHERE id = ?').run(u.id)
  io.to('global').emit('global:removed', { userId: u.id })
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
    ...(isAdmin(viewerId) ? { banned: !!u.banned } : {}),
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
const MAX_SEATS = 10 // everyone connects to everyone, which stops being comfortable beyond this

function publicRoom(r) {
  return {
    slug: r.slug, name: r.name, language: r.language, level: r.level, topic: r.topic,
    max: r.max, ownerId: r.ownerId, createdAt: r.createdAt, locked: r.locked,
    // The AI practice partners sit beside the people; they never take a seat or join the call.
    ai: botsOn ? !r.aiOff : null, bots: botsOn && !r.aiOff ? BOT_USERS : [],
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
    max: Math.min(MAX_SEATS, Math.max(2, parseInt(body.max, 10) || MAX_SEATS)),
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
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex', ...headers })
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
        const v = raw ? JSON.parse(raw) : {}
        resolve(v && typeof v === 'object' ? v : {})
      } catch {
        resolve({})
      }
    })
    req.on('error', () => resolve({}))
  })
}
const sessionCookie = (id) =>
  `tk=${encodeURIComponent(sign(sessionOf(qUser.get(id))))}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${60 * 60 * 24 * 90}${dev ? '' : '; Secure'}`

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
  const ip = ipOf(req.headers, req.socket)
  const body = m === 'GET' ? {} : await readJson(req)
  const tooMany = (error) => send(res, 429, { error })
  if (!hit(`api:${ip}`, 900, MIN)) return tooMany('Too many requests. Wait a minute.')

  if (p === '/api/me' && m === 'GET') return send(res, 200, { user: me ? selfUser(me) : null })
  // The relay login is only for people who can join a room.
  if (p === '/api/config' && m === 'GET')
    return send(res, 200, { iceServers: me ? iceServers : [], levels: LEVELS, passwordReset: !!MAIL_KEY })

  if (p === '/api/auth/guest' && m === 'POST') {
    const b = body
    const name = clean(b.name, 24)
    if (name.length < 2) return send(res, 400, { error: 'Pick a name with at least 2 characters.' })
    const problem = newAccountProblem(ip)
    if (problem) return tooMany(problem)
    const id = uid()
    db.prepare('INSERT INTO users (id, name, created) VALUES (?, ?, ?)').run(id, name, Date.now())
    return send(res, 200, { user: selfUser(qUser.get(id)) }, { 'Set-Cookie': sessionCookie(id) })
  }
  if (p === '/api/auth/signup' && m === 'POST') {
    const b = body
    const name = clean(b.name, 24)
    const email = clean(b.email, 120).toLowerCase()
    const password = String(b.password || '').slice(0, 200)
    if (name.length < 2) return send(res, 400, { error: 'Pick a name with at least 2 characters.' })
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return send(res, 400, { error: 'Enter a valid email address.' })
    if (password.length < 8) return send(res, 400, { error: 'Password must be at least 8 characters.' })
    if (db.prepare('SELECT 1 AS x FROM users WHERE email = ?').get(email))
      return send(res, 409, { error: 'An account with this email already exists. Log in instead.' })
    const problem = newAccountProblem(ip)
    if (problem) return tooMany(problem)
    // A guest who signs up keeps their identity.
    const id = me && !me.email ? me.id : uid()
    if (id === me?.id) db.prepare('UPDATE users SET name = ?, email = ?, pass = ? WHERE id = ?').run(name, email, hashPassword(password), id)
    else db.prepare('INSERT INTO users (id, name, email, pass, created) VALUES (?, ?, ?, ?, ?)').run(id, name, email, hashPassword(password), Date.now())
    return send(res, 200, { user: selfUser(qUser.get(id)) }, { 'Set-Cookie': sessionCookie(id) })
  }
  if (p === '/api/auth/login' && m === 'POST') {
    const b = body
    const email = clean(b.email, 120).toLowerCase()
    // Only wrong passwords count, so people sharing a connection do not lock each other out.
    const keys = [[`login:${ip}:${email}`, 8], [`login:${ip}`, 40]]
    if (keys.some(([k, n]) => spent(k, n, 15 * MIN))) return tooMany('Too many wrong passwords. Try again in 15 minutes.')
    const row = db.prepare('SELECT id, pass, banned FROM users WHERE email = ?').get(email)
    if (!row || !checkPassword(String(b.password || '').slice(0, 200), row.pass)) {
      for (const [k, n] of keys) hit(k, n, 15 * MIN)
      return send(res, 401, { error: 'Wrong email or password.' })
    }
    if (row.banned) return send(res, 403, { error: BANNED })
    return send(res, 200, { user: selfUser(qUser.get(row.id)) }, { 'Set-Cookie': sessionCookie(row.id) })
  }
  if (p === '/api/auth/forgot' && m === 'POST') {
    if (!MAIL_KEY) return send(res, 503, { error: 'Password reset by email is not available yet.' })
    const email = clean(body.email, 120).toLowerCase()
    if (!hit(`forgot:${ip}`, 6, 60 * MIN)) return tooMany('Too many requests. Try again in an hour.')
    const row = db.prepare('SELECT id, name FROM users WHERE email = ? AND banned = 0').get(email)
    if (row && hit(`forgot:${email}`, 3, 60 * MIN)) {
      const token = crypto.randomBytes(32).toString('base64url')
      db.prepare('DELETE FROM password_resets WHERE user_id = ? OR expires < ?').run(row.id, Date.now())
      db.prepare('INSERT INTO password_resets (hash, user_id, expires) VALUES (?, ?, ?)').run(tokenHash(token), row.id, Date.now() + 60 * MIN)
      // The token sits after the #, so it never reaches server logs or analytics.
      sendMail(email, 'Reset your DunyaTalk password', `Hi ${row.name},\n\nOpen this link to choose a new password. It works once, for one hour:\n\n${SITE_URL}/reset#${token}\n\nIf you did not ask for this, ignore this email. Your password stays the same.\n\nDunyaTalk`)
        .catch((err) => console.error(err.message))
    }
    return send(res, 200, { ok: true }) // the same answer whether or not the account exists
  }
  if (p === '/api/auth/reset' && m === 'POST') {
    if (!hit(`reset:${ip}`, 20, 60 * MIN)) return tooMany('Too many attempts. Try again in an hour.')
    const password = String(body.password || '').slice(0, 200)
    if (password.length < 8) return send(res, 400, { error: 'Password must be at least 8 characters.' })
    const hash = tokenHash(body.token)
    const row = db.prepare('SELECT user_id FROM password_resets WHERE hash = ? AND expires > ?').get(hash, Date.now())
    const u = row && qUser.get(row.user_id)
    if (!u || u.banned) return send(res, 400, { error: 'This link has expired or was already used. Ask for a new one.' })
    db.prepare('DELETE FROM password_resets WHERE user_id = ?').run(u.id)
    db.prepare('UPDATE users SET pass = ?, sv = COALESCE(sv, 0) + 1 WHERE id = ?').run(hashPassword(password), u.id)
    disconnectUser(u.id, 'Your password was changed. Log in again.')
    return send(res, 200, { user: selfUser(qUser.get(u.id)) }, { 'Set-Cookie': sessionCookie(u.id) })
  }
  if (p === '/api/auth/logout' && m === 'POST')
    return send(res, 200, { ok: true }, { 'Set-Cookie': 'tk=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' })

  if (p === '/api/me' && m === 'PATCH') {
    if (!me) return send(res, 401, { error: 'Log in first.' })
    const b = body
    const name = clean(b.name, 24)
    if (name.length < 2) return send(res, 400, { error: 'Pick a name with at least 2 characters.' })
    db.prepare('UPDATE users SET name = ?, country = ?, bio = ?, native = ?, learning = ? WHERE id = ?')
      .run(name, clean(b.country, 40), clean(b.bio, 200), clean(b.native, 30), clean(b.learning, 30), me.id)
    return send(res, 200, { user: publicUser(qUser.get(me.id)) })
  }
  if (p === '/api/me' && m === 'DELETE') {
    if (!me) return send(res, 401, { error: 'Log in first.' })
    if (me.email) {
      if (spent(`delete:${me.id}`, 8, 15 * MIN)) return tooMany('Too many wrong passwords. Try again in 15 minutes.')
      const { pass } = db.prepare('SELECT pass FROM users WHERE id = ?').get(me.id)
      if (!checkPassword(String(body.password || '').slice(0, 200), pass)) {
        hit(`delete:${me.id}`, 8, 15 * MIN)
        return send(res, 403, { error: 'Wrong password.' })
      }
    }
    deleteAccount(me)
    return send(res, 200, { ok: true }, { 'Set-Cookie': 'tk=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0' })
  }

  // Reports and messages to the team. Both land on the moderation page.
  if (p === '/api/report' && m === 'POST') {
    if (!me) return send(res, 401, { error: 'Log in to report someone.' })
    const target = qUser.get(String(body.userId))
    if (!target || target.id === me.id) return send(res, 400, { error: 'You cannot report this person.' })
    if (!REPORT_REASONS.includes(body.reason)) return send(res, 400, { error: 'Choose a reason.' })
    if (!hit(`report:${me.id}`, 10, 60 * MIN)) return tooMany('You have sent a lot of reports. Try again in an hour.')
    db.prepare('INSERT INTO reports (id, reporter, target, reason, details, context, created) VALUES (?, ?, ?, ?, ?, ?, ?)')
      .run(uid(), me.id, target.id, body.reason, clean(body.details, 1000), clean(body.context, 600), Date.now())
    return send(res, 200, { ok: true })
  }
  if (p === '/api/contact' && m === 'POST') {
    const email = clean(body.email, 120)
    const text = clean(body.message, 2000)
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return send(res, 400, { error: 'Enter a valid email address so we can reply.' })
    if (text.length < 10) return send(res, 400, { error: 'Tell us a little more.' })
    if (!hit(`contact:${ip}`, 5, 60 * MIN)) return tooMany('You have sent several messages. Try again in an hour.')
    db.prepare('INSERT INTO reports (id, reporter, reason, details, context, created) VALUES (?, ?, ?, ?, ?, ?)')
      .run(uid(), me?.id || '', 'Contact', text, email, Date.now())
    return send(res, 200, { ok: true })
  }

  if (p.startsWith('/api/admin/')) {
    if (!isAdmin(me?.id)) return send(res, 404, { error: 'Not found.' })
    if (p === '/api/admin/overview' && m === 'GET') {
      const mini = (id) => {
        const u = id && qUser.get(id)
        return u ? { ...publicUser(u), banned: !!u.banned } : null
      }
      const count = db.prepare("SELECT COUNT(DISTINCT reporter) AS n FROM reports WHERE target = ? AND target != ''")
      return send(res, 200, {
        reports: db.prepare("SELECT * FROM reports WHERE status = 'open' ORDER BY created DESC LIMIT 200").all()
          .map((r) => ({ id: r.id, reason: r.reason, details: r.details, context: r.context, at: r.created, reporter: mini(r.reporter), target: mini(r.target), reporters: count.get(r.target).n })),
        banned: db.prepare(`SELECT ${USER_COLS} FROM users WHERE banned > 0 ORDER BY banned DESC LIMIT 200`).all().map((u) => ({ ...publicUser(u), banned: true })),
        members: db.prepare('SELECT COUNT(*) AS n FROM users WHERE email IS NOT NULL').get().n,
        guests: db.prepare('SELECT COUNT(*) AS n FROM users WHERE email IS NULL').get().n,
        online: online.size,
        rooms: [...rooms.values()].map(publicRoom),
      })
    }
    if (m !== 'POST') return send(res, 404, { error: 'Not found.' })
    let hitPath = p.match(/^\/api\/admin\/reports\/([\w-]+)\/done$/)
    if (hitPath) {
      db.prepare("UPDATE reports SET status = 'done' WHERE id = ?").run(hitPath[1])
      return send(res, 200, { ok: true })
    }
    hitPath = p.match(/^\/api\/admin\/users\/([\w-]+)\/ban$/)
    if (hitPath) {
      const u = qUser.get(hitPath[1])
      if (!u || isAdmin(u.id)) return send(res, 400, { error: 'You cannot ban this person.' })
      if (u.banned) unban(u)
      else ban(u)
      return send(res, 200, { profile: profile(qUser.get(u.id), me.id) })
    }
    hitPath = p.match(/^\/api\/admin\/rooms\/([a-z0-9-]+)\/close$/)
    if (hitPath) {
      const room = rooms.get(hitPath[1])
      if (!room) return send(res, 404, { error: 'This room has ended.' })
      for (const x of [...room.participants.values()]) {
        const sock = io.sockets.sockets.get(x.socketId)
        if (sock) leaveRoom(sock, 'A moderator closed this room.')
      }
      clearTimeout(room.emptyTimer)
      rooms.delete(room.slug)
      pushLobby()
      return send(res, 200, { ok: true })
    }
    hitPath = p.match(/^\/api\/admin\/messages\/([\w-]+)\/delete$/)
    if (hitPath) {
      db.prepare('DELETE FROM global_messages WHERE id = ?').run(hitPath[1])
      io.to('global').emit('global:removed', { id: hitPath[1] })
      return send(res, 200, { ok: true })
    }
    return send(res, 404, { error: 'Not found.' })
  }

  if (p === '/api/rooms' && m === 'GET') return send(res, 200, { rooms: [...rooms.values()].map(publicRoom) })
  if (p === '/api/rooms' && m === 'POST') {
    if (!me) return send(res, 401, { error: 'Log in to create a room.' })
    if (!hit(`room:${me.id}`, 6, 10 * MIN)) return tooMany('You opened several rooms just now. Wait a few minutes.')
    const room = createRoom(me, body)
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
    return u && (!u.banned || isAdmin(me?.id)) ? send(res, 200, { profile: profile(u, me?.id) }) : send(res, 404, { error: 'User not found.' })
  }
  match = p.match(/^\/api\/users\/([\w-]+)\/follow$/)
  if (match && m === 'POST') {
    if (!me) return send(res, 401, { error: 'Log in to follow people.' })
    const u = qUser.get(match[1])
    if (!u || u.banned || u.id === me.id) return send(res, 400, { error: 'You cannot follow this user.' })
    if (!hit(`follow:${me.id}`, 40, 10 * MIN)) return tooMany('You are following people too fast. Wait a few minutes.')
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
    const rows = db.prepare(`SELECT ${USER_COLS} FROM users WHERE id IN (SELECT ${a} FROM follows WHERE ${b} = ?) AND banned = 0 LIMIT 200`).all(match[1])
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
      rows = db.prepare(`SELECT ${USER_COLS} FROM users WHERE name LIKE ? ESCAPE '!' AND banned = 0 ORDER BY (email IS NULL), created DESC LIMIT 60`)
        .all(`%${q.replace(/[!%_]/g, '!$&')}%`)
    } else {
      const ids = [...online.keys()].slice(0, 60)
      rows = ids.map((id) => qUser.get(id)).filter(Boolean)
      if (rows.length < 30) {
        const have = new Set(ids)
        rows.push(...db.prepare(`SELECT ${USER_COLS} FROM users WHERE email IS NOT NULL AND banned = 0 ORDER BY created DESC LIMIT 40`).all().filter((u) => !have.has(u.id)))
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
                             AND id IN (SELECT follower FROM follows WHERE followee = ?) AND banned = 0 LIMIT 300`).all(me.id, me.id)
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

// What browsers may load and do on our pages. Next.js needs its inline scripts.
const google = 'https://*.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com'
const HEADERS = {
  'X-Content-Type-Options': 'nosniff',
  'X-Frame-Options': 'DENY',
  'Referrer-Policy': 'strict-origin-when-cross-origin',
  'Permissions-Policy': 'microphone=(self), camera=(), geolocation=(), payment=()',
  ...(dev ? {} : {
    'Strict-Transport-Security': 'max-age=31536000',
    'Content-Security-Policy': [
      "default-src 'self'",
      `script-src 'self' 'unsafe-inline' https://*.googletagmanager.com`,
      "style-src 'self' 'unsafe-inline'",
      `img-src 'self' data: ${google}`,
      `connect-src 'self' ws: wss: ${google}`,
      "object-src 'none'", "base-uri 'none'", "form-action 'self'", "frame-ancestors 'none'",
    ].join('; '),
  }),
}
const server = createServer((req, res) => {
  for (const [k, v] of Object.entries(HEADERS)) res.setHeader(k, v)
  let url
  try {
    url = new URL(req.url, 'http://x')
  } catch {
    return send(res, 400, { error: 'Bad address.' })
  }
  if (url.pathname.startsWith('/api/')) {
    api(req, res, url).catch((err) => {
      console.error(err)
      if (!res.headersSent) send(res, 500, { error: 'Something went wrong.' })
    })
  } else if (/\.onrender\.com$/.test(req.headers.host || '')) {
    // The host's own address would be a second copy of the site in search results.
    res.writeHead(301, { Location: SITE_URL + url.pathname + url.search }).end()
  } else handle(req, res)
})
server.on('upgrade', (req, socket, head) => {
  if (!req.url.startsWith('/socket.io')) upgrade(req, socket, head)
})

// ---------- realtime ----------
const socketsPerIp = new Map()
io = new Server(server, {
  destroyUpgrade: false,
  maxHttpBufferSize: 100_000,
  // Only our own pages may open a live connection from a browser.
  allowRequest: (req, done) => {
    let ok = true
    try {
      if (req.headers.origin) ok = new URL(req.headers.origin).host === req.headers.host
    } catch {
      ok = false
    }
    done(ok ? null : 'Not allowed', ok)
  },
})
io.use((socket, nextStep) => {
  const ip = ipOf(socket.handshake.headers, socket.conn)
  const n = socketsPerIp.get(ip) || 0
  if (n >= 80) return nextStep(new Error('Too many connections.'))
  socketsPerIp.set(ip, n + 1)
  socket.conn.once('close', () => {
    const left = (socketsPerIp.get(ip) || 1) - 1
    if (left > 0) socketsPerIp.set(ip, left)
    else socketsPerIp.delete(ip)
  })
  nextStep()
})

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

// ---------- AI practice partners ----------
const BOT_DAILY = parseInt(process.env.BOT_DAILY_LIMIT || '2000', 10) // replies a day across the whole site
/** Let Dunya or Tanisha answer the message that was just posted, within the spending limits. */
function botTurn(room, msg, asked, socket) {
  if (!botsOn || room.aiOff) return
  const bot = chooseBot(msg.text, room, asked, room.participants.size === 1)
  if (!bot || room.botBusy) return
  const who = msg.user.id
  if (!hit(`ai:${who}`, 60, 10 * MIN) || !hit(`aiday:${who}`, 400, 24 * 60 * MIN) || !hit('ai:all', BOT_DAILY, 24 * 60 * MIN)) {
    return socket.emit('room:notice', `${bot.name} needs a short break. Try again in a few minutes.`)
  }
  room.botBusy = true
  room.lastBot = bot.id
  const channel = `room:${room.slug}`
  const user = BOT_USERS.find((b) => b.id === bot.id)
  io.to(channel).emit('room:typing', { userId: user.id, name: user.name })
  botReply(bot, room)
    .then((text) => {
      if (!text || rooms.get(room.slug) !== room || room.aiOff) return
      const reply = { id: uid(), user, text, at: Date.now() }
      room.messages.push(reply)
      if (room.messages.length > 200) room.messages.shift()
      io.to(channel).emit('room:chat', reply)
    })
    .catch((err) => {
      if (err instanceof Anthropic.AuthenticationError) console.error('AI partners: the Anthropic API key was rejected.')
      else if (err instanceof Anthropic.RateLimitError) console.error('AI partners: rate limited by the Anthropic API.')
      else if (err instanceof Anthropic.APIError) console.error(`AI partners: API error ${err.status}: ${err.message}`)
      else console.error(`AI partners: ${err.message}`)
      socket.emit('room:notice', `${bot.name} could not answer just now.`)
    })
    .finally(() => { room.botBusy = false })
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
  // A flood of messages ends the connection. Connecting to a full room takes a few hundred at most.
  socket.use((_, nextStep) => {
    if (allow(socket, 'all', 600, 10_000)) nextStep()
    else socket.disconnect(true)
  })
  // Message contents come from strangers: nothing they send may break the server.
  const listen = socket.on.bind(socket)
  socket.on = (event, fn) => listen(event, (...args) => {
    try {
      if (args[0] === null && event !== 'global:subscribe') args[0] = undefined
      return fn(...args)
    } catch (err) {
      console.error(`Ignored a bad "${event}" message: ${err.message}`)
    }
  })
  if (u) {
    socket.join(`user:${u.id}`)
    lastIp.set(u.id, hashIp(ipOf(socket.handshake.headers, socket.conn)))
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
    if (!meIn(room) || !target || !data || typeof data !== 'object') return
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
  socket.on('room:chat', ({ text, ai } = {}) => {
    const room = roomOf()
    const p = meIn(room)
    const body = clean(text, 500)
    if (!p || !body) return
    if (!allow(socket, 'chat', 6, 5000)) return socket.emit('room:notice', 'You are sending messages too fast.')
    const msg = { id: uid(), user: p.user, text: body, at: Date.now() }
    room.messages.push(msg)
    if (room.messages.length > 200) room.messages.shift()
    io.to(`room:${room.slug}`).emit('room:chat', msg)
    botTurn(room, msg, ai === true || typeof ai === 'string' ? ai : false, socket)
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
    if (max) room.max = Math.min(MAX_SEATS, Math.max(room.participants.size, 2, max))
    if (typeof b.locked === 'boolean') room.locked = b.locked
    if (typeof b.ai === 'boolean') room.aiOff = !b.ai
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
    if (!target || target.banned || target.id === me.id || !body) return reply({ error: 'Message could not be sent.' })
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
      if (!qUser.get(u.id)) return // the account was just deleted
      db.prepare('UPDATE users SET last_seen = ? WHERE id = ?').run(Date.now(), u.id)
    }
  })
})

server.listen(port, () => console.log(`> DunyaTalk ready on http://localhost:${port} (${dev ? 'development' : 'production'})`))
