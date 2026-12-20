import { execFileSync } from 'node:child_process'
import { prune } from '../server/retention.mjs'
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import sharp from 'sharp'
import { storage } from '../server/store.mjs'
import { api } from '../server/api.mjs'
import { calendar } from '../server/validation.mjs'
import { priority } from '../server/animals.mjs'
import { matches } from '../server/events.mjs'
import { weatherService } from '../server/weather.mjs'
const profile = {
  languages: ['English'],
  roles: ['Host', 'Volunteer', 'Participant', 'Donor'],
  interests: ['Cooking'],
  area: 'Jayanagar',
  time: 'Any',
  budget: 250,
  zone: 'Asia/Kolkata',
  volunteer: true,
  buddy: true,
  skills: ['Deliver supplies', 'Contact rescue'],
  diet: 'Vegetarian',
}
const event = {
  kind: 'Dinner',
  title: 'Team supper',
  price: 50,
  venue: 'Private',
  address: 'Secret door',
  instructions: 'Side entrance',
  meeting: '',
  source: '',
  area: 'Jayanagar',
  capacity: 1,
  groupSize: 1,
  waitlist: true,
  when: Date.now() + 8 * 86400000,
  languages: ['English'],
  diet: ['Vegetarian'],
  interests: ['Cooking'],
}
test('Advent timezone and 24 day limits', () => {
  assert.equal(calendar('Asia/Kolkata', new Date('2026-11-30T21:00Z')).unlocked, 1)
  assert.equal(calendar('America/Los_Angeles', new Date('2026-11-30T21:00Z')).unlocked, 0)
  assert.equal(calendar('Asia/Kolkata', new Date('2026-12-29')).unlocked, 24)
})
test('ranking constraints, virtual normalization and weather uncertainty', async () => {
  const e = { ...event, status: 'published' },
    m = matches(e, profile, 1)
  assert.equal(m.score, 90)
  assert(m.recommended)
  for (const changes of [{ budget: 20 }, { accessible: true }, { diet: 'vegan' }])
    assert(!matches(e, { ...profile, ...changes }, 1).recommended)
  assert(!matches(e, profile, 0).recommended)
  assert.equal(matches({ ...e, venue: 'Online' }, profile, 1).score, 88)
  const c = { condition: 'Injured', observed: 0, amount: 3 }
  assert.equal(priority(c, { rain: 9, feels: 22 }, 0, 86400000), 100)
  assert.equal(priority(c, null, 3, 86400000), 60)
  const off = weatherService(async () => {
    throw Error()
  })
  await off.refresh()
  assert.equal(off.read(), null)
})
test('multi-account API, permissions, transactions, files and deletion', async (t) => {
  const file = join(mkdtempSync(join(tmpdir(), 'commons-')), 'test.db')
  let s = storage(file)
  const server = createServer(api(s, { weather: { refresh: () => {}, read: () => null } }))
  await new Promise((r) => server.listen(0, '127.0.0.1', r))
  t.after(() => {
    server.close()
    s.db.close()
  })
  const base = 'http://127.0.0.1:' + server.address().port + '/api/'
  const password = 'a test-only long password'
  function client() {
    let cookie = ''
    async function send(action, body, expected = 200) {
      const r = await fetch(base + action, {
        method: body ? 'POST' : 'GET',
        headers: { 'x-commons': '1', 'content-type': 'application/json', cookie },
        body: body ? JSON.stringify({ nonce: randomUUID(), ...body }) : null,
      })
      cookie = r.headers.get('set-cookie')?.split(';')[0] ?? cookie
      const result = r.headers.get('content-type')?.includes('json')
        ? await r.json()
        : await r.arrayBuffer()
      if (expected) assert.equal(r.status, expected, action + ' ' + (result.error || ''))
      return expected ? result : r.status
    }
    send.state = () => send('state')
    send.create = (login) => send('register', { ...profile, name: login, login, password, adult: true })
    return send
  }
  const admin = client(),
    host = client(),
    a = client(),
    b = client(),
    c = client(),
    guest = client()
  const cross = await fetch(base + 'register', {
    method: 'POST',
    headers: { 'X-Commons': '1', Origin: 'https://unrelated.example' },
  })
  assert.equal(cross.status, 403)
  await guest('request', {}, 401)
  await a('register', { login: 'kid', password, adult: false }, 403)
  for (const [actor, name] of [
    [admin, 'reviewer'],
    [host, 'organizer'],
    [a, 'alice'],
    [b, 'beth'],
    [c, 'clara'],
  ])
    await actor.create(name)
  const moderator = (...args) =>
    execFileSync(process.execPath, ['server/moderator.mjs', 'reviewer', ...args], {
      env: { ...process.env, COMMONS_DB: file },
      windowsHide: true,
    })
  moderator()
  assert.equal((await admin.state()).me.admin, true)
  moderator('--remove')
  assert.equal((await admin.state()).me.admin, false)
  moderator()
  const photo =
    'data:image/jpeg;base64,' +
    (
      await sharp({ create: { width: 4, height: 4, channels: 3, background: '#005566' } })
        .jpeg()
        .toBuffer()
    ).toString('base64')
  await a('profile', { ...profile, name: 'alice', admin: true })
  assert.equal((await a.state()).me.admin, false)
  await host('event', { ...event, venue: 'Online', meeting: 'http://insecure.example' }, 400)
  await host('event', event)
  assert.equal((await guest.state()).events.length, 0)
  const eid = (await host.state()).events[0].id
  await a('eventReview', { target: eid, status: 'published' }, 403)
  await admin('eventReview', { target: eid, status: 'published' }, 409)
  await host('verify', { evidence: 'Test document', photo })
  const cert = (await admin.state()).verifications[0]
  await a('photos/' + cert.photo, null, 403)
  await admin('photos/' + cert.photo)
  await admin('verifyReview', { target: cert.id, note: 'Reviewed', status: 'approved' })
  await admin('eventReview', { target: eid, status: 'published' })
  assert(!JSON.stringify(await guest.state()).includes('Secret door'))
  const apply = { event: eid, consent: true, group: true }
  await a('request', apply)
  await a('request', apply)
  await b('request', apply)
  const rows = (await host.state()).events[0].attendees
  assert.equal(rows.length, 2)
  const statuses = await Promise.all(
    rows.map((v) => host('seat', { target: v.id, status: 'approved' }, null)),
  )
  assert.deepEqual([...statuses].sort(), [200, 409])
  const win = statuses[0] === 200 ? a : b
  assert.equal((await win.state()).events[0].address, 'Secret door')
  await c('request', apply)
  assert.equal((await c.state()).events[0].seat.status, 'waitlisted')
  const reservation = (await win.state()).events[0].seat
  await win('checkin', { target: eid, state: 'Arrived' })
  await win('seat', { target: reservation.id, status: 'cancelled' })
  assert.equal((await win.state()).events[0].address, '')
  assert.equal((await host.state()).events[0].available, 1)
  await host('event', { ...event, title: 'Larger dinner', capacity: 5, groupSize: 3 })
  const bigger = (await host.state()).events.find((e) => e.title === 'Larger dinner').id
  await admin('eventReview', { target: bigger, status: 'published' })
  for (const actor of [a, b, c]) await actor('request', { ...apply, event: bigger })
  for (const r of (await host.state()).events.find((e) => e.id === bigger).attendees)
    await host('seat', { target: r.id, status: 'approved' })
  const myGroup = async (actor) =>
    (await actor.state()).events.find((e) => e.id === bigger).groupMembers
  assert.equal((await myGroup(a)).length, 2)
  for (const actor of [a, b, c])
    await actor('exchange', { target: bigger, mode: 'join', consent: true, budget: 150 })
  await host('exchange', { target: bigger, mode: 'draw' })
  for (const actor of [a, b, c]) {
    const view = await actor.state()
    assert.notEqual(view.exchanges.find((x) => x.id === bigger).recipient, view.me.name)
  }
  await a('contact', { login: 'beth' })
  await b('contactReply', { target: (await b.state()).contacts[0].id, accept: true })
  const bid = (await b.state()).me.id
  await a('checkin', { target: bigger, state: 'Arrived', contact: bid })
  assert((await b.state()).notices.some((n) => n.message.includes('Arrived')))
  await a('block', { target: bid })
  assert.equal((await b.state()).contacts.length, 0)
  assert(!(await myGroup(a)).some((u) => u.id === bid))
  const data = {
    area: 'Jayanagar',
    task: 'Deliver supplies',
    amount: 3,
    item: 'Food',
    animal: 'Dog',
    condition: 'Needs food',
    description: 'Small tan dog',
    observed: Date.now(),
    photo,
  }
  const nonce = randomUUID()
  await host('animal', { ...data, nonce })
  await host('animal', { ...data, nonce })
  assert.equal((await guest.state()).cases.length, 1)
  await host('animal', data)
  const [x, y] = (await admin.state()).cases
  assert.equal(x.duplicates[0].id, y.id)
  await c('claim', { target: x.id }, 403)
  await c('photos/' + x.timeline[0].photo, null, 403)
  assert(!JSON.stringify(await guest.state()).includes('Small tan dog'))
  await admin('merge', { target: y.id, into: x.id })
  await admin('triage', { target: x.id, reason: 'Partner requested food', manual: null })
  const claims = await Promise.all([a, b].map((v) => v('claim', { target: x.id }, null)))
  assert.deepEqual([...claims].sort(), [200, 409])
  const lead = claims[0] === 200 ? a : b
  await lead('photos/' + x.timeline[0].photo)
  await c('pledge', { target: x.id, amount: 2 })
  const pledge = (await c.state()).pledges[0]
  await lead('fulfill', { target: x.id, pledge: pledge.id, status: 'fulfilled' })
  await c('case', { target: x.id, status: 'RESOLVED', reason: 'no' }, 403)
  for (const status of ['IN PROGRESS', 'RESOLVED'])
    await lead('case', { target: x.id, status, reason: 'Food delivered' })
  assert.equal((await admin.state()).cases.find((v) => v.id === x.id).status, 'RESOLVED')
  await lead('case', { target: x.id, status: 'RESOLVED', reason: 'again' }, 409)
  await host('case', { target: x.id, status: 'REOPEN', reason: 'Another sighting' })
  await c('claim', { target: x.id }, 403)
  await admin('triage', { target: x.id, reason: 'New report checked', manual: 88 })
  await c('claim', { target: x.id })
  await lead('help', { target: x.id })
  await lead('case', { target: x.id, status: 'UPDATE', reason: 'Partner contacted' })
  assert.equal((await c.state()).cases.find((v) => v.id === x.id).helpers, 1)
  await c('case', { target: x.id, status: 'ESCALATED', reason: 'Need a rescue team' })
  assert.equal((await c.state()).cases.find((v) => v.id === x.id).task, 'Contact rescue')
  await a('report', { kind: 'event', target: bigger, reason: 'Check details' })
  await admin('moderate', {
    target: (await admin.state()).reports[0].id,
    status: 'suspended',
    note: 'Under review',
  })
  assert(!(await guest.state()).events.some((e) => e.id === bigger))
  const { unlocked } = (await a.state()).calendar
  if (unlocked > 0) {
    const p = {
      day: 1,
      status: 'completed',
      challenge: 'Reflection',
      reflection: 'for me',
      variant: 0,
      photo,
    }
    await a('advent', p)
    await a('advent', p)
    const progress = (await a.state()).progress
    assert.equal(progress.length, 1)
    await admin('photos/' + progress[0].photo, null, 403)
  }
  if (unlocked < 24)
    await a(
      'advent',
      { day: 24, status: 'completed', challenge: 'future', reflection: '', variant: 0 },
      409,
    )
  await a('social', { target: 'cafe', choice: 'mute' })
  assert.equal((await a.state()).social.length, 1)
  await a('social', { target: 'cafe', choice: 'restore' })
  await a('score', { game: 'Snowball Challenge', points: 4 })
  await a('logout', {})
  assert.equal((await a.state()).me, null)
  await a('login', { login: 'alice', password })
  assert.equal((await a.state()).scores[0].best, 4)
  await a('delete', { password })
  await a('login', { login: 'alice', password }, 401)
  s.db.close()
  s = storage(file)
  assert.equal(s.all('case').length, 2)
})

