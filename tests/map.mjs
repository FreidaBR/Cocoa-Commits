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
      let tiles = 0
      p.on('response', (r) => {
        if (r.url().includes('.pbf') && r.ok() && r.url().includes('/planet/')) tiles++
        if (r.status() >= 400) console.log(r.status(), r.url())
      })
      await p.goto(base + '#map')
      await p.waitForSelector('.maplibregl-canvas')
      await p.getByText('Locality pins are approximate', { exact: false }).waitFor({ timeout: 45000 })
      await snap(p, w + 'map', 2000)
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
    }),
  )
} finally {
  await browser.close()
}
