import * as T from 'three'
import type { Feature } from '../data/places'
import {
  Blocks,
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
  berry,
  cream,
  signs,
  model,
} from './blocks'
import { windowFrame } from './buildings'
import { person, dog } from './actors'
import { gift, garland, ribbon, wreath, star, fir, bench, floorboards } from './details'

function hearth(a: Blocks, x: number) {
  a.at(x, 0, -3.52, 0, () => {
    const b = a.box
    b(0, 2.9, 0, 2.61, 5.8, 0.8, 0xb55336)
    for (let j = 0; j < 17; j++)
      for (let k = -1; k <= 1; k++)
        b(
          k * 0.74 + (j % 2) * 0.21,
          j * 0.34 + 0.2,
          0.43,
          0.71,
          0.3,
          0.1,
          (j + k) % 2 ? 0xcd6846 : 0x9c463a,
        )
    b(0, 1.21, 0.55, 2.88, 2.42, 0.67, 0x8d4940)
    b(0, 1.08, 0.93, 2.06, 1.98, 0.18, ink)
    b(0, 0.19, 1.07, 3.16, 0.37, 0.94, 0x795650)
    for (let i = -3; i <= 3; i++) {
      const y = 1.26 - Math.abs(i) * 0.185
      b(i * 0.24, 0.48 + y * 0.38, 1.1, 0.25, y, 0.16, i % 2 ? 0xff9025 : 0xff5620, 2)
      b(i * 0.22, 0.62, 1.24, 0.22, y * 0.52, 0.2, gold, 1)
    }
    for (const s of signs) b(0.32 * s, 0.47, 1.39, 1.17, 0.25, 0.24, bark, 0, s * 0.27)
    b(0, 2.54, 0.51, 3.74, 0.26, 1.63, oak)
    garland(a, 0, 2.92, 1.32, 3.36)
    wreath(a, 0, 4.14, 0.54, 0.78)
    for (const s of signs) {
      b(s * 1.09, 2.28, 1.37, 0.43, 0.74, 0.19, red)
      b(s * 1.19, 1.97, 1.38, 0.63, 0.35, 0.19, red)
      b(s * 1.09, 2.59, 1.4, 0.46, 0.21, 0.21, snow)
    }
  })
}
function candle(a: Blocks, x: number, y: number, z: number) {
  a.box(x, y + 0.24, z, 0.16, 0.48, 0.16, cream)
  a.box(x, y + 0.59, z, 0.105, 0.22, 0.11, gold, 2)
  a.box(x, y + 0.02, z, 0.35, 0.06, 0.35, gold)
}
function chair(a: Blocks, x: number, z: number, shade: number, angle: number) {
  a.at(x, 0, z, angle, () => {
    a.box(0, 0.52, 0, 2.34, 0.7, 2.06, shade)
    a.box(0, 1, -0.79, 2.51, 1.94, 0.55, shade)
    a.box(0, 1.23, -0.66, 2.32, 1.77, 0.46, shade)
    a.box(0, 0.88, 0.29, 2, 0.26, 1.43, cream)
    for (const s of signs) {
      a.box(s * 1.05, 1, 0, 0.49, 0.75, 2.02, shade)
      a.box(s * 1.05, 1.38, 0, 0.45, 0.08, 2.05, 0xe3a873)
    }
    a.box(-0.37, 1.4, -0.33, 0.86, 0.74, 0.31, 0xfcba65, 0, 0.19)
    a.box(0.4, 1.44, -0.38, 0.77, 0.79, 0.27, red, 0, -0.13)
  })
}
function desk(a: Blocks, x: number, z: number, w: number, h: number, d: number) {
  const b = a.box
  b(x, h - 0.12, z, w, 0.24, d, oak)
  b(x, h - 0.28, z, w - 0.2, 0.12, d - 0.12, bark)
  for (const s of signs)
    for (const q of signs) b(x + (w / 2 - 0.27) * s, h / 2, z + (d / 2 - 0.26) * q, 0.31, h, 0.31, bark)
}
function mug(a: Blocks, x: number, y: number, z: number, col = red) {
  a.box(x, y + 0.21, z, 0.48, 0.45, 0.48, col)
  a.box(x, y + 0.44, z, 0.4, 0.03, 0.4, bark)
  a.box(x + 0.32, y + 0.24, z, 0.23, 0.2, 0.14, col)
  a.box(x, y + 0.22, z + 0.245, 0.15, 0.12, 0.04, cream)
}
function cabinet(a: Blocks, shade: number, game: number) {
  const b = a.box
  b(0, 1.14, 0, 2.18, 2.28, 1.96, shade)
  b(0, 2.49, -0.24, 2.1, 3.43, 1.48, bark)
  b(0, 3, 0.55, 1.88, 1.74, 0.2, ink)
  b(0, 3, 0.66, 1.71, 1.48, 0.07, 0x134854, 1)
  for (const s of signs) {
    b(1.074 * s, 3, -0.25, 0.16, 1.96, 1.6, shade)
    b(1.074 * s, 3, 0.57, 0.07, 1.94, 0.08, lamp, 2)
  }
  b(0, 4.21, 0.03, 2.46, 0.73, 1.92, shade)
  b(0, 4.18, 1, 2.08, 0.45, 0.12, gold, 1)
  for (let i = -2; i <= 2; i++) b(i * 0.36, 4.18, 1.09, 0.19, 0.19, 0.13, shade, 0, pi / 4)
  b(0, 2, 0.86, 2.28, 0.19, 1, ink)
  b(-0.57, 2.23, 1.09, 0.1, 0.38, 0.1, cream)
  b(-0.57, 2.44, 1.09, 0.23, 0.21, 0.22, red)
  for (let i = 0; i < 3; i++) b(i * 0.3, 2.14, 1.03, 0.21, 0.09, 0.21, [gold, red, leaf][i])
  b(0, 1, 1, 0.81, 0.69, 0.08, bark)
  b(0, 1.11, 1.07, 0.39, 0.07, 0.1, gold)
  const patterns = [
    ['...r...', '..rrr..', '.wwwww.', '..wkw..', '.wwwww.', 'wwrwrww', '.wwwww.'],
    ['.g...g.', '..g.g..', 'rrrrrrr', 'rrrgrrr', '.rrgrr.', '.rrgrr.', '.rrgrr.'],
    ['..ggg..', '.g...g.', '....g..', '...g...', '...g...', '.......', '...w...'],
  ]
  patterns[game].forEach((row, y) =>
    Array.from(row).forEach((c, x) => {
      if (c !== '.')
        b(
          (x - 3) * 0.175,
          3 + (3 - y) * 0.175,
          0.72,
          0.175,
          0.175,
          0.06,
          c === 'g' ? gold : c === 'k' ? ink : c === 'w' ? snow : red,
          1,
        )
    }),
  )
}

