import { launch, open, snap } from './look.mjs'
const browser = await launch()
try {
  const p = await open(browser, 1440, 900)
  await p.waitForSelector('canvas')
  for (const [width, height] of [
    [1440, 900],
    [1024, 768],
    [900, 780],
    [360, 640],
    [320, 560],
    [430, 932],
  ]) {
    await p.setViewportSize({ width, height })
    await snap(p, width + 'hero', 660)
  }
} finally {
  await browser.close()
}
