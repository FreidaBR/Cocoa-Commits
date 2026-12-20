import {
  Blocks,
  signs,
  pi,
  ice,
  snow,
  red,
  gold,
  lamp,
  oak,
  bark,
  ink,
  pine,
  leaf,
  cream,
  random,
} from './blocks'
import { garland, wreath, star, gift } from './details'
import type { Feature } from '../data/places'

export function windowFrame(
  a: Blocks,
  x: number,
  y: number,
  z: number,
  w = 1.35,
  h = 1.65,
  shutters = true,
  cold = false,
) {
  const b = a.box
  b(x, y, z, w + 0.2, h + 0.22, 0.19, bark)
  b(x, y, z + 0.105, w, h, 0.08, cold ? 0xb5e3f5 : 0xffbc54, 1)
  b(x, y + 0.12, z + 0.15, w * 0.81, h * 0.74, 0.03, cold ? 0xe6fbff : 0xffe597, 1)
  b(x, y, z + 0.175, 0.085, h, 0.1, oak)
  b(x, y + 0.1, z + 0.18, w, 0.09, 0.1, oak)
  b(x, y - h / 2 - 0.12, z + 0.07, w + 0.46, 0.2, 0.46, oak)
  b(x, y - h / 2, z + 0.18, w + 0.42, 0.12, 0.41, snow)
  if (shutters)
    for (const s of signs) {
      b(x + s * (w / 2 + 0.27), y, z, 0.31, h + 0.1, 0.16, pine)
      for (const f of signs)
        b(x + s * (w / 2 + 0.27), y + f * h * 0.3, z + 0.07, 0.35, 0.11, 0.12, leaf)
    }
}
function roof(a: Blocks, w: number, d: number, base: number, rise: number, color: number) {
  const b = a.box,
    n = Math.ceil(w * 1.65)
  for (let j = 0; j < n; j++) {
    const wj = w * (1 - j / n)
    b(0, base + ((j + 0.5) * rise) / n, 0, wj, rise / n + 0.01, d, color)
  }
  const span = w / 2 + 0.64,
    alpha = Math.atan(rise / (w / 2)),
    length = span / Math.cos(alpha)
  for (const s of signs) {
    const y = base + rise - (span * Math.tan(alpha)) / 2
    b((s * span) / 2, y, 0, length + 0.17, 0.4, d + 1.03, bark, 0, -s * alpha)
    b(s * (span / 2 + 0.17), y + 0.22, 0, length + 0.39, 0.49, d + 1.2, snow, 0, -s * alpha)
    b((s * span) / 2, y - 0.04, d / 2 + 0.56, length + 0.2, 0.19, 0.17, oak, 0, -s * alpha)
    for (let j = 0; j <= n; j++) {
      const t = j / n
      b(
        s * (t * span + 0.07),
        base + rise - span * t * Math.tan(alpha) - 0.19,
        d / 2 + 0.62,
        0.13,
        0.16,
        0.14,
        j % 3 === 0 ? red : lamp,
        j % 3 === 0 ? 0 : 2,
      )
      if (j % 3 === 0) b(s * (span + 0.18), base - 0.52, (t - 0.5) * d, 0.2, 0.4 + t * 0.29, 0.19, ice)
    }
  }
  b(0, base + rise + 0.36, 0, 0.58, 0.24, d + 1.25, snow)
}
function turret(a: Blocks, x: number, z: number, y: number, w: number, cap: number, church = false) {
  const b = a.box
  b(x, y / 2, z, w, y, w, cream)
  for (const s of signs) {
    b(x, y - 1, z + (s * w) / 2, w * 0.48, 1.24, 0.12, bark)
    b(x + (s * w) / 2, y - 1, z, 0.12, 1.24, w * 0.5, bark)
    b(x, y - 0.92, z + s * (w / 2 + 0.1), 0.52, 0.69, 0.1, gold)
    b(x + s * (w / 2 + 0.1), y - 0.92, z, 0.1, 0.69, 0.52, gold)
  }
  b(x, y, z, w + 0.4, 0.27, w + 0.4, oak)
  for (let i = 0; i < 10; i++) {
    const size = (w + 0.63) * (1 - i / 10)
    b(x, y + 0.31 + i * 0.35, z, size, 0.41, size, cap)
    if (i % 4 === 0) b(x, y + 0.53 + i * 0.35, z, size + 0.05, 0.13, size + 0.05, snow)
  }
  if (church) {
    b(x, y + 4.25, z, 0.19, 1.65, 0.19, oak)
    b(x, y + 4.43, z, 1.05, 0.19, 0.19, oak)
  } else star(a, x, y + 3.88, z, 0.11)
}

