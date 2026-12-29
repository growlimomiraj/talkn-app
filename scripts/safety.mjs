// Checks limits, reports, bans, password reset and account deletion.
// Starts its own server on a throwaway data folder (run `npm run build` first): node scripts/safety.mjs
import { spawn } from 'node:child_process'
import crypto from 'node:crypto'
import fs from 'node:fs'
import { createServer } from 'node:http'
import net from 'node:net'
import os from 'node:os'
import path from 'node:path'
import { DatabaseSync } from 'node:sqlite'
import { io } from 'socket.io-client'

const PORT = 3177
const base = `http://localhost:${PORT}`
const dataDir = fs.mkdtempSync(path.join(os.tmpdir(), 'dunyatalk-safety-'))
const SECRET = 'safety-test-secret'
const mails = []
const mailServer = createServer((req, res) => {
  let raw = ''
  req.on('data', (c) => (raw += c))
  req.on('end', () => {
    mails.push(JSON.parse(raw))
    res.end('{}')
  })
})
await new Promise((r) => mailServer.listen(0, r))

const env = { ...process.env, PORT: String(PORT), DATA_DIR: dataDir, SESSION_SECRET: SECRET, ADMIN_IDS: 'moderator', RESEND_API_KEY: 'test', MAIL_API_URL: `http://localhost:${mailServer.address().port}`, SITE_URL: base }
delete env.TURSO_URL
const server = spawn(process.execPath, ['server.mjs', '--prod'], { env, stdio: ['ignore', 'ignore', 'inherit'] })