const paints: Record<Feature, number> = {
  table: 0xffd295,
  church: 0xffe8bb,
  paws: 0xb8dabe,
  cafe: 0x93b8a7,
  arcade: 0x81c3bb,
  advent: 0xe99961,
  voice: 0xf2c586,
  safety: 0xf3ddbc,
}
export function interior(id: Feature) {
  const group = new T.Group()
  const bkg = model((a) => {
    const b = a.box
    floorboards(a)
    const shade = paints[id]
    b(0, 3.78, -4.67, 14.4, 7.62, 0.4, shade)
    for (const s of signs) {
      b(7 * s, 3.7, 0.14, 0.31, 7.46, 9.51, shade)
      b(6.77 * s, 0.75, 0.14, 0.25, 1.49, 9.51, oak)
      for (const z of [-4, -1.2, 2, 4.5]) b(6.76 * s, 3.6, z, 0.31, 7.52, 0.31, bark)
      a.at(6.71 * s, 0, -0.5, (-s * pi) / 2, () => windowFrame(a, 0, 3.36, 0, 2.36, 3.27, false, true))
    }
    for (let i = -16; i <= 16; i++) b(i * 0.41, 0.67, -4.36, 0.394, 1.34, 0.23, i % 3 ? oak : 0xa76439)
    for (const y of [1.37, 0.14, 6.15]) b(0, y, -4.22, 13.82, 0.22, 0.22, bark)
    for (let i = -2; i <= 2; i++) b(i * 3.12, 3.38, -4.31, 0.18, 6.85, 0.28, oak)
    for (const x of id === 'church' ? [0, -3, 3] : [-3.3, 3.3]) {
      const h = id === 'church' ? 4 : 2.67
      windowFrame(a, x, 3.32, -4.1, 2.32, h, false, true)
      if (id === 'church') {
        for (const s of signs)
          for (let j = 0; j < 3; j++)
            b(x + s * 0.57, 2 + j * 1.37, -3.92, 0.85, 1.12, 0.15, [gold, 0x75b7cb, 0xf37553][j], 1)
        b(x, 5.38, -4, 1.79, 0.64, 0.19, 0xffc85a, 1)
        b(x, 5.91, -4, 1.08, 0.6, 0.24, ice, 1)
      } else
        for (const s of signs) {
          b(x + 1.21 * s, 3.41, -3.86, 0.52, 3.64, 0.27, id === 'table' ? pine : red)
          b(x + 1.21 * s, 2.83, -3.8, 0.57, 0.18, 0.39, gold)
        }
    }
    for (let i = -1; i <= 1; i++) garland(a, i * 4.58, 5.87, -3.73, 4.52)
    // Woven runner with a double border and repeated gold diamonds.
    const wide = id === 'church' ? 2.8 : 7.4
    b(0, 0.035, 0.54, wide, 0.049, 6.1, id === 'paws' ? pine : berry)
    for (const s of signs) {
      b(0, 0.065, 0.54 + 2.89 * s, wide, 0.012, 0.093, cream)
      b((wide / 2 - 0.16) * s, 0.065, 0.54, 0.094, 0.012, 6, cream)
      for (let i = -6; i <= 6; i++)
        b((wide / 2 - 0.4) * s, 0.075, 0.54 + 0.42 * i, 0.16, 0.013, 0.16, gold, 0, 0, 0, 0.785)
    }
    // Pendant shades and reading lights above the counter.
    if (id === 'cafe' || id === 'table' || id === 'safety') {
      for (const s of signs) {
        const x = 3.1 * s
        b(x, 6.28, -0.99, 0.055, 2.84, 0.055, bark)
        b(x, 5, -0.99, 0.17, 0.44, 0.17, gold)
        b(x, 4.84, -0.99, 0.7, 0.28, 0.7, pine)
        b(x, 4.64, -0.99, 0.95, 0.14, 0.95, pine)
        b(x, 4.52, -0.99, 0.49, 0.16, 0.49, lamp, 2)
      }
    }
    if (!['church', 'arcade', 'advent'].includes(id)) fir(a, 4.66, -1.57, 5.08, true, 0.02)
    if (['table', 'paws', 'cafe'].includes(id)) hearth(a, id === 'paws' ? -3.5 : 0)
    if (id === 'table') {
      desk(a, 0, 0.69, 3.72, 1.47, 5.21)
      b(0, 1.47, 0.69, 3.85, 0.12, 5.38, cream)
      b(0, 1.55, 0.69, 1.42, 0.052, 5.41, red)
      b(0, 1.04, 3.36, 3.84, 0.98, 0.12, cream)
      b(0, 1.04, 3.43, 1.42, 0.98, 0.05, red)
      for (const s of signs) {
        for (let j = 0; j < 3; j++) {
          const z = j * 1.72 - 0.98
          b(s * 2.53, 0.53, z, 1.05, 1.06, 1.18, oak)
          b(s * 2.98, 1.31, z, 0.23, 1.81, 1.19, pine)
          ribbon(a, s * 2.98, 1.78, z + 0.67, 0.73)
          b(s * 1.25, 1.56, z, 0.78, 0.09, 0.74, snow)
          b(s * 1.25, 1.64, z, 0.54, 0.11, 0.46, j % 2 ? 0xe09949 : leaf)
          mug(a, s * 1.39, 1.55, z - 0.49, pine)
        }
        candle(a, 0.25 * s, 1.57, 1.87)
        candle(a, 0.25 * s, 1.57, -1.09)
      }
      b(0, 1.62, 0.56, 1.44, 0.12, 1.25, snow)
      b(0, 1.91, 0.56, 1.16, 0.54, 0.83, 0xaa5426)
      b(0, 2.2, 0.56, 0.83, 0.12, 0.59, 0xd3803b)
    }
    if (id === 'church') {
      b(0, 4.24, -3.61, 0.34, 2.69, 0.28, bark)
      b(0, 4.74, -3.61, 1.74, 0.31, 0.28, bark)
      desk(a, 0, -2.36, 3.71, 1.54, 1.17)
      garland(a, 0, 1.62, -1.71, 3.58)
      for (const s of signs) {
        fir(a, s * 4.39, -2.42, 5, true)
        for (let i = 0; i < 3; i++) {
          candle(a, s * (0.61 + i * 0.39), 1.56, -2.41)
          a.at(s * 3.51, 0.02, -0.05 + i * 1.81, pi, () => bench(a, 0, 0), 1.36)
          ribbon(a, s * 2.12, 1.46, 0.57 + i * 1.81, 0.78)
        }
      }
    }
    if (id === 'paws') {
      wreath(a, 0, 3.49, -4.07, 1)
      for (const s of signs) {
        b(1.64 * s, 0.25, 0.6, 2.84, 0.39, 2.09, s === 1 ? red : 0xf0aa50)
        b(1.64 * s, 0.49, 0.6, 2.39, 0.13, 1.78, cream)
        for (let j = -3; j < 4; j++) b(1.64 * s + 0.32 * j, 0.56, 0.62, 0.094, 0.024, 1.76, 0xe6b980)
        b(0.68 * s, 0.22, 2.49, 0.95, 0.3, 0.79, s === 1 ? red : ice)
        b(0.68 * s, 0.38, 2.49, 0.78, 0.07, 0.63, s === 1 ? oak : 0x65bdec)
      }
      for (let j = 0; j < 4; j++)
        b(2.16, 0.19 + j * 0.36, -2.48, 2.63, 0.31, 1.52, [0x71a6af, red, cream, leaf][j])
    }
    if (id === 'cafe') {
      chair(a, -2.56, 0.15, 0x32725a, 0.65)
      chair(a, 2.56, 0.05, 0xcd6247, -0.7)
      desk(a, 0, 1.65, 2.72, 1.04, 1.64)
      mug(a, -0.45, 1.06, 1.59)
      b(0.55, 1.08, 1.87, 0.83, 0.09, 0.67, pine)
      b(0.55, 1.15, 1.87, 0.76, 0.1, 0.61, snow)
      candle(a, 0.69, 1.04, 1.21)
    }
    if (id === 'arcade') {
      for (let i = 0; i < 3; i++)
        a.at((i - 1) * 2.98, 0.09, 0.04, -(i - 1) * 0.29, () =>
          cabinet(a, [0x338985, red, 0xbd7133][i], i),
        )
      for (const s of signs) fir(a, s * 5.1, -2.3, 5, true)
      for (let i = -2; i <= 2; i++) star(a, 2.4 * i, 5.28, -1.21, 0.11)
    }
    if (id === 'advent') {
      fir(a, 0, 0.03, 6.88, true)
      for (const s of signs) {
        desk(a, 4.37 * s, -1.54, 3.42, 1.69, 2.1)
        for (let j = -1; j <= 1; j++) gift(a, 4.37 * s + j, 1.7, -1.37, 0.86, [red, leaf, gold][j + 1])
      }
      for (let i = -2; i <= 2; i++)
        gift(
          a,
          i * 1.14,
          0.09,
          2.54 + 0.27 * (i % 2),
          0.71 + Math.abs(i) * 0.14,
          [leaf, gold, red, pine, cream][i + 2],
          i % 2 ? red : gold,
        )
    }
    if (id === 'voice') {
      wreath(a, 0, 4.48, -4.12, 0.8)
      desk(a, 0, 1.64, 7.44, 1.58, 1.47)
      mug(a, 1.6, 1.61, 1.82, red)
      for (let j = 0; j < 4; j++)
        b(-2, 1.71 + j * 0.21, 1.67, 1.41, 0.19, 0.85, j % 2 ? red : cream, 0, 0, 0, j * 0.05)
      garland(a, 0, 1.54, 2.43, 6.93)
      for (let i = 0; i < 3; i++) gift(a, -3.61, 0.12 + i * 0.96, -1.3, 1.14, i % 2 ? red : pine)
    }
    if (id === 'safety') {
      for (const s of signs) {
        b(s * 2.1, 3, -3.41, 0.49, 6, 0.55, snow)
        b(s * 2.1, 5.68, -3.42, 0.81, 0.3, 0.89, gold)
      }
      b(0, 3.94, -3.73, 2.42, 2, 0.35, pine)
      for (let j = 1; j < 6; j++) b(0, 2.94 - j * 0.19, -3.73, 2.42 - j * 0.4, 0.21, 0.36, pine)
      star(a, 0, 3.81, -3.48, 0.2)
      desk(a, 0, 0.7, 7.85, 1.95, 2.47)
      b(0, 0.96, 1.78, 7.53, 1.79, 0.23, oak)
      for (let j = -2; j <= 2; j++) b(j * 1.52, 0.96, 1.96, 1.32, 1.29, 0.13, 0xba7840)
      garland(a, 0, 1.98, 2.13, 7.59)
      b(0, 2.07, 0.97, 0.85, 0.18, 0.83, bark)
      b(0, 2.32, 0.97, 0.65, 0.34, 0.62, gold)
      b(0, 2.52, 0.97, 0.21, 0.13, 0.18, bark)
      b(-1.92, 2, 0.97, 1.41, 0.16, 0.9, cream)
      mug(a, 1.79, 1.97, 0.87, pine)
    }
  })
  group.add(bkg)
  const actors: T.Group[] = []
  if (id === 'paws' || id === 'voice') {
    if (id === 'voice') {
      const elf = person(red, pine, true)
      elf.scale.setScalar(2.18)
      elf.position.set(0, 0.24, 0)
      actors.push(elf)
    } else
      for (const s of signs) {
        const pet = dog()
        pet.position.set(1.64 * s, 0.59, 0.51)
        pet.rotation.y = -s * 0.5
        pet.scale.setScalar(s === 1 ? 1.27 : 1.53)
        actors.push(pet)
      }
    group.add(...actors)
  }
  if (id === 'table' || id === 'paws' || id === 'cafe') {
    const warm = new T.PointLight(0xff922b, 5, 5)
    warm.position.set(id === 'paws' ? -3.5 : 0, 1.47, -1.63)
    group.add(warm)
  }
  return {
    group,
    animate(t: number) {
      actors.forEach((actor, i) => {
        if (id === 'voice') {
          actor.rotation.y = Math.sin(t * 0.85) * 0.17
          actor.position.y = 0.22 + Math.sin(t * 2.4) * 0.063
        } else {
          actor.position.y = 0.6 + 0.05 * Math.cos(3 * t + i)
          actor.getObjectByName('tail')!.rotation.y = Math.sin(7 * t + i) * 0.85
          actor.rotation.y = (i === 1 ? -0.5 : 0.5) + Math.sin(t * 1.57 + i) * 0.25
        }
      })
    },
  }
}
