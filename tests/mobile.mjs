import { fixture } from './fixture.mjs'
import { launch } from './look.mjs'
import assert from 'node:assert/strict'
const browser = await launch()
const f = await fixture(browser)
const errors = []
const ctx = await browser.newContext({
  hasTouch: true,
  isMobile: true,
  viewport: { width: 375, height: 820 },
  reducedMotion: 'reduce',
  permissions: [],
})
const p = await ctx.newPage()
p.on('pageerror', (e) => errors.push(e.message))
const click = async (name) => p.getByRole('button', { name, exact: true }).first().tap()
const close = () => click('Close dialog')
async function noOverflow() {
  assert.equal(
    await p.evaluate(() =>
      Array.from(document.querySelectorAll('dialog[open],body')).every(
        (el) => el.scrollWidth <= el.clientWidth + 1,
      ),
    ),
    true,
  )
}
try {
  p.setDefaultTimeout(10000)
  await p.goto(f.origin + '/#arcade')
  await p.getByTitle('Village guide').tap()
  await p.getByText('Use lightweight mode').tap()
  await p.getByTitle('Sign in').tap()
  await click('Create an account')
  await noOverflow()
  await close()
  await click('Play Snowball Challenge')
  await click('Target')
  await noOverflow()
  await p.getByText(/Your score · [1-9]/).waitFor({ timeout: 24000 })
  await close()
  await p.locator('.games button').nth(1).tap()
  await click('Play Gift Match')
  const cards = p.locator('.memory button')
  await noOverflow()
  const known = new Map()
  for (let i = 0; i < 8; i += 2) {
    for (const n of [i, i + 1]) {
      await cards.nth(n).tap()
      const key = await cards.nth(n).getAttribute('aria-label')
      if (!known.has(key)) known.set(key, [])
      known.get(key).push(n)
    }
    await p.waitForTimeout(760)
  }
  for (const pair of known.values()) {
    if (!(await cards.count())) break
    if (await cards.nth(pair[0]).isEnabled()) {
      for (const n of pair) await cards.nth(n).tap()
      await p.waitForTimeout(750)
    }
  }
  await p.getByText(/Your score/).waitFor()
  await close()
  await p.locator('.games button').nth(2).tap()
  await click('Play Christmas Trivia')
  await noOverflow()
  for (let i = 0; i < 12; i++) {
    await p.locator('dialog .primary').first().tap()
    if (await p.getByText('See score').count()) {
      await click('See score')
      break
    }
    await click('Next question')
  }
  await p.getByText(/Your score/).waitFor()
  await close()
  console.log('Mobile signup layout and three complete game rounds passed')
  await p.goto(f.origin + '/#voice')
  await click('Speak')
  await p.locator('.reading [role=status]').waitFor()
  await p.locator('#language').selectOption('1')
  await p.getByLabel('Ask Pip').fill('भूखे जानवर दिखाएं')
  await p.getByLabel('Ask Pip').press('Enter')
  assert.equal(await p.locator('.chat a').first().getAttribute('href'), '#paws?food')
  await p.getByLabel('Ask Pip').fill('???')
  await p.getByLabel('Ask Pip').press('Enter')
  await p.getByText(/खेल के बारे/).waitFor()
  await noOverflow()
  await p.goto(f.origin + '/#table')
  await p.getByText('Demo · Welcome dinner').waitFor()
  await p.getByText(/Filters ·/).tap()
  await p.getByLabel('Search').fill('nonexistent')
  await noOverflow()
  await click('Show results')
  await p.getByText('No listings found').waitFor()
  await click('Browse all')
  await p.getByText('Demo · Welcome dinner').waitFor()
  await click('Request a seat')
  await p.getByText('Create an account').waitFor()
  await noOverflow()
  assert.deepEqual(errors, [])
  console.log('Microphone fallback, Hindi commands, unsupported input, filters and sign-in gate passed')
} catch (e) {
  await p.screenshot({ path: '.test/mobile-error.jpg' })
  throw e
} finally {
  await ctx.close()
  await f.close()
  await browser.close()
}
