import assert from 'node:assert/strict'
import { launch } from './look.mjs'
import { fixture } from './fixture.mjs'
const browser = await launch(),
  f = await fixture(browser)
const errors = []
let p
const field = (n) => p.locator('body [name="' + n + '"]').first()
const button = (name) => p.getByRole('button', { name, exact: true }).first()
const click = (name) => button(name).click()
async function as(user, route) {
  if (p) await p.close()
  p = await user.ctx.newPage()
  p.setDefaultTimeout(10000)
  p.on('pageerror', (e) => errors.push(e.message))
  p.on('dialog', (d) =>
    d.message().startsWith('Have you checked') || d.message().startsWith('Cancel your request')
      ? d.accept()
      : d.dismiss(),
  )
  await p.goto(f.origin + '/#' + route)
  await p.getByTitle('My account').waitFor()
  await p.getByTitle('Village guide').click()
  await p.getByText('Use lightweight mode').click()
}
async function save(name, action, scope) {
  const response = p.waitForResponse((r) => r.url() === f.origin + '/api/' + action)
  await (scope || p).getByRole('button', { name, exact: true }).first().click()
  const r = await response
  assert.equal(r.status(), 200, action + ' ' + (await r.text()))
  await p.getByText('Saving…', { exact: true }).first().waitFor({ state: 'hidden' })
}
try {
  const host = await f.actor('videohost', 'Demo video host', ['Host'])
  const guest = await f.actor('viewer', 'Demo remote guest', ['Participant'])
  await as(host, 'safety')
  await p.getByText('Host verification').click()
  await field('evidence').fill('Demo association reference for a test review')
  await save('Submit evidence', 'verify')
  await p.goto(f.origin + '/#table')
  await click('Host a gathering')
  await field('title').fill('Demo online dinner')
  const future = new Date(Date.now() + 172800000)
  await field('when').fill(
    new Date(+future - future.getTimezoneOffset() * 60000).toISOString().slice(0, 16),
  )
  await p.getByRole('combobox', { name: 'Venue' }).selectOption('Online')
  await field('meeting').fill('https://example.org/room')
  await field('instructions').fill('Use the name on the invitation')
  await p.locator('[value=Vegetarian]').check()
  await save('Submit for review', 'event')
  const event = (await host.state()).events.find((e) => e.own)
  assert.equal(event.status, 'pending')
  assert(!(await guest.state()).events.find((e) => e.id === event.id))
  await as(f.reviewer, 'safety')
  await p.getByText('Host verification').click()
  const cert = p.locator('section.flow').filter({ hasText: 'Demo video host' }).first()
  await cert.locator('[name=note]').fill('Test approval')
  await save('Record review', 'verifyReview', cert)
  await p.getByText('Controlled invitations').click()
  await p.locator('summary').filter({ hasText: 'Demo online dinner' }).click()
  await save('Confirm & publish', 'eventReview')
  await as(guest, 'table?event=' + event.id)
  await p.getByText('Demo online dinner', { exact: true }).waitFor()
  assert(!(await guest.state()).events.find((e) => e.id === event.id).meeting)
  await click('Request a seat')
  await save('Request a seat', 'request', p.locator('dialog'))
  await as(host, 'safety')
  await p.locator('summary').filter({ hasText: 'Demo online dinner' }).click()
  await save('Approve', 'seat')
  await as(guest, 'safety')
  await p.locator('summary').filter({ hasText: 'Demo online dinner' }).click()
  assert.equal(
    await p.getByText('Join meeting', { exact: false }).getAttribute('href'),
    'https://example.org/room',
  )
  await save('Cancel', 'seat')
  assert(!(await guest.state()).events.find((e) => e.id === event.id).meeting)
  await click('Report')
  await field('reason').fill('Please check host details')
  await save('Submit for review', 'report', p.locator('dialog'))
  await as(f.reviewer, 'safety')
  await p.getByText('Report a concern').click()
  await field('status').selectOption('suspended')
  await field('note').fill('Pending organizer response')
  await save('Record decision', 'moderate')
  assert(!(await f.student.state()).events.some((e) => e.id === event.id))
  await as(guest, 'advent')
  const day = (await guest.state()).calendar.unlocked
  if (day) {
    await click('December ' + day)
    await save('Skip today', 'advent')
    assert.equal((await guest.state()).progress[0].status, 'skipped')
  }
  await p.getByTitle('My account').click()
  await click('Edit profile')
  await field('name').fill('Test guest')
  await save('Save profile', 'profile')
  await save('Sign out', 'logout')
  await p.getByTitle('Sign in').waitFor()
  await p.getByTitle('Sign in').click()
  await field('login').fill(guest.login)
  await field('password').fill(guest.password)
  await save('Sign in', 'login', p.locator('dialog'))
  assert.equal((await guest.state()).me.name, 'Test guest')
  assert.deepEqual(errors, [])
  console.log(
    'Host evidence, moderation, private meeting URL, cancellation, suspension, seasonal skip and account changes passed',
  )
} catch (e) {
  console.log(errors, await p.locator('[role=alert]').allTextContents())
  await p.screenshot({ path: '.test/review-error.jpg' })
  throw e
} finally {
  await f.close()
  await browser.close()
}