let failed = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${ok ? '' : `  ${JSON.stringify(extra)}`}`)
  if (!ok) failed++
}
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const once = (s, ev) => new Promise((res, rej) => {
  const t = setTimeout(() => rej(new Error(`timeout waiting for ${ev}`)), 4000)
  s.once(ev, (d) => (clearTimeout(t), res(d)))
})
const emitAck = (s, ev, data) => new Promise((res) => s.emit(ev, data, res))
let nextIp = 1
async function call(who, url, method = 'GET', body) {
  const r = await fetch(base + url, { method, headers: { cookie: who?.cookie || '', 'cf-connecting-ip': who?.ip || '10.0.0.1', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  const set = r.headers.get('set-cookie')
  return { status: r.status, cookie: set?.split(';')[0], ...(await r.json()) }
}
async function person(name, email) {
  const who = { ip: `10.1.0.${nextIp++}` }
  const r = await call(who, email ? '/api/auth/signup' : '/api/auth/guest', 'POST', { name, email, password: 'first-password' })
  if (!r.user) throw new Error(`could not create ${name}: ${r.error}`)
  return { ...who, cookie: r.cookie, id: r.user.id, name }
}
async function connect(who) {
  who.socket = io(base, { transports: ['websocket'], extraHeaders: { cookie: who.cookie, 'cf-connecting-ip': who.ip } })
  await once(who.socket, 'connect')
}

try {
  for (let i = 0; ; i++) {
    if (await fetch(`${base}/api/config`).then((r) => r.ok, () => false)) break
    if (i > 100) throw new Error('server did not start')
    await wait(200)
  }
  const db = new DatabaseSync(path.join(dataDir, 'talkn.db'))
  db.prepare("INSERT INTO users (id, name, created) VALUES ('moderator', 'Mod', ?)").run(Date.now())
  const mod = { ip: '10.9.9.9', cookie: `tk=moderator.${crypto.createHmac('sha256', SECRET).update('moderator').digest('base64url')}` }
  check('moderator is recognised', (await call(mod, '/api/me')).user?.admin === true)

  for (const p of ['/privacy', '/terms', '/contact', '/reset', '/admin']) check(`${p} loads`, (await fetch(base + p)).status === 200)

  const [ann, bob, cat] = [await person('Ann', 'ann@example.com'), await person('Bob'), await person('Cat')]
  await Promise.all([ann, bob, cat].map(connect))
  check('members are not admins', (await call(ann, '/api/me')).user?.admin === false)
  check('moderation is hidden from others', (await call(ann, '/api/admin/overview')).status === 404 && (await call(null, '/api/admin/overview')).status === 404)
  check('others cannot ban', (await call(ann, `/api/admin/users/${bob.id}/ban`, 'POST')).status === 404 && !!(await call(bob, '/api/me')).user)

  // Rooms are capped.
  const { room } = await call(bob, '/api/rooms', 'POST', { name: 'Big', max: 25 })
  check('rooms hold at most 10', room?.max === 10, room)
  await emitAck(bob.socket, 'room:join', { slug: room.slug })
  bob.socket.emit('host:update', { max: 25 })
  await wait(200)
  check('settings cannot raise it', (await call(null, `/api/rooms/${room.slug}`)).room.max === 10)

  // Reports.
  check('report needs a login', (await call(null, '/api/report', 'POST', { userId: bob.id, reason: 'Spam or scam' })).status === 401)
  check('report needs a known reason', (await call(ann, '/api/report', 'POST', { userId: bob.id, reason: 'x' })).status === 400)
  check('cannot report yourself', (await call(ann, '/api/report', 'POST', { userId: ann.id, reason: 'Spam or scam' })).status === 400)
  check('report is accepted', (await call(ann, '/api/report', 'POST', { userId: bob.id, reason: 'Spam or scam', details: 'Sells things', context: 'Lounge message: "buy"' })).ok)
  check('contact message is accepted', (await call(null, '/api/contact', 'POST', { email: 'x@example.com', message: 'Hello, I have a question.' })).ok)
  let view = await call(mod, '/api/admin/overview')
  const rep = view.reports?.find((r) => r.target?.id === bob.id)
  check('moderator sees both', view.reports?.length === 2 && rep?.reporter.id === ann.id && rep.details === 'Sells things', view)
  check('moderator marks a report done', (await call(mod, `/api/admin/reports/${rep.id}/done`, 'POST')).ok && (await call(mod, '/api/admin/overview')).reports.length === 1)

  // Lounge moderation and bans.
  await emitAck(ann.socket, 'global:subscribe', null)
  let msg = once(ann.socket, 'global:message')
  bob.socket.emit('global:send', { text: 'one' })
  msg = await msg
  let gone = once(ann.socket, 'global:removed')
  await call(mod, `/api/admin/messages/${msg.id}/delete`, 'POST')
  check('moderator deletes a lounge message', (await gone).id === msg.id)
  const second = once(ann.socket, 'global:message')
  bob.socket.emit('global:send', { text: 'two' })
  await second
  gone = once(ann.socket, 'global:removed')
  const closed = once(bob.socket, 'account:closed')
  const dropped = once(bob.socket, 'disconnect')
  const banned = await call(mod, `/api/admin/users/${bob.id}/ban`, 'POST')
  check('ban signs the person out', banned.profile?.banned === true && !!(await closed).reason && !!(await dropped))
  check('ban clears their lounge messages', (await gone).userId === bob.id && (await emitAck(ann.socket, 'global:subscribe', null)).messages.length === 0)
  check('banned person left the room', (await call(null, `/api/rooms/${room.slug}`)).room.participants.length === 0)
  check('their login stops working', (await call(bob, '/api/me')).user === null)
  check('their profile is gone for others', (await call(ann, `/api/users/${bob.id}`)).status === 404)
  check('they are not in search', !(await call(ann, '/api/people?q=Bob')).people.length)
  check('no new account from the same address', (await call({ ip: bob.ip }, '/api/auth/guest', 'POST', { name: 'Bob2' })).status === 429)
  check('other addresses are unaffected', !!(await person('Dan')).id)
  check('moderators cannot be banned', (await call(mod, '/api/admin/users/moderator/ban', 'POST')).status === 400)
  await call(mod, `/api/admin/users/${bob.id}/ban`, 'POST')
  check('lifting the ban restores access', (await call(bob, '/api/me')).user?.id === bob.id && (await call({ ip: bob.ip }, '/api/auth/guest', 'POST', { name: 'Bob2' })).status === 200)

  // Closing a room.
  const r2 = (await call(cat, '/api/rooms', 'POST', { name: 'Two' })).room
  await emitAck(cat.socket, 'room:join', { slug: r2.slug })
  const out = once(cat.socket, 'room:closed')
  await call(mod, `/api/admin/rooms/${r2.slug}/close`, 'POST')
  check('moderator closes a room', (await out).reason.includes('moderator') && (await call(null, `/api/rooms/${r2.slug}`)).status === 404)
  let made = 1
  while (made < 12 && (await call(cat, '/api/rooms', 'POST', { name: 'x' })).status === 200) made++
  check('room creation is limited', made === 6, made)

  // Password reset.
  check('reset is offered', (await call(null, '/api/config')).passwordReset === true)
  const unknown = await call({ ip: '10.2.0.1' }, '/api/auth/forgot', 'POST', { email: 'nobody@example.com' })
  const known = await call({ ip: '10.2.0.1' }, '/api/auth/forgot', 'POST', { email: 'ANN@example.com' })
  await wait(300)
  check('same answer for known and unknown emails', unknown.status === known.status && mails.length === 1, mails.length)
  const token = mails[0].text.match(/\/reset#([\w-]+)/)?.[1]
  check('email goes to the owner with a link', mails[0].to[0] === 'ann@example.com' && !!token)
  check('token is stored only as a hash', !db.prepare('SELECT 1 AS x FROM password_resets WHERE hash = ?').get(token))
  check('wrong token is refused', (await call(null, '/api/auth/reset', 'POST', { token: 'nope', password: 'second-password' })).status === 400)
  const done = await call(null, '/api/auth/reset', 'POST', { token, password: 'second-password' })
  check('reset logs the owner in', (await call({ cookie: done.cookie }, '/api/me')).user?.id === ann.id)
  check('older sessions are signed out', (await call(ann, '/api/me')).user === null)
  check('link works once', (await call(null, '/api/auth/reset', 'POST', { token, password: 'third-password' })).status === 400)
  check('old password is refused, new one works',
    (await call({ ip: '10.3.0.1' }, '/api/auth/login', 'POST', { email: 'ann@example.com', password: 'first-password' })).status === 401 &&
    (await call({ ip: '10.3.0.1' }, '/api/auth/login', 'POST', { email: 'ann@example.com', password: 'second-password' })).status === 200)
  await call({ ip: '10.2.0.1' }, '/api/auth/forgot', 'POST', { email: 'ann@example.com' })
  await wait(300)
  db.prepare('UPDATE password_resets SET expires = 1').run()
  check('expired link is refused', (await call(null, '/api/auth/reset', 'POST', { token: mails[1].text.match(/#([\w-]+)/)[1], password: 'third-password' })).status === 400)

  // Limits.
  const guess = () => call({ ip: '10.4.0.1' }, '/api/auth/login', 'POST', { email: 'ann@example.com', password: 'guess' })
  let tries = 0
  while (tries < 20 && (await guess()).status === 401) tries++
  check('password guessing is stopped', tries === 8, tries)
  check('even the right password waits there', (await call({ ip: '10.4.0.1' }, '/api/auth/login', 'POST', { email: 'ann@example.com', password: 'second-password' })).status === 429)
  check('the owner elsewhere is not locked out', (await call({ ip: '10.5.0.1' }, '/api/auth/login', 'POST', { email: 'ann@example.com', password: 'second-password' })).status === 200)
  let accounts = 0
  while (accounts < 40 && (await call({ ip: '10.6.0.1' }, '/api/auth/guest', 'POST', { name: 'Bot' })).status === 200) accounts++
  check('mass sign-up is stopped', accounts === 20, accounts)
  check('odd request bodies are handled', (await fetch(`${base}/api/auth/login`, { method: 'POST', body: 'null' })).status === 401)

  // Search engines: one address per page, private pages stay out.
  const text = async (p, o) => (await fetch(base + p, o)).text()
  const map = [...(await text('/sitemap.xml')).matchAll(/<loc>https:\/\/dunyatalk\.com([^<]*)<\/loc>/g)].map((m) => m[1] || '/')
  const pages = await Promise.all(map.map(async (p) => ({ p, html: await text(p) })))
  const part = (h, re) => h.match(re)?.[1]
  const titles = pages.map(({ html }) => part(html, /<title>([^<]*)</))
  check('sitemap pages are open, with their own title and address', map.length > 15 && new Set(titles).size === map.length && pages.every(({ p, html }) => part(html, /rel="canonical" href="([^"]*)"/) === 'https://dunyatalk.com' + (p === '/' ? '' : p) && !html.includes('noindex') && html.split('<h1').length === 2), titles)
  const links = [...new Set(pages.flatMap(({ html }) => [...html.matchAll(/href="(\/[a-z][^"#.]*)"/g)].map((m) => m[1])))].filter((p) => !p.startsWith('/_next'))
  const broken = (await Promise.all(links.map(async (p) => [p, (await fetch(base + p)).status]))).filter(([, s]) => s !== 200)
  check('no broken links on them', links.length > 15 && !broken.length, broken)
  const hidden = await Promise.all(['/people', '/chat', '/messages', '/notifications', '/admin', '/reset', '/u/x', '/rooms/x'].map((p) => text(p)))
  check('people, chats and rooms stay out of search', hidden.every((h) => /name="robots" content="noindex/.test(h) && !h.includes('rel="canonical"')))
  check('robots.txt points to the sitemap', (await text('/robots.txt')).includes('Sitemap: https://dunyatalk.com/sitemap.xml'))
  check('unknown guides are not found', (await fetch(base + '/guides/nope')).status === 404)

  // Hostile input: refused, and the server keeps running for everyone else.
  const page = (await fetch(base + '/rooms')).headers
  check('pages carry the security headers', page.get('x-frame-options') === 'DENY' && page.get('content-security-policy')?.includes("frame-ancestors 'none'") && page.get('strict-transport-security') && page.get('x-content-type-options') === 'nosniff' && !page.get('x-powered-by'), Object.fromEntries(page))
  check('relay login is hidden from strangers', (await call(null, '/api/config')).iceServers.length === 0 && (await call(cat, '/api/config')).iceServers.length > 0)
  const badUrl = await new Promise((r) => {
    let got = ''
    const s = net.connect(PORT, 'localhost', () => s.write('GET // HTTP/1.1\r\nHost: x\r\nConnection: close\r\n\r\n'))
    s.on('data', (d) => (got += d))
    s.on('close', () => r(got))
    setTimeout(() => s.destroy(), 2000)
  })
  check('a broken address gets an answer', badUrl.startsWith('HTTP/1.1 400'), badUrl.slice(0, 60))
  check('a broken cookie is ignored', (await call({ cookie: 'tk=%' }, '/api/me')).user === null)
  const tryConnect = (headers) => new Promise((r) => {
    const s = io(base, { transports: ['websocket'], extraHeaders: headers, reconnection: false, forceNew: true })
    s.once('connect', () => r(s))
    s.once('connect_error', () => r(null))
  })
  check('other websites cannot open a live connection', (await tryConnect({ origin: 'https://evil.example' })) === null)
  const own = await tryConnect({ origin: base, cookie: 'tk=%' })
  check('our own pages can', !!own)
  for (const ev of ['rtc:signal', 'room:join', 'room:mute', 'room:chat', 'host:kick', 'dm:send', 'dm:read', 'global:send', 'room:invite'])
    for (const bad of [null, 7, { slug: { toString: 1 }, text: { toString: 1 }, to: { toString: 1 }, userId: { toString: 1 }, from: { toString: 1 } }]) {
      own?.emit(ev, bad, () => {})
      cat.socket.emit(ev, bad, () => {})
    }
  await wait(300)
  check('malformed messages do no harm', cat.socket.connected && own?.connected && (await call(null, '/api/config')).status === 200)
  const flood = await tryConnect({ origin: base })
  const cut = once(flood, 'disconnect')
  for (let i = 0; i < 700; i++) flood.emit('room:typing')
  check('a message flood is cut off', !!(await cut))
  own?.close()

  // Deleting an account.
  const ann2 = { ...ann, cookie: done.cookie }
  await call(ann2, `/api/users/${cat.id}/follow`, 'POST')
  check('deleting needs the password', (await call(ann2, '/api/me', 'DELETE', { password: 'nope' })).status === 403)
  check('account is deleted', (await call(ann2, '/api/me', 'DELETE', { password: 'second-password' })).ok && (await call(ann2, '/api/me')).user === null)
  const left = ['users WHERE id', 'follows WHERE follower', 'reports WHERE reporter', 'notifications WHERE actor'].map((t) => db.prepare(`SELECT COUNT(*) AS n FROM ${t} = ?`).get(ann.id).n)
  check('nothing of it is left', left.every((n) => n === 0), left)
  check('a guest can delete theirs', (await call(cat, '/api/me', 'DELETE')).ok)
  db.close()
  for (const x of [ann, bob, cat]) x.socket.close()
} catch (err) {
  check('no unexpected error', false, err.message)
}
const exited = new Promise((r) => server.once('exit', r))
server.kill()
await exited
mailServer.close()
fs.rmSync(dataDir, { recursive: true, force: true })
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed')
process.exit(failed ? 1 : 0)
