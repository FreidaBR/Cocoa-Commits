import { launch, open, base, snap } from './look.mjs'
import assert from 'node:assert/strict'
const browser = await launch()
try {
  await Promise.all(
    [
      [1366, 768],
      [390, 844],
    ].map(async ([w, h]) => {
      const p = await open(browser, w, h)
      const errors = []
      p.on('pageerror', (err) => errors.push(err.message))
      let tiles = 0
      p.on('response', (r) => {
        if (r.url().includes('.pbf') && r.ok() && r.url().includes('/planet/')) tiles++
        if (r.status() >= 400) console.log(r.status(), r.url())
      })
      await p.goto(base + '#map')
      await p.waitForSelector('.maplibregl-canvas')
      await p
        .getByText('Locality pins are approximate', { exact: false })
        .waitFor({ timeout: 45000 })
      await p.locator('.city[aria-busy=false]').waitFor({ timeout: 45000 })
      await snap(p, w + 'map', 3000)
      await p.getByText('Layers', { exact: true }).click()
      const places = p.locator('.legend .placeList button')
      await snap(p, w + 'locations', 400)
      const count = await places.count()
      assert.ok(count >= 32)
      const counts = (await p.locator('.layerCount').allTextContents()).map(Number)
      assert.equal(counts.length, 5)
      assert.ok(counts.every((n) => n > 0))
      assert.equal(
        counts.reduce((a, b) => a + b, 0),
        count,
      )
      await p.getByLabel('Churches').uncheck()
      assert.equal(await places.count(), count - counts[2])
      assert.equal(await places.filter({ hasText: 'St. Mark' }).count(), 0)
      await p.getByLabel('Churches').check()
      await places.filter({ hasText: 'Water for Voiceless' }).click()
      await p.locator('.mapExample strong').filter({ hasText: 'Water for Voiceless' }).waitFor()
      assert.equal(
        await p.getByText(/View source/).getAttribute('href'),
        'https://waterforvoiceless.org/contact-us/',
      )
      await snap(p, w + 'place', 1250)
      await p.getByLabel('Close details').click()
      const search = p.getByRole('search').getByRole('textbox')
      await search.fill('lourdes')
      assert.equal(await p.locator('.results .placeList button').count(), 2)
      await p.locator('.results .placeList button').filter({ hasText: 'Whitefield' }).click()
      await p.locator('.mapExample').filter({ hasText: 'Whitefield' }).waitFor()
      await search.fill('CUPA geriatric')
      await search.press('Enter')
      await p.locator('.mapExample strong').filter({ hasText: 'CUPA Geriatric Centre' }).waitFor()
      assert.equal(await p.evaluate(() => document.body.scrollWidth > innerWidth), false)
      await p.getByTitle('Reset map').click()
      await p.waitForTimeout(900)
      console.log(w, count, 'places across layers', counts)
      await p.getByPlaceholder('Find a locality').fill('MG Road')
      await p.getByPlaceholder('Find a locality').press('Enter')
      await p.waitForTimeout(2000)
      await p.getByText('3D', { exact: true }).click()
      await snap(p, w + 'buildings', 7500)
      assert.ok(tiles > 0, 'No live Bengaluru vector tiles loaded')
      console.log(w, tiles, 'successful vector tile requests')
      await p.getByText('2D', { exact: true }).click()
      await p.getByText('Layers', { exact: true }).click()
      await p.getByLabel('Churches').uncheck()
      await p.getByTitle('Reset map').click()
      assert.deepEqual(errors, [])
    }),
  )
} finally {
  await browser.close()
}
