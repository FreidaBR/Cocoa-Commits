import assert from 'node:assert/strict'
import { randomUUID } from 'node:crypto'
import { mkdirSync } from 'node:fs'
import { spawnSync } from 'node:child_process'
import { launch } from './look.mjs'
import { fixture } from './fixture.mjs'
const browser = await launch()
const f = await fixture(browser)
const { origin, student, host, reviewer, buddy, carer } = f
const video = process.argv.includes('--video')
const errors = []
let index = 0
const dir = '.test/walk-' + Date.now()
if (video) mkdirSync(dir)
let p
const byName = (n) => p.locator('body [name="' + n + '"]').first()
const button = (name) => p.getByRole('button', { name, exact: true })
const click = async (name) => button(name).first().click()
const go = async (route) => {
  await p.goto(origin + '/#' + route)
  await p.locator('.room.' + route + ' h1').waitFor()
  await p.getByTitle('My account').waitFor()
}
async function as(user, route) {
  if (p) await p.close()
  p = await user.ctx.newPage()
  p.setDefaultTimeout(12000)
  p.on('pageerror', (err) => errors.push(err.message))
  if (route) await go(route)
  else await p.goto(origin)
}
async function shot(caption) {
  console.log(caption)
  if (!video) return
  await p.waitForTimeout(900)
  await p.evaluate(() => {
    if (
      !document.querySelector('dialog[open]') &&
      document.body.scrollHeight > window.innerHeight + 10
    ) {
      document.body.style.paddingBottom = '70px'
      window.scrollBy(0, 65)
    }
  })
  await p.evaluate((caption) => {
    const card = document.createElement('div')
    card.setAttribute('popover', 'manual')
    card.id = 'subtitle'
    card.style.cssText =
      'position:fixed;inset:auto 0 0;margin:0;width:100%;color:#fdf5df;background:#163b30;padding:15px 20px;border:none;text-align:center;font:700 19px Nunito'
    card.textContent = 'DEMO    ·    ' + caption
    document.body.appendChild(card)
    card.showPopover()
  }, caption)
  await p.screenshot({ path: dir + '/' + String(index++).padStart(3, '0') + '.jpg', quality: 94 })
  await p.evaluate(() => {
    document.getElementById('subtitle').remove()
    document.body.style.paddingBottom = ''
  })
}
async function submit(label, action) {
  const response = p.waitForResponse((r) => r.url() === origin + '/api/' + action, { timeout: 15000 })
  await click(label)
  const r = await response
  assert.equal(r.status(), 200, label + ' ' + (await r.text()))
  await p.getByText('Saving…', { exact: true }).first().waitFor({ state: 'hidden' })
}
async function run() {
  await as(student)
  await p.locator('.land canvas').waitFor()
  await shot(
    'Asha is spending Christmas away from home in Bengaluru. She wants to find a place at a table.',
  )
  await p.getByTitle('Sign in').click()
  await click('Create an account')
  await byName('name').fill('Asha')
  await byName('login').fill('student')
  await byName('password').fill(randomUUID())
  for (const k of ['adult', 'student', 'buddy', 'adapt']) await byName(k).check()
  await byName('area').selectOption('Jayanagar')
  await byName('budget').fill('100')
  await byName('diet').selectOption('Vegetarian')
  await byName('time').selectOption('Evening')
  await p.locator('[value=Cooking]').check()
  await byName('time').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot(
    'She chooses vegetarian meals, evenings and a budget of ₹100. Sharing a locality is optional.',
  )
  await submit('Create account', 'register')
  await p.getByTitle('My account').waitFor()
  await p.getByText('Enter the Village').click()
  await p.locator('.sign').first().waitFor()
  await p.waitForTimeout(1500)
  await shot('Every building opens a different activity. The village guide also works without 3D.')
  await p.getByRole('button', { name: /Christmas Dining Hall/ }).click()
  await p.getByText(/% fit/).waitFor()
  assert(!(await p.getByText(/Demo hall/).count()))
  await shot(
    'A free dinner matches her language, schedule and interests. Its private address is hidden.',
  )
  await click('Request a seat')
  await p.getByText('Confirm your request').waitFor()
  const reply = p.waitForResponse((r) => r.url().endsWith('/api/request'))
  await p.locator('dialog').getByText('Request a seat').click()
  assert((await reply).ok())
  await p.getByText('requested', { exact: true }).waitFor()
  await as(host, 'safety')
  await p.locator('summary').filter({ hasText: 'Welcome dinner' }).click()
  await button('Approve').scrollIntoViewIfNeeded()
  await shot(
    'The organizer can review Asha’s request without seeing her private profile or contact details.',
  )
  await submit('Approve', 'seat')
  await p.getByText(/4 of 6 seats/).waitFor()
  await shot('The host approves the request. Two guests now have seats, with four still available.')
  await as(student, 'cafe')
  await click('I’d like company')
  await submit('Join group', 'seat')
  await p.getByText('Mira', { exact: false }).first().waitFor()
  await shot('Asha opts in. Mira has also agreed to meet a buddy with shared interests at the dinner.')
  await go('arcade')
  await p.getByText('Icebreaker room').click()
  await click('Skip')
  await shot('The two guests can try a conversation starter, skip a prompt or mute the activity.')
  await go('voice')
  await p.locator('#language').selectOption('2')
  await p.getByLabel('Ask Pip').fill('ಚರ್ಚ್ ಸೇವೆಗಳನ್ನು ತೋರಿಸಿ')
  await p.getByLabel('Ask Pip').press('Enter')
  await p.locator('.chat a').waitFor()
  await shot(
    'A Kannada question brings up a reviewed carol service. This listing is simulated for the demo.',
  )
  await p.locator('.chat a').click()
  await p.getByText(/Simulated listing/).waitFor()
  assert.match(
    await p.locator('details[open] a').filter({ hasText: 'Directions' }).last().getAttribute('href'),
    /maps\/dir/,
  )
  await submit('Save', 'save')
  await shot(
    'Church Finder shows the organizer source, date of confirmation, directions and saved status.',
  )
  const day = (await student.state()).calendar.unlocked
  if (day) {
    await go('advent')
    await click('December ' + day)
    await click('Replace challenge')
    await byName('reflection').fill('I shared a recipe with a new friend.')
    await shot(
      'Today’s challenge can be replaced. Asha keeps a private reflection without uploading a photo.',
    )
    await submit('Save entry', 'advent')
    await p.locator('.treeLabel').click()
    await p.getByText('1 of 24 completed').waitFor()
    await shot('Her first ornament appears on her own tree. There is no public ranking.')
    await click('Close dialog')
  }
  await go('paws')
  await byName('description').fill('Tan dog by the park, looking for food.')
  await byName('amount').fill('2')
  await byName('description').evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot(
    'On her walk, Asha notices a hungry dog. She shares only a general locality with the public.',
  )
  await submit('Submit report', 'animal')
  await p.locator('summary').filter({ hasText: 'Dog' }).first().waitFor()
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
  await as(reviewer, 'paws')
  await click('Volunteer')
  await p.locator('summary').filter({ hasText: 'Dog' }).first().click()
  await p
    .getByText(/Possible duplicate/)
    .first()
    .evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot('A reviewer compares similar reports before merging them. Both histories stay available.')
  const other = (await reviewer.state()).cases.find((c) => c.id !== id)
  assert.equal(other.duplicates[0].id, id)
  await reviewer.post('merge', { target: other.id, into: id })
  await reviewer.post('triage', {
    target: id,
    manual: null,
    reason: 'Confirmed need for two food portions',
  })
  await as(carer, 'paws')
  await click('Feeding stations')
  await p.getByText(/Demo · Community pantry/).waitFor()
  await shot('A local feeding station has one unit available. The resource and stock are simulated.')
  await click('Volunteer')
  await p.locator('summary').filter({ hasText: 'Dog' }).first().click()
  await submit('Claim task', 'claim')
  await p.getByText(/Primary · Jo/).waitFor()
  await shot(
    'Jo claims the task. Priority reflects urgency, available weather, waiting time and nearby stock.',
  )
  await buddy.post('pledge', { target: id, amount: 1 })
  await p.evaluate(() => window.dispatchEvent(new Event('focus')))
  await submit('Confirm delivery · Mira × 1', 'fulfill')
  for (const status of ['IN PROGRESS', 'RESOLVED']) {
    await byName('status').selectOption(status)
    await byName('reason').fill(
      status === 'RESOLVED' ? 'Two portions delivered by the partner.' : 'Collecting supplies',
    )
    await submit('Update case', 'case')
  }
  await p.getByText(/RESOLVED · Two portions/).evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot(
    'The volunteer confirms delivery of the pledge and records the outcome in the case history.',
  )
  await as(student, 'safety')
  await p.locator('summary').filter({ hasText: 'Welcome dinner' }).click()
  await p.getByText(/Demo hall/).waitFor()
  await shot('Asha can now see her approved invitation and the private arrival instructions.')
  await p.getByText('Safety check-ins').click()
  await submit('Confirm update', 'checkin')
  await p.getByText(/Welcome dinner · Arrived/).waitFor()
  await shot('She checks in privately. Sharing with an accepted trusted contact is optional.')
  await p.getByTitle('My account').click()
  await p.getByText(/Animal reports and tasks · 1/).waitFor()
  await shot('Asha finds her invitation, the resolved animal report and her Advent progress together.')
  await click('Close dialog')
  await p.goto(origin + '/#home')
  await p.locator('.land canvas').waitFor()
  await shot(
    'Because the best Christmas gift isn’t something under the tree. It’s knowing that nobody has been forgotten.',
  )
  assert.deepEqual(errors, [])
}
try {
  // Accept only the confirmation reached by this scripted pledge workflow.
  const ctx = carer.ctx
  ctx.on('dialog', (d) => (d.message().startsWith('Confirm you received') ? d.accept() : d.dismiss()))
  await run()
  if (video) {
    const result = spawnSync(
      'ffmpeg',
      [
        '-y',
        '-loglevel',
        'error',
        '-framerate',
        '1/4',
        '-i',
        dir + '/%03d.jpg',
        '-vf',
        'fps=24,format=yuv420p',
        '-c:v',
        'libx264',
        '-threads',
        '3',
        '-preset',
        'veryfast',
        '-movflags',
        '+faststart',
        'Christmas-Commons-demo.mp4',
      ],
      { stdio: 'inherit' },
    )
    assert.equal(result.status, 0, 'Install ffmpeg on PATH to create the video')
  }
  console.log('Connected browser scenario passed')
} catch (e) {
  console.error('Unexpected errors', errors, await p?.locator('[role=alert]').allTextContents())
  await p?.screenshot({ path: '.test/journey-error.jpg' })
  throw e
} finally {
  await f.close()
  await browser.close()
}
