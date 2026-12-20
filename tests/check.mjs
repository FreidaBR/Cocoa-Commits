import { launch, open, base, snap } from './look.mjs'
import assert from 'node:assert/strict'
const browser = await launch()
const ids = ['table', 'church', 'paws', 'cafe', 'arcade', 'advent', 'voice', 'safety']
const urls = [
  'Christmas Dining Hall',
  'Village Church',
  'Animal Cottage',
  'Cozy Café',
  'Christmas Toy Shop',
  'Santa’s Workshop',
  'Elf’s Cottage',
  'Town Hall',
]
const errors = []
try {
  await Promise.all(
    [
      [1366, 768],
      [390, 844],
    ].map(async ([w, h]) => {
      const p = await open(browser, w, h)
      p.on('pageerror', (err) => errors.push(err.message))
      p.on('response', (r) => {
        if (r.status() >= 400) console.log(r.status(), r.url())
      })
      p.setDefaultTimeout(30000)
      await p.locator('.land canvas').waitFor()
      await snap(p, w + 'home', 600)
      await p.getByText('Enter the Village').click()
      await p.locator('.sign').first().waitFor()
      await snap(p, w + 'town', 800)
      await p.getByText('Outfit', { exact: true }).click()
      await p.getByTitle('Honey').click()
      await p.getByText('Outfit', { exact: true }).click()
      await p.keyboard.press('a')
      await p.getByTitle('Toggle day and night').click()
      assert.equal(await p.getByTitle('Toggle day and night').getAttribute('aria-pressed'), 'true')
      await p.getByTitle('Toggle day and night').click()
      await p.getByTitle('Zoom in').click()
      await p.getByTitle('Reset camera').click()
      await p.waitForTimeout(600)
      for (const [i, id] of ids.entries()) {
        if (i === 0) await p.getByRole('button', { name: new RegExp(urls[i]) }).click()
        else await p.locator('.routes a[href="#' + id + '"]').click()
        await p.waitForURL('**/#' + id)
        await p.locator('.stage canvas').waitFor()
        await snap(p, w + id, 900)
        assert.equal(
          await p.evaluate(() => document.body.scrollWidth > innerWidth),
          false,
          id + ' too wide',
        )
        if (id === 'table') {
          await p.getByText('Host a gathering').click()
          await p.getByText('Create an account').waitFor()
          await p.getByLabel('Close dialog').click()
        }
        if (id === 'advent') {
          assert.equal(await p.locator('.calendar button').count(), 24)
          await p.getByLabel('December 24', { exact: true }).click()
          await p.getByText('Create an account').waitFor()
          await p.getByLabel('Close dialog').click()
        }
        if (id === 'arcade') await p.locator('.games button').last().click()
        if (id === 'paws') await p.getByText('Volunteer', { exact: true }).click()
        if (id === 'voice') {
          await p.getByLabel('Ask Pip').fill('Find a church')
          await p.getByLabel('Ask Pip').press('Enter')
          await p.locator('.chat a').waitFor()
        }
        await p.getByLabel('Look right').click()
        await p.locator('.back a').click()
        await p.waitForURL('**/#village')
        await p.locator('.land canvas').waitFor()
        await p.getByTitle('Village guide').click()
        if (i === 0) await snap(p, w + 'directory', 500)
      }
      await p.keyboard.press('Escape')
      await p.locator('.brand').click()
      await p.waitForURL('**/#home')
      console.log(w, 'all routes passed')
    }),
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
