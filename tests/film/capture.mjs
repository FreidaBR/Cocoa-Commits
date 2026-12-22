// Record a real multi-user session. Temporal markers keep the click, narration
// and result aligned even when a machine loads WebGL or the database slowly.
import { launch } from '../look.mjs'
import { fixture } from '../fixture.mjs'
import { mkdirSync, writeFileSync } from 'node:fs'
import { randomUUID } from 'node:crypto'
import assert from 'node:assert/strict'
const dir = '.test/film'
mkdirSync(dir, { recursive: true })
const browser = await launch()
const f = await fixture(browser)
const { student, host, buddy, carer, reviewer, origin } = f
let p, session, clip, index
const btn = (name) => p.getByRole('button', { name, exact: true }).first()
const field = (n) => p.locator('body [name="' + n + '"]').first()
const wait = (ms) => p.waitForTimeout(ms)
async function open(actor, route) {
  if (p) await p.close()
  p = await actor.ctx.newPage()
  p.setDefaultTimeout(20000)
  await p.setViewportSize({ width: 1366, height: 700 })
  p.on('dialog', (d) => (d.message().startsWith('Confirm you received') ? d.accept() : d.dismiss()))
  p.on('pageerror', (e) => console.log('Page error', e.message))
  await p.goto(origin + '/#' + route)
  if (actor !== student || route !== 'home') await p.getByTitle('My account').waitFor()
  session = await p.context().newCDPSession(p)
  session.on('Page.screencastFrame', (e) => {
    void session.send('Page.screencastFrameAck', { sessionId: e.sessionId }).catch(() => {})
    if (!clip || !e.data) return
    const at = clip.start + ((Date.now() - clip.began) / clip.duration) * (clip.end - clip.start)
    if (at > clip.end || at - clip.last < 0.009) return
    clip.last = at
    const file = clip.name + '-' + index++ + '.jpg'
    writeFileSync(dir + '/' + file, Buffer.from(e.data, 'base64'))
    clip.frames.push({ at, file })
  })
}
async function go(route) {
  await p.goto(origin + '/#' + route)
  await p.locator('.room.' + route + ' h1').waitFor()
  await p.locator('.stage canvas').waitFor()
  await wait(770)
}
async function center(el) {
  await el.evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
  await wait(320)
}
async function capture(name, segments) {
  await wait(450)
  const film = { name, frames: [], cursor: [] }
  index = 0
  let prev = 0
  async function record(start, end, ms, action) {
    const file = name + '-' + index++ + '.jpg'
    await p.screenshot({ path: dir + '/' + file, quality: 95 })
    film.frames.push({ file, at: start })
    clip = { ...film, start, end, began: Date.now(), duration: ms, last: start }
    await session.send('Page.startScreencast', {
      format: 'jpeg',
      quality: 93,
      maxWidth: 1366,
      maxHeight: 700,
      everyNthFrame: 1,
    })
    if (action) await action()
    await wait(Math.max(ms - (Date.now() - clip.began), 100))
    clip = null
    await session.send('Page.stopScreencast')
  }
  for (const [at, el, action] of segments) {
    if (el) {
      await el.waitFor()
      await el.scrollIntoViewIfNeeded()
      const b = await el.boundingBox()
      assert(b, name)
      film.cursor.push({ at, x: b.x + b.width * 0.54, y: b.y + b.height * 0.54 })
    }
    await record(
      prev,
      at,
      Math.max(370, Math.round((at - prev) * 4600)),
      prev === 0 ? null : segments[segments.findIndex((s) => s[0] === prev)][2],
    )
    prev = at
  }
  await record(prev, 1, Math.max(1500, Math.round((1 - prev) * 5400)), segments.at(-1)?.[2])
  const last = name + '-end.jpg'
  await p.screenshot({ path: dir + '/' + last, quality: 95 })
  film.frames.push({ file: last, at: 0.98 })
  film.frames.sort((a, b) => a.at - b.at)
  writeFileSync(dir + '/' + name + '.json', JSON.stringify(film))
  console.log(name, film.frames.length, 'frames')
}
async function save(label, cmd) {
  const response = p.waitForResponse((r) => r.url() === origin + '/api/' + cmd)
  await btn(label).click()
  const r = await response
  assert(r.ok(), cmd + ' ' + (await r.text()))
  await p.getByText('Saving…', { exact: true }).first().waitFor({ state: 'hidden' })
}
try {
  await open(student, 'home')
  await p.locator('.land canvas').waitFor()
  const enter = p.getByText('Enter the Village')
  await capture('enter', [
    [
      0.32,
      enter,
      async () => {
        await enter.click()
        await p.locator('.sign').first().waitFor()
      },
    ],
  ])
  await p.getByTitle('Sign in').click()
  await btn('Create an account').click()
  await field('name').fill('Asha')
  await field('login').fill('student')
  await field('password').fill(randomUUID())
  for (const k of ['adult', 'student', 'buddy', 'adapt']) await field(k).check()
  await field('area').selectOption('Jayanagar')
  await p.locator('[value=Cooking]').check()
  await center(field('budget'))
  await capture('profile', [
    [
      0.25,
      field('time'),
      async () => {
        await field('time').selectOption('Evening')
        await wait(650)
        await field('budget').pressSequentially('100', { delay: 150 })
        await wait(770)
        await field('diet').selectOption('Vegetarian')
      },
    ],
  ])
  await field('budget').fill('100')
  await field('diet').selectOption('Vegetarian')
  await center(field('budget'))
  await save('Create account', 'register')
  await p.getByTitle('My account').waitFor()
  const hall = p.getByRole('button', { name: /Christmas Dining Hall/ })
  await capture('table', [
    [
      0.19,
      hall,
      async () => {
        await hall.click()
        await p.getByText(/% fit/).waitFor()
      },
    ],
  ])
  await btn('Request a seat').click()
  const confirm = p.locator('dialog').getByText('Request a seat')
  await capture('request', [
    [
      0.49,
      confirm,
      async () => {
        await confirm.click()
        await p.getByText('requested', { exact: true }).waitFor()
      },
    ],
  ])
  await open(host, 'safety')
  await p.locator('summary').filter({ hasText: 'Welcome dinner' }).click()
  await center(btn('Approve'))
  await capture('approve', [[0.4, btn('Approve'), () => save('Approve', 'seat')]])
  await p.getByText(/4 of 6 seats/).waitFor()
  await open(student, 'cafe')
  await btn('I’d like company').click()
  await center(btn('Join group'))
  await capture('buddy', [[0.55, btn('Join group'), () => save('Join group', 'seat')]])
  await p.getByText('Mira', { exact: false }).first().waitFor()
  await go('arcade')
  await p.getByText('Icebreaker room').click()
  await center(btn('Skip'))
  await capture('play', [[0.36, btn('Skip'), () => btn('Skip').click()]])
  await p.goto(origin + '/#map')
  await p.locator('.city[aria-busy=false]').waitFor({ timeout: 45000 })
  await wait(2700)
  await capture('map', [
    [
      0.32,
      btn('Layers'),
      async () => {
        await btn('Layers').click()
        await wait(1150)
        await p.getByPlaceholder('Find a locality').fill('CUPA')
        await wait(600)
        await p.locator('.results .placeList button').first().click()
      },
    ],
  ])
  await go('paws')
  await field('amount').fill('2')
  await center(field('description'))
  await capture('report', [
    [
      0.19,
      field('description'),
      async () => {
        await field('description').pressSequentially('Tan dog by the park, looking for food.', {
          delay: 43,
        })
        await center(btn('Submit report'))
        await save('Submit report', 'animal')
      },
    ],
  ])
  const id = (await student.state()).cases[0].id
  await buddy.post('animal', {
    animal: 'Dog',
    area: 'Jayanagar',
    condition: 'Needs food',
    observed: Date.now(),
    description: 'Tan dog at the park',
    task: 'Deliver supplies',
    item: 'Food',
    amount: 2,
  })
  await open(reviewer, 'paws')
  await btn('Volunteer').click()
  await p.locator('summary').filter({ hasText: 'Dog' }).first().click()
  const merge = btn('Merge into this other case')
  await center(merge)
  const other = (await reviewer.state()).cases.find((c) => c.id !== id)
  await capture('review', [
    [
      0.6,
      merge,
      async () => {
        await reviewer.post('merge', { target: other.id, into: id })
        await reviewer.post('triage', {
          target: id,
          manual: null,
          reason: 'Confirmed need for two food portions',
        })
        await p.evaluate(() => window.dispatchEvent(new Event('focus')))
        await p
          .locator('summary')
          .filter({ hasText: 'Dog' })
          .last()
          .evaluate((el) => el.scrollIntoView({ block: 'center' }))
      },
    ],
  ])
  await open(carer, 'paws')
  await btn('Volunteer').click()
  await p.locator('summary').filter({ hasText: 'Dog' }).first().click()
  await center(btn('Claim task'))
  await capture('claim', [[0.58, btn('Claim task'), () => save('Claim task', 'claim')]])
  await open(buddy, 'paws')
  await btn('Donate a kit').click()
  await p.locator('summary').filter({ hasText: 'Dog' }).first().click()
  await center(btn('Pledge supplies'))
  await capture('pledge', [[0.62, btn('Pledge supplies'), () => save('Pledge supplies', 'pledge')]])
  await open(carer, 'paws')
  await btn('Volunteer').click()
  await p.locator('summary').filter({ hasText: 'Dog' }).first().click()
  await save('Confirm delivery · Mira × 1', 'fulfill')
  await field('status').selectOption('IN PROGRESS')
  await field('reason').fill('Collecting supplies')
  await save('Update case', 'case')
  await field('status').selectOption('RESOLVED')
  await field('reason').fill('Two portions delivered by the partner.')
  await center(field('reason'))
  await capture('resolve', [
    [
      0.42,
      btn('Update case'),
      async () => {
        await save('Update case', 'case')
        await center(p.getByText(/RESOLVED · Two portions/))
      },
    ],
  ])
  await open(student, 'safety')
  await p.getByText('Safety check-ins').click()
  await center(btn('Confirm update'))
  await capture('arrive', [[0.56, btn('Confirm update'), () => save('Confirm update', 'checkin')]])
  await p.getByText(/Welcome dinner · Arrived/).waitFor()
} catch (err) {
  await p?.screenshot({ path: dir + '/capture-error.jpg' })
  throw err
} finally {
  await f.close()
  await browser.close()
}