test('retention, expired organizer access, urgent referral and partner stock', async (t) => {
  const s = storage(':memory:')
  t.after(() => s.db.close())
  const { animals, animalView } = await import('../server/animals.mjs')

  const { publicEvent } = await import('../server/events.mjs')
  const user = { ...profile, id: 'partner' }
  const admin = { ...profile, id: 'mod', admin: true }
  const now = Date.now(),
    day = 86400000
  const e = { ...event, owner: user.id, status: 'published' }
  s.put('verify', 'partner', '', { status: 'approved', expires: now + day })
  assert(publicEvent(s, e))
  animals(s, user, 'resource', {
    area: 'Jayanagar',
    title: 'Kitchen',
    kind: 'Feeding station',
    stock: 4,
    item: 'Food',
    source: 'https://example.org',
  })
  assert.equal(animalView(s, null, null).resources.length, 0)
  const target = s.all('resource')[0].id
  animals(s, admin, 'resourceReview', { target, status: 'approved' })
  animals(s, user, 'stock', { target, stock: 2 })
  assert.equal(animalView(s, null, null).resources[0].stock, 2)
  animals(s, user, 'animal', {
    area: 'Jayanagar',
    animal: 'Cat',
    condition: 'Injured',
    amount: 3,
    task: 'Deliver supplies',
    description: 'test case',
    item: 'Food',
    observed: now,
  })
  const report = animalView(s, null, null).cases[0]
  assert.equal(report.urgent, true)
  assert.equal(report.task, 'Contact rescue')
  assert.equal(report.status, 'ESCALATED')
  assert.equal(report.stock, 2)
  s.put('notice', 'partner', 'table', { message: 'Reminder' })
  s.put('checkin', 'partner', 'abc', { state: 'Arrived' })
  s.put('advent', 'partner', '2026-1', { photo: 'sample' })
  for (const key of ['sample', 'orphan'])
    s.db.prepare('INSERT INTO photos VALUES(?,?,?)').run(key, 'partner', new Uint8Array([1]))
  const retained = () => s.db.prepare('SELECT count(*) AS n FROM photos').get().n
  prune(s, now + 40 * day)
  assert.equal(retained(), 1)
  assert.equal(s.all('notice').length + s.all('checkin').length, 0)
  s.replace('verify', 'partner', '', { status: 'approved', expires: now - 1 })
  assert(!publicEvent(s, e))
  assert.throws(() => animals(s, user, 'stock', { target, stock: 3 }))
  prune(s, now + 405 * day)
  assert.equal(retained(), 0)
  assert.equal(s.all('advent').length, 0)
  assert.equal(s.all('case').length, 1)
})
