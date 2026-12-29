// End-to-end smoke test against a running server: node scripts/smoke.mjs [baseUrl]
import { io } from 'socket.io-client'

const base = process.argv[2] || 'http://localhost:3000'
let failed = 0
const check = (name, ok, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${extra ? '  ' + extra : ''}`)
  if (!ok) failed++
}
const WAIT = Number(process.env.SMOKE_WAIT) || 3000
const once = (s, ev, ms = WAIT) =>
  new Promise((res, rej) => {
    const t = setTimeout(() => rej(new Error(`timeout waiting for ${ev}`)), ms)
    s.once(ev, (d) => (clearTimeout(t), res(d)))
  })
const emitAck = (s, ev, data) => new Promise((res) => s.emit(ev, data, res))

async function guest(name) {
  const r = await fetch(`${base}/api/auth/guest`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name }) })
  const cookie = r.headers.get('set-cookie').split(';')[0]
  const { user } = await r.json()
  const socket = io(base, { transports: ['websocket'], extraHeaders: { cookie } })
  await once(socket, 'connect')
  return { user, cookie, socket }
}
const call = async (who, path, method = 'GET', body) => {
  const r = await fetch(base + path, { method, headers: { cookie: who?.cookie || '', 'Content-Type': 'application/json' }, body: body ? JSON.stringify(body) : undefined })
  return { status: r.status, ...(await r.json()) }
}

try {
  const a = await guest('Amna')
  const b = await guest('Bilal')
  check('guest login', !!a.user.id && !!b.user.id)
  check('GET /api/me', (await call(a, '/api/me')).user?.name === 'Amna')
  check('anonymous cannot create room', (await call(null, '/api/rooms', 'POST', { name: 'x' })).status === 401)

  const lobby = once(b.socket, 'lobby:rooms')
  b.socket.emit('lobby:subscribe')
  await lobby
  const lobbyUpdate = once(b.socket, 'lobby:rooms')
  const { room } = await call(a, '/api/rooms', 'POST', { name: 'Smoke room', language: 'English', level: 'Beginner', max: 2 })
  check('create room', !!room?.slug, room?.slug)
  check('lobby is pushed the new room', (await lobbyUpdate).some((r) => r.slug === room.slug))

  const ja = await emitAck(a.socket, 'room:join', { slug: room.slug })
  check('host joins', ja.room?.participants.length === 1 && ja.peers.length === 0)
  const stateForA = new Promise((res) => {
    const on = (r) => r.participants.length === 2 && (a.socket.off('room:state', on), res(r))
    a.socket.on('room:state', on)
  })
  const jb = await emitAck(b.socket, 'room:join', { slug: room.slug })
  check('second user joins and is told who to call', jb.peers?.[0] === a.user.id)
  check('host sees the newcomer', (await stateForA).participants.length === 2)

  const c = await guest('Chen')
  check('full room refuses a third person', (await emitAck(c.socket, 'room:join', { slug: room.slug })).error === 'This room is full.')

  // WebRTC signaling relay, both directions.
  let sig = once(a.socket, 'rtc:signal')
  b.socket.emit('rtc:signal', { to: a.user.id, data: { description: { type: 'offer', sdp: 'x' } } })
  let got = await sig
  check('offer relayed to host', got.from === b.user.id && got.data.description.type === 'offer')
  sig = once(b.socket, 'rtc:signal')
  a.socket.emit('rtc:signal', { to: b.user.id, data: { description: { type: 'answer', sdp: 'y' } } })
  check('answer relayed back', (await sig).from === a.user.id)
  let leaked = false
  c.socket.once('rtc:signal', () => (leaked = true))
  c.socket.emit('rtc:signal', { to: a.user.id, data: { candidate: {} } })

  let st = once(a.socket, 'room:state')
  b.socket.emit('room:mute', { muted: false })
  check('unmute is broadcast', (await st).participants.find((p) => p.id === b.user.id).muted === false)
  let sp = once(a.socket, 'room:speaking')
  b.socket.emit('room:speaking', { speaking: true })
  check('speaking indicator is broadcast', (await sp).speaking === true)
  st = once(a.socket, 'room:state')
  b.socket.emit('room:hand', { raised: true })
  check('raised hand is broadcast', (await st).participants.find((p) => p.id === b.user.id).hand === true)

  let chat = once(a.socket, 'room:chat')
  b.socket.emit('room:chat', { text: '  hello   there ' })
  check('room chat delivered and cleaned', (await chat).text === 'hello there')
  const rx = once(b.socket, 'room:reaction')
  a.socket.emit('room:reaction', { emoji: '👍' })
  check('reaction delivered', (await rx).emoji === '👍')

  // Host controls: a non-host cannot kick, the host can.
  b.socket.emit('host:kick', { userId: a.user.id })
  const fm = once(b.socket, 'room:force-mute')
  a.socket.emit('host:mute', { userId: b.user.id })
  await fm
  check('host can mute someone', true)
  const closed = once(b.socket, 'room:closed')
  a.socket.emit('host:kick', { userId: b.user.id })
  check('host can remove someone', (await closed).reason.includes('removed'))
  check('non-host kick was ignored', (await call(a, `/api/rooms/${room.slug}`)).room.participants.some((p) => p.id === a.user.id))
  check('removed user cannot rejoin', !!(await emitAck(b.socket, 'room:join', { slug: room.slug })).error)
  check('signal from outsider not relayed', !leaked)

  // Global chat, follow, profile.
  const hist = await emitAck(a.socket, 'global:subscribe', null)
  check('global chat history loads', Array.isArray(hist.messages))
  const gm = once(a.socket, 'global:message')
  b.socket.emit('global:send', { text: 'anyone up for a chat?' })
  check('global chat delivered', (await gm).user.name === 'Bilal')
  const f = await call(b, `/api/users/${a.user.id}/follow`, 'POST')
  check('follow', f.profile?.followers === 1 && f.profile.isFollowing)
  check('profile shows current room', (await call(b, `/api/users/${a.user.id}`)).profile.room?.slug === room.slug)
  const up = await call(a, '/api/me', 'PATCH', { name: 'Amna K', country: 'Pakistan', bio: 'Learning English' })
  check('profile edit', up.user?.name === 'Amna K')

  // Follow back opens private messages; blocking closes them.
  const early = await emitAck(b.socket, 'dm:send', { to: a.user.id, text: 'hi' })
  check('no private message before follow-back', !!early.error)
  const note1 = await call(a, '/api/notifications')
  check('followed user is notified', note1.items?.[0]?.type === 'follow' && note1.items[0].actor.id === b.user.id)
  check('unread count includes the notification', (await call(a, '/api/inbox')).notifications === 1)
  const friendNote = once(b.socket, 'notify')
  const fb = await call(a, `/api/users/${b.user.id}/follow`, 'POST')
  check('follow back makes them friends', fb.profile?.canMessage === true && fb.profile.followsMe)
  check('follow-back notification arrives live', (await friendNote).type === 'friend')
  check('friends list', (await call(a, '/api/friends')).people?.some((p) => p.id === b.user.id && p.online))
  const incoming = once(a.socket, 'dm:message')
  const sent = await emitAck(b.socket, 'dm:send', { to: a.user.id, text: ' private  hello ' })
  check('private message sent', sent.message?.text === 'private hello')
  check('private message delivered live', (await incoming).message.id === sent.message.id)
  check('outsider cannot read the conversation', (await call(c, `/api/dm/${a.user.id}`)).messages.length === 0)
  const convo = await call(a, '/api/dm')
  check('conversation list shows unread', convo.conversations?.[0]?.unread === 1 && convo.conversations[0].peer.id === b.user.id)
  const seen = once(b.socket, 'dm:read')
  const thread = await call(a, `/api/dm/${b.user.id}`)
  check('thread loads and marks read', thread.messages?.length === 1 && (await seen).by === a.user.id)
  check('unread count cleared', (await call(a, '/api/inbox')).messages === 0)
  const inviteNote = once(b.socket, 'notify')
  check('invite a friend to the room', (await emitAck(a.socket, 'room:invite', { userId: b.user.id })).ok === true && (await inviteNote).data.slug === room.slug)
  check('people search finds by name', (await call(a, '/api/people?q=bil')).people?.some((p) => p.id === b.user.id))
  check('followers list', (await call(null, `/api/users/${a.user.id}/followers`)).people?.length === 1)
  const blocked = await call(a, `/api/users/${b.user.id}/block`, 'POST')
  check('block removes the friendship', blocked.profile?.blocked && !blocked.profile.isFollowing && !blocked.profile.followsMe)
  check('blocked user cannot message', !!(await emitAck(b.socket, 'dm:send', { to: a.user.id, text: 'still there?' })).error)
  check('blocked user cannot follow again', (await call(b, `/api/users/${a.user.id}/follow`, 'POST')).status === 403)

  // Locked room.
  a.socket.emit('host:update', { locked: true })
  await new Promise((r) => setTimeout(r, 200))
  check('locked room refuses newcomers', (await emitAck(c.socket, 'room:join', { slug: room.slug })).error?.includes('locked'))

  const email = `t${Date.now()}@example.com`
  check('guest upgrades to account, keeps id', (await call(c, '/api/auth/signup', 'POST', { name: 'Chen', email, password: 'longpassword' })).user?.id === c.user.id)
  check('login with password', (await call(null, '/api/auth/login', 'POST', { email, password: 'longpassword' })).user?.id === c.user.id)
  check('wrong password rejected', (await call(null, '/api/auth/login', 'POST', { email, password: 'nope' })).status === 401)

  // Host leaving hands the room over / empties it.
  a.socket.emit('room:leave')
  await new Promise((r) => setTimeout(r, 400))
  check('room is empty after host leaves', (await call(null, `/api/rooms/${room.slug}`)).room.participants.length === 0)
  for (const x of [a, b, c]) x.socket.close()
} catch (err) {
  check('no unexpected error', false, err.message)
}
console.log(failed ? `\n${failed} check(s) failed` : '\nAll checks passed')
process.exit(failed ? 1 : 0)
