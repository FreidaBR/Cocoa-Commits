import { scrypt, randomBytes, randomUUID, timingSafeEqual, createHash } from 'node:crypto'
import { promisify } from 'node:util'
import sharp from 'sharp'
import { z } from 'zod'
import { check } from './store.mjs'
import { account, credentials } from './validation.mjs'
import { booking, eventView } from './events.mjs'
import { animals, animalView } from './animals.mjs'
import { community, communityView } from './community.mjs'
import { weatherService } from './weather.mjs'
import { interpretPip, pipAIAvailable } from './pip.mjs'
const derive = promisify(scrypt)
const digest = (s) => createHash('sha256').update(s).digest('hex')
const sessionKey = (req) =>
  digest(req.headers.cookie?.match(/(?:^|;\s*)commons=([a-f0-9]{64})(?:;|$)/)?.[1] || '')
const hashPassword = async (pass, salt) =>
  derive(pass, salt, 64, { N: 2 ** 15, r: 8, p: 3, maxmem: 64 * 1024 * 1024 })
async function verify(hash, password) {
  const [salt, stored] = hash?.split(':') || [randomBytes(16).toString('hex'), '']
  const key = await hashPassword(password, salt)
  check(
    stored && timingSafeEqual(key, Buffer.from(stored, 'hex')),
    'Incorrect username or password.',
    401,
  )
}
async function read(req) {
  check(req.headers['content-type']?.split(';')[0] === 'application/json', 'JSON required.', 415)
  const parts = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    check(size <= 4600000, 'Please use a photo smaller than 3 MB.', 413)
    parts.push(chunk)
  }
  try {
    return z.record(z.string(), z.unknown()).parse(JSON.parse(Buffer.concat(parts).toString()))
  } catch {
    check(false, 'Invalid request.', 400)
  }
}
async function resize(raw) {
  check(
    typeof raw === 'string' && /^data:image\/(jpeg|webp|png);base64,/.test(raw),
    'Upload a JPEG, PNG or WebP photo.',
    400,
  )
  try {
    const bytes = Buffer.from(raw.split(',')[1], 'base64')
    if (bytes.length > 3 * 1024 * 1024) throw Error()
    const img = sharp(bytes, { limitInputPixels: 18000000 })
    const meta = await img.metadata()
    if (!['jpeg', 'png', 'webp'].includes(meta.format)) throw Error()
    return await img
      .rotate()
      .resize(1280, 1280, { fit: 'inside', withoutEnlargement: true })
      .jpeg({ quality: 80 })
      .toBuffer()
  } catch {
    check(false, 'Invalid photo or image over 18 megapixels.', 400)
  }
}
function readImage(s, user, id) {
  const img = s.db.prepare('SELECT owner,bytes FROM photos WHERE id=?').get(id)
  check(img, 'Attachment missing.', 404)
  if (img.owner === user.id) return img.bytes
  const allowed =
    (user.admin && ['report', 'verify'].some((k) => s.all(k).some((o) => o.photo === id))) ||
    s
      .all('case')
      .some(
        (c) =>
          (user.admin ||
            (!c.hidden &&
              !s.blocked(c.owner, user.id) &&
              (user.id === c.owner || c.assignee === user.id || c.helpers.includes(user.id)))) &&
          c.timeline.some((t) => t.photo === id),
      )
  check(allowed)
  return img.bytes
}
function erase(s, u) {
  const id = u.id
  for (const r of s.all('case')) {
    if (r.owner === id) continue
    if (r.assignee === id) {
      r.assignee = null
      if (['ASSIGNED', 'IN PROGRESS'].includes(r.status)) r.status = 'NEW'
    }
    r.helpers = r.helpers.filter((v) => v !== id)
    r.timeline = r.timeline.map((t) =>
      t.actor === id ? { actor: 'deleted', at: t.at, message: 'Former member update' } : t,
    )
    s.update('case', r)
  }
  for (const kind of ['event', 'case'])
    for (const r of s.mine(kind, id))
      s.db.prepare("DELETE FROM records WHERE parent=? AND kind NOT IN ('report','block')").run(r.id)
  s.db
    .prepare(
      "DELETE FROM records WHERE owner=? OR (parent=? AND kind='contact') OR json_extract(body,'$.source')=?",
    )
    .run(id, id, id)
  for (const table of ['photos', 'commands'])
    s.db.prepare('DELETE FROM ' + table + ' WHERE owner=?').run(id)
  s.db.prepare('DELETE FROM users WHERE id=?').run(id)
}
function metrics(s) {
  const cases = s.all('case'),
    done = cases.filter((c) => c.status === 'RESOLVED')
  const elapsed = (state) =>
    cases.flatMap((c) =>
      c.timeline
        .filter((t) => t.message.startsWith(state))
        .slice(0, 1)
        .map((t) => t.at - c.created),
    )
  const mean = (a) => (a.length ? Math.round(a.reduce((x, y) => x + y, 0) / a.length / 60000) : null)
  return {
    bookings: s.all('seat').filter((v) => v.status === 'approved').length,
    groupOptIns: s.all('seat').filter((v) => v.status === 'approved' && v.group).length,
    reports: cases.length,
    resolved: done.length,
    merged: cases.filter((c) => c.status === 'MERGED').length,
    claimMinutes: mean(elapsed('Primary volunteer')),
    resolutionMinutes: mean(elapsed('RESOLVED')),
    acts: s.all('advent').filter((r) => r.status === 'completed').length,
    rounds: s.all('score').reduce((n, x) => n + x.rounds, 0),
  }
}
export function api(s, { weather = weatherService(), origin = process.env.PUBLIC_ORIGIN } = {}) {
  const db = s.db,
    limits = new Map()
  function rate(key, max) {
    const now = Date.now()
    if (limits.size > 5000) for (const [k, v] of limits) if (v.end < now) limits.delete(k)
    if (!limits.has(key) || limits.get(key).end < now) limits.set(key, { end: now + 60000, hits: 0 })
    check(++limits.get(key).hits <= max, 'Please wait a minute before trying again.', 429)
  }
  const current = (key) => {
    const session = db
      .prepare('SELECT owner FROM sessions WHERE key=? AND expires>?')
      .get(key, Date.now())
    return session ? s.user(session.owner) : null
  }
  function view(u) {
    const w = weather.read()
    return {
      me: u,
      events: eventView(s, u),
      weather: w,
      features: { pipAI: pipAIAvailable() },
      ...animalView(s, u, w),
      ...(u ? communityView(s, u) : {}),
      metrics: u?.admin ? metrics(s) : undefined,
    }
  }
  function dispatch(u, action, body, photo) {
    if (['event', 'eventReview', 'request', 'seat', 'save'].includes(action))
      return booking(s, u, action, body)
    if (
      [
        'resource',
        'resourceReview',
        'stock',
        'animal',
        'triage',
        'claim',
        'merge',
        'help',
        'case',
        'pledge',
        'fulfill',
      ].includes(action)
    )
      return animals(s, u, action, body, photo)
    return community(s, u, action, body, photo)
  }
  async function handle(req, res) {
    const key = sessionKey(req)
    const path = req.url.split('?')[0]
    const ip = req.socket.remoteAddress
    const forwardedProtocol = req.headers['x-forwarded-proto']
    const protocol =
      typeof forwardedProtocol === 'string'
        ? forwardedProtocol.split(',')[0].trim()
        : 'http'
    const requestOrigin = origin || `${protocol}://${req.headers.host}`
    const secure = requestOrigin.startsWith('https:') ? '; Secure' : ''
    const setCookie = (token) =>
      res.setHeader(
        'Set-Cookie',
        'commons=' +
          token +
          '; HttpOnly; Path=/; SameSite=Lax; Max-Age=' +
          (token ? 43200 : 0) +
          secure,
      )
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Type', 'application/json; charset=utf-8')
    if (req.method === 'GET' && path === '/api/state') {
      void weather.refresh()
      return s.tx(() => view(current(key)), true)
    }
    if (req.method === 'GET' && path.startsWith('/api/photos/')) {
      const u = current(key)
      check(u, 'Sign in first.', 401)
      const bytes = readImage(s, u, path.slice(12))
      res.setHeader('Content-Type', 'image/jpeg')
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
      res.end(bytes)
      return
    }
    check(req.method === 'POST' && path.startsWith('/api/'), 'Unknown route.', 404)
    check(
      req.headers['x-commons'] === '1' &&
        (!req.headers.origin || req.headers.origin === requestOrigin),
      'Cross-origin request denied.',
    )
    const action = path.slice(5)
    rate(ip, 240)
    const b = await read(req)
    if (['login', 'register'].includes(action)) {
      rate('auth' + ip, 30)
      const { login, password } = credentials.parse(b)
      const old = db.prepare('SELECT * FROM users WHERE login=?').get(login)
      let hash, profile
      if (action === 'register') {
        check(!old, 'Choose another username.', 409)
        check(b.adult === true, 'Registration is limited to adults.')
        profile = account.parse(b)
        const salt = randomBytes(16).toString('hex')
        hash = salt + ':' + (await hashPassword(password, salt)).toString('hex')
      } else await verify(old?.hash, password)
      const token = randomBytes(32).toString('hex')
      s.tx(() => {
        const uid = old?.id || randomUUID()
        if (action === 'register') {
          check(
            !db.prepare('SELECT 1 FROM users WHERE login=?').get(login),
            'Choose another username.',
            409,
          )
          db.prepare('INSERT INTO users (id,login,hash,profile) VALUES(?,?,?,?)').run(
            uid,
            login,
            hash,
            JSON.stringify(profile),
          )
        }
        db.prepare('DELETE FROM sessions WHERE key=? OR expires<=?').run(key, Date.now())
        db.prepare('INSERT INTO sessions VALUES(?,?,?)').run(digest(token), uid, Date.now() + 43200000)
      })
      setCookie(token)
      return { ok: true }
    }
    if (action === 'pip') {
      rate('pip:' + ip, 12)
      return interpretPip(b)
    }
    if (action === 'logout') {
      db.prepare('DELETE FROM sessions WHERE key=?').run(key)
      setCookie('')
      return { ok: true }
    }
    const u = current(key)
    check(u, 'Sign in to continue.', 401)
    if (action === 'delete') {
      const row = db.prepare('SELECT hash FROM users WHERE id=?').get(u.id)
      await verify(row.hash, z.string().min(12).max(128).parse(b.password))
      s.tx(() => erase(s, u))
      setCookie('')
      return { ok: true }
    }
    const nonce = z.string().uuid().parse(b.nonce)
    const bytes =
      b.photo && ['verify', 'report', 'case', 'animal', 'advent', 'triage'].includes(action)
        ? await resize(b.photo)
        : null
    return s.tx(() => {
      const fresh = current(key)
      check(fresh && fresh.id === u.id, 'Please sign in again.', 401)
      if (
        !db.prepare('INSERT OR IGNORE INTO commands VALUES(?,?,?)').run(u.id, nonce, Date.now()).changes
      )
        return { ok: true }
      let attachment
      if (bytes) {
        attachment = randomUUID()
        db.prepare('INSERT INTO photos VALUES(?,?,?)').run(attachment, u.id, bytes)
      }
      dispatch(fresh, action, b, attachment)
      return { ok: true }
    })
  }
  return async (req, res) => {
    try {
      const result = await handle(req, res)
      if (!res.writableEnded) res.end(JSON.stringify(result))
    } catch (err) {
      if (res.writableEnded) return
      const invalid = err instanceof z.ZodError
      res.statusCode = invalid ? 400 : err.status || 500
      if (res.statusCode === 500) console.error('Server error:', err.code || err.name)
      const issue = invalid && err.issues[0]
      res.end(
        JSON.stringify({
          error: issue
            ? [issue.path.join(' '), issue.message].join(' ')
            : err.status
              ? err.message
              : 'Unable to complete that action.',
        }),
      )
    }
  }
}
