import { chromium } from 'playwright'
import fs from 'node:fs'
fs.mkdirSync('.test', { recursive: true })
export const base = process.env.BASE_URL || 'http://127.0.0.1:5192/'
export const launch = () =>
  chromium.launch({ channel: 'chrome', args: ['--enable-unsafe-swiftshader'] })
export async function open(browser, width, height) {
  const p = await browser.newPage({
    viewport: { width, height },
    isMobile: width < 800,
    hasTouch: width < 800,
  })
  p.on('pageerror', (e) => console.error('Error', e.message))
  p.on('console', (e) => {
    if (e.type() === 'error') console.error(e.text().slice(0, 140))
  })
  await p.goto(base)
  return p
}
export async function snap(p, id, delay = 1000) {
  await p.waitForTimeout(delay)
  await p.screenshot({ path: '.test/' + id + '.jpg', quality: 86, timeout: 30000 })
}
