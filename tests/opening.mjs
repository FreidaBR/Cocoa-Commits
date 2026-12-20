import { launch, open, snap } from './look.mjs'
const browser = await launch()
try {
  await Promise.all(
    [
      [1366, 768],
      [390, 844],
    ].map(async ([w, h]) => {
      const p = await open(browser, w, h)
      await p.waitForSelector('canvas')
      await snap(p, w + 'home', 1600)
      await p.getByText('Enter the Village').click()
      await p.waitForSelector('.sign:visible', { timeout: 30000 })
      await snap(p, w + 'town', 500)
    }),
  )
} finally {
  await browser.close()
}
