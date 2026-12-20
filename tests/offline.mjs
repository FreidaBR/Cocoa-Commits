import { launch, base, snap } from './look.mjs'
import assert from 'node:assert/strict'
const browser = await launch()
try {
  const p = await browser.newPage({viewport:{width:390,height:844},isMobile:true,hasTouch:true})
  await p.route('https://tiles.openfreemap.org/**',route=>route.abort())
  await p.goto(base+'#map')
  await p.getByText('Locality index · Offline').waitFor()
  await p.getByPlaceholder('Find a locality').fill('Kengeri')
  await p.getByPlaceholder('Find a locality').press('Enter')
  assert.ok(await p.locator('.localities svg circle').count() >= 374)
  await snap(p,'offline')
  console.log('Offline plot and locality selection passed')
} finally {await browser.close()}