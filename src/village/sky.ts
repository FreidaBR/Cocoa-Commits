import * as T from 'three'
import { random } from './blocks'
// A pixel grid horizon generated from layered ridgelines, cloud tufts and pines.
export function horizon(night = false) {
  const c = document.createElement('canvas'),
    w = (c.width = 680),
    h = (c.height = 380)
  const ctx = c.getContext('2d')!,
    rng = random(69)
  const sky = ctx.createLinearGradient(0, 0, 0, 275)
  sky.addColorStop(0, '#b5e3f6')
  sky.addColorStop(0.42, '#e3f2ee')
  sky.addColorStop(0.84, '#fff5d9')
  sky.addColorStop(1, '#ffdbac')
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  for (let i = 0; i < 38; i++) {
    const x = rng() * w,
      y = 10 + rng() * 165
    const k = Math.abs(x - 340) > 200 ? 1 : 0.4
    ctx.fillStyle = 'rgba(255,255,248,' + k * 0.68 + ')'
    for (let j = -5; j <= 5; j++) {
      const height = Math.round(k * (1 + rng() * 5 + (6 - Math.abs(j)) * 2))
      ctx.fillRect(Math.floor(x + j * 7), Math.floor(y) - height, 7, height)
    }
  }
  for (let j = 0; j < 3; j++)
    for (let i = 0; i < w; i++) {
      const amplitude = 12 + j * 5
      const y = Math.floor(
        217 +
          j * 18 +
          14 * Math.cos(i * 0.014 + 1.78) +
          Math.sin(i * 0.033 + j) * amplitude +
          Math.sin(i * 0.07) * 6 +
          Math.cos(i * 0.19) * 2 +
          rng() * 3,
      )
      ctx.fillStyle = ['#d0dfdf', '#a8ccd3', '#89b4bd'][j]
      ctx.fillRect(i, y, 1, h - y)
      if (j === 0) {
        ctx.fillStyle = '#fffbee'
        ctx.fillRect(i, y, 1, Math.floor(6 + rng() * 7))
      }
      if (j > 0 && i % 4 === 0) {
        const k = Math.floor(rng() * 14)
        for (let r = 0; r < 4; r++) ctx.fillRect(i - r, y - k + 3 * r, 2 * r + 1, k + 6)
      }
    }
  if (night) {
    ctx.fillStyle = '#14284cde'
    ctx.fillRect(0, 0, w, h)
    ctx.fillStyle = '#fff1c5'
    for (let i = 0; i < 90; i++) ctx.fillRect(Math.floor(rng() * w), Math.floor(rng() * 187), 2, 2)
  }
  const texture = new T.CanvasTexture(c)
  texture.colorSpace = T.SRGBColorSpace
  texture.magFilter = T.NearestFilter
  return texture
}
