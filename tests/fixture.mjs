import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { once } from 'node:events'

// Dedicated process and database. No seed command can point this at a real pilot.
export async function fixture(browser) {
  Object.assign(process.env, {
    COMMONS_DB: ':memory:',
    PORT: '0',
    HOST: '127.0.0.1',
    PUBLIC_ORIGIN: '',
  })
  const { server, store } = await import('../server/start.mjs')
  if (!server.listening) await once(server, 'listening')
  const origin = 'http://127.0.0.1:' + server.address().port
  const contexts = []
  const actor = async (login, name, roles = []) => {
    const ctx = await browser.newContext({ viewport: { width: 1280, height: 800 } })
    contexts.push(ctx)
    async function post(command, data) {
      const r = await ctx.request.post(origin + '/api/' + command, {
        headers: { 'X-Commons': '1' },
        data: { ...data, nonce: randomUUID() },
      })
      assert.equal(r.status(), 200, command + ' ' + (await r.text()))
    }
    const password = randomUUID()
    if (login)
      await post('register', {
        login,
        name,
        roles,
        password,
        adult: true,
        area: 'Jayanagar',
        zone: 'Asia/Kolkata',
        time: 'Any',
        diet: 'Vegetarian',
        interests: ['Cooking'],
        languages: ['English'],
        buddy: true,
        skills: ['Deliver supplies'],
        volunteer: roles.includes('Volunteer'),
      })
    return {
      ctx,
      post,
      login,
      password,
      state: async () => await (await ctx.request.get(origin + '/api/state')).json(),
    }
  }
  const reviewer = await actor('reviewer', 'Demo reviewer', ['Participant'])
  store.db.exec("UPDATE users SET admin=1 WHERE login='reviewer'")
  const host = await actor('organizer', 'Demo community kitchen', ['Host'])
  const buddy = await actor('guest', 'Mira', ['Participant', 'Donor'])
  const carer = await actor('volunteer', 'Jo', ['Volunteer'])
  await host.post('verify', { evidence: 'Demo only. Temporary organizer for browser checks.' })
  await reviewer.post('verifyReview', {
    target: (await reviewer.state()).verifications[0].id,
    status: 'approved',
    note: 'Test fixture only',
  })
  const when = new Date()
  when.setUTCDate(when.getUTCDate() + 2)
  when.setUTCHours(13, 0, 0, 0)
  const event = {
    title: 'Demo · Welcome dinner',
    kind: 'Dinner',
    venue: 'Private',
    area: 'Jayanagar',
    address: 'Demo hall, side entrance',
    when: when.getTime(),
    price: 0,
    groupSize: 3,
    capacity: 6,
    accessible: true,
    waitlist: true,
    meeting: '',
    source: '',
    instructions: 'Join the welcome table at the entrance.',
    languages: ['English', 'Kannada'],
    interests: ['Cooking', 'Games'],
    diet: ['Vegetarian'],
  }
  await host.post('event', event)
  await host.post('event', {
    ...event,
    church: true,
    venue: 'Public',
    address: 'Jayanagar, Bengaluru (demo only)',
    title: 'Demo · Community carols',
    kind: 'Carols',
    when: event.when + 86400000,
    source: 'https://example.org/',
    instructions: 'Simulated listing for this walkthrough. No real service.',
  })
  for (const e of (await host.state()).events)
    await reviewer.post('eventReview', { target: e.id, status: 'published' })
  const dinner = (await host.state()).events.find((e) => !e.church)
  await buddy.post('request', { event: dinner.id, group: true, consent: true })
  const first = (await host.state()).events.find((e) => !e.church).attendees[0]
  await host.post('seat', { target: first.id, status: 'approved' })
  await reviewer.post('resource', {
    title: 'Demo · Community pantry',
    area: 'Jayanagar',
    kind: 'Feeding station',
    source: 'https://example.org/',
    stock: 1,
    item: 'Food',
  })
  const student = await actor()
  return {
    origin,
    student,
    host,
    buddy,
    reviewer,
    carer,
    actor,
    async close() {
      for (const ctx of contexts) await ctx.close()
      server.close()
      store.db.close()
    },
  }
}
