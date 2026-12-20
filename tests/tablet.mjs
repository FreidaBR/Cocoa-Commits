import { launch, open, snap, base } from './look.mjs'
const browser = await launch()
try {
  const p = await open(browser, 820, 1180)
  await p.waitForSelector('canvas')
  await snap(p, 'tablet')
  await p.goto(base + '#village')
  await snap(p, 'tabletVillage', 4700)
  await p.goto(base + '#advent')
  await snap(p, 'tabletAdvent')
  await p.setViewportSize({ width: 844, height: 390 })
  await p.goto(base + '#home')
  await snap(p, 'widehome', 1600)
  await p.goto(base + '#village')
  await snap(p, 'widetown', 4300)
  await p.goto(base + '#arcade')
  await snap(p, 'wideArcade')
  await p.goto(base + '#map')
  await snap(p, 'wideMap', 5400)
} finally {
  await browser.close()
}