const colors = {
  table: [0xeeb264, 0xb13632],
  church: [0xffedcd, 0x377775],
  paws: [0xe8a056, 0x408070],
  cafe: [0x71aa99, 0x993742],
  arcade: [0x408699, 0xffaf3e],
  advent: [0xc84139, 0x297059],
  voice: [0x76a455, 0xe56738],
  safety: [0xc1604c, 0x456c71],
}
export function house(a: Blocks, type: Feature) {
  const b = a.box,
    [paint, accent] = colors[type],
    high = ['table', 'safety', 'arcade', 'advent'].includes(type)
  const w = type === 'church' ? 5.2 : high ? 7.2 : 6.3,
    h = high ? 5.35 : 3.65,
    d = 5.1,
    z = d / 2
  const rng = random(200)
  b(0, h / 2, 0, w, h, d, paint)
  b(0, 0.27, 0, w + 0.12, 0.55, d + 0.19, 0x8e7869)
  for (let j = 0; j < Math.floor(h / 0.35); j++) {
    b(0, j * 0.35 + 0.48, z + 0.01, w, 0.024, 0.035, j % 2 ? oak : cream)
  }
  for (const s of signs) {
    a.at((s * w) / 2, 0, 0, (s * pi) / 2, () => {
      for (const q of signs) {
        windowFrame(a, q * 1.27, 1.83, 0.05, 1.34, 1.64, false)
        if (high) windowFrame(a, q * 1.27, 4.23, 0.05, 1.32, 1.26, false)
        b(q * z, h / 2, 0.01, 0.23, h, 0.24, bark)
      }
      garland(a, 0, 3.26, 0.12, d)
    })
    b(0, h - 0.11, s * z, w, 0.28, 0.26, bark)
    if (high) b(0, 3.23, s * z, w + 0.11, 0.21, 0.3, bark)
    for (const q of signs) {
      windowFrame(a, q * w * 0.308, 1.84, s * z + 0.05, w * 0.205, 1.55, type !== 'church')
      if (high) windowFrame(a, q * w * 0.31, 4.28, s * z + 0.03, 1.16, 1.22)
      b(q * w * 0.19, h / 2, s * z + 0.04, 0.16, h, 0.14, oak)
    }
  }
  b(0, 1.42, z + 0.1, 1.8, 2.85, 0.31, bark)
  b(0, 1.36, z + 0.26, 1.48, 2.67, 0.1, type === 'cafe' ? red : pine)
  for (let j = -2; j <= 2; j++) b(j * 0.25, 0.78, z + 0.315, 0.029, 1.12, 0.024, ink)
  b(0, 1.94, z + 0.34, 0.93, 0.87, 0.08, lamp, 1)
  b(0, 1.94, z + 0.4, 0.093, 0.88, 0.12, bark)
  b(0, 1.94, z + 0.4, 0.93, 0.09, 0.12, bark)
  b(0.5, 1.12, z + 0.38, 0.15, 0.15, 0.14, gold)
  b(0, 0.12, z + 0.54, 2.37, 0.26, 1.05, oak)
  b(0, 0.26, z + 0.7, 1.32, 0.04, 0.57, red)
  for (const s of signs) {
    b(s * 1.09, 1.66, z + 0.22, 0.19, 3.32, 0.19, pine)
    for (let i = 0; i < 9; i++)
      b(s * 1.09, 0.43 + 0.31 * i, z + 0.34, 0.14, 0.14, 0.14, i % 2 ? gold : red, i % 2 ? 2 : 0)
  }
  if (type === 'safety') {
    for (let i = 0; i < 8; i++) {
      const size = 1 - i * 0.106
      b(0, h + i * 0.27, 0, (w + 1) * size, 0.3, (d + 1) * size, accent)
      b(0, h + i * 0.27 + 0.15, 0, (w + 1) * size, 0.13, (d + 1) * size, snow)
    }
    for (const s of [-3, -1.32, 1.32, 3]) {
      b(s, 1.8, z + 0.88, 0.43, 3.6, 0.43, snow)
      for (const y of [0.3, 3.43]) b(s, y, z + 0.88, 0.62, 0.33, 0.62, cream)
    }
    b(0, 3.72, z + 0.76, w, 0.36, 1.48, snow)
    turret(a, 0, 0, 8.2, 2.36, accent)
    b(0, 6.92, 1.3, 1.52, 1.52, 0.18, oak)
    b(0, 6.92, 1.43, 1.28, 1.28, 0.11, snow)
    b(0, 7.15, 1.51, 0.1, 0.52, 0.08, bark)
    b(0.21, 6.93, 1.51, 0.49, 0.1, 0.09, bark)
  } else {
    const rise = type === 'church' ? 4.3 : type === 'voice' ? 4 : high ? 2.92 : 2.54
    roof(a, w, d, h, rise, accent)
    for (const s of signs) b(s * 0.96, h + 0.58, z + 0.1, 0.16, 1.22, 0.21, bark)
    if (type === 'church') {
      turret(a, 0, -1.17, 8.77, 2.35, pine, true)
      windowFrame(a, 0, 4.9, z + 0.17, 1.35, 2, false)
      for (const s of signs) b(0.44 * s, 5, z + 0.37, 0.28, 1.8, 0.052, 0xe97d48)
      for (const s of signs) b(2.56 * s, 2.66, 0, 0.5, 5.35, 1.26, cream)
    } else {
      b(-w * 0.31, h + rise * 0.53, -0.84, 0.88, 3.55, 0.89, 0x9f5243)
      b(-w * 0.31, h + rise * 0.53 + 1.77, -0.84, 1.12, 0.24, 1.06, cream)
      b(-w * 0.31, h + rise * 0.53 + 1.94, -0.84, 1.19, 0.17, 1.12, snow)
      if (type === 'paws') {
        b(0, h + 0.81, z + 0.11, 0.79, 0.48, 0.22, cream)
        for (let i = 0; i < 4; i++)
          b(
            -0.53 + i * 0.35,
            h + 1.14 + Math.sin((i * pi) / 3) * 0.21,
            z + 0.1,
            0.24,
            0.28,
            0.24,
            cream,
          )
      } else wreath(a, 0, h + 0.89, z + 0.17, 0.58)
    }
  }
  if (high) windowFrame(a, 0, 4.29, z + 0.06, 1.4, 1.3, false)
  if (type === 'table' || type === 'cafe') {
    for (let j = -7; j <= 7; j++) {
      const color = j % 2 === 0 ? snow : type === 'table' ? red : pine
      b(j * 0.46, 3.12, z + 0.74, 0.46, 0.19, 1.52, color, 0, 0, 0.31)
      b(j * 0.46, 2.8, z + 1.46, 0.46, 0.32, 0.14, color)
    }
    garland(a, 0, high ? 5.46 : 3.74, z + 0.37, w - 0.36)
    if (type === 'cafe') {
      b(0, 4.55, z + 0.57, 0.93, 0.56, 0.52, cream)
      b(0.55, 4.55, z + 0.57, 0.32, 0.32, 0.27, gold)
      b(0, 4.86, z + 0.57, 0.78, 0.08, 0.38, bark)
    }
  } else garland(a, 0, 3.4, z + 0.44, w - 0.4)
  if (type === 'advent' || type === 'arcade') {
    for (const s of signs) {
      for (let j = 0; j < 13; j++)
        b(s * 3.7, 0.25 + j * 0.39, z + 0.26, 0.44, 0.41, 0.44, j % 2 ? red : snow)
      gift(a, 2.6 * s, 0, z + 0.87, 0.94, accent)
    }
    if (type === 'advent') turret(a, 2.95, -0.31, 6.94, 1.62, pine)
    else for (let j = -2; j <= 2; j++) gift(a, j * 1.28, 5.19, z + 0.58, 0.68, j % 2 ? red : leaf)
  }
  if (type === 'voice') for (const s of signs) turret(a, 2.7 * s, 0.88, 3.81, 1.21, leaf)
  for (let j = 0; j < 10; j++) {
    const x = (j % 2 ? 1 : -1) * (1.72 + rng() * 1.82)
    b(x, 0.16, z + 0.47 + rng() * 0.45, 0.38 + rng() * 0.6, 0.23 + rng() * 0.29, 0.43, snow)
  }
}
