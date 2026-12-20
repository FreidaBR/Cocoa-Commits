import {
  Blocks,
  signs,
  pi,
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
  random,
} from './blocks'
export function ribbon(a: Blocks, x: number, y: number, z: number, k = 1) {
  a.at(
    x,
    y,
    z,
    0,
    () => {
      for (const s of signs) {
        a.box(0.25 * s, 0, 0, 0.35, 0.32, 0.17, red, 0, 0.22 * s)
        a.box(0.27 * s, -0.03, 0.095, 0.19, 0.095, 0.035, berry)
        a.box(0.16 * s, -0.25, 0, 0.16, 0.46, 0.12, red, 0, 0.38 * s)
      }
      a.box(0, 0, 0.11, 0.24, 0.24, 0.15, 0xf5433d)
    },
    k,
  )
}
export function garland(a: Blocks, x: number, y: number, z: number, w: number) {
  let n = Math.ceil(w / 0.23)
  for (let j = 0; j <= n; j++) {
    const t = j / n,
      dx = x + (t - 0.5) * w,
      dy = y - 0.27 * Math.sin(pi * t)
    a.box(dx, dy, z, 0.29, 0.22 + (j % 2) * 0.08, 0.22, j % 2 ? pine : leaf)
    if (j % 2 === 0)
      a.box(dx, dy - 0.07, z + 0.13, 0.113, 0.125, 0.12, [gold, lamp, red][j % 3], j % 3 === 2 ? 0 : 2)
  }
  ribbon(a, x, y - 0.26, z + 0.21, 0.91)
}
export function wreath(a: Blocks, x: number, y: number, z: number, r: number) {
  for (let i = 0; i < 16; i++) {
    const u = x + r * Math.cos((i * pi) / 8),
      v = y + r * Math.sin((i * pi) / 8)
    a.box(u, v, z, r * 0.58, r * 0.59, 0.23, i % 2 ? leaf : pine)
    if (i % 3 === 0) a.box(u, v, z + 0.15, r * 0.24, r * 0.24, 0.13, i % 2 ? red : gold)
  }
  ribbon(a, x, y + r, z + 0.25, r * 1.38)
}
export function gift(a: Blocks, x: number, y: number, z: number, w: number, col = red, tie = gold) {
  a.at(
    x,
    y,
    z,
    0,
    () => {
      const b = a.box
      b(0, 0.4, 0, 1, 0.8, 1, col)
      b(0, 0.79, 0, 1.07, 0.14, 1.07, col)
      b(0, 0.44, 0, 0.16, 0.9, 1.09, tie)
      b(0, 0.44, 0, 1.09, 0.9, 0.16, tie)
      for (const s of signs) b(0.15 * s, 0.96, 0, 0.29, 0.14, 0.2, tie, 0, 0.32 * s)
    },
    w,
  )
}
export function star(a: Blocks, x: number, y: number, z: number, k: number) {
  const pattern = [
    '...x...',
    '...x...',
    '..xxx..',
    'xxxxxxx',
    '.xxxxx.',
    '..xxx..',
    '.xx.xx.',
    '.x...x.',
  ]
  pattern.forEach((row, j) =>
    Array.from(row).forEach((c, i) => {
      if (c === 'x')
        a.box(
          x + (i - 3) * k,
          y + (3 - j) * k,
          z,
          k * 1.01,
          k * 1.01,
          k * 1.6,
          j < 4 ? 0xffdc43 : 0xffa631,
          1,
        )
    }),
  )
}
export function fir(a: Blocks, x: number, z: number, h: number, festive = false, y = 0) {
  const b = a.box
  a.at(
    x,
    y,
    z,
    0,
    () => {
      b(0, 1, 0, 0.52, 2, 0.52, oak)
      const count = festive ? 6 : 4
      for (let i = 0; i < count; i++) {
        const t = i / count,
          cy = 1.25 + t * 5.7,
          r = 2.23 * (1 - t * 0.94),
          steps = festive ? 8 : 4
        for (let j = 0; j < steps; j++) {
          const angle = (j * pi * 2) / steps + i * 0.45
          a.at(0, cy, 0, angle, () => {
            b(
              0,
              0,
              r * 0.47,
              r * 0.79,
              0.59,
              r,
              [0x125344, 0x176147, 0x276f52][(i + j) % 3],
              0,
              0,
              0.29,
            )
            b(0, 0.34, r * 0.29, r * 0.69, 0.5, r * 0.92, leaf, 0, 0, 0.32)
            b(0, 0.42, r * 0.55, r * 0.58, 0.19, r * 0.58, snow, 0, 0, 0.37)
            if (festive) {
              b(0.16, 0.04, r * 0.86, 0.42, 0.38, 0.43, j % 2 ? leaf : pine, 0, 0, 0.32)
              b(0.16, 0.21, r * 0.87, 0.32, 0.16, 0.38, snow, 0, 0, 0.32)
              b(-0.09, 0.61, r * 0.2, r * 0.55, 0.5, r * 0.91, pine, 0, 0, 0.51)
            }
            if (festive) {
              b(0.13, -0.24, r * 1.01, 0.23, 0.26, 0.23, [red, gold, 0xe93c2e, 0x58b6b2][(j + i) % 4])
              b(0.095, -0.19, r * 1.01 + 0.12, 0.06, 0.06, 0.05, snow, 1)
              b(-0.27, 0.01, r * 0.96, 0.13, 0.14, 0.13, lamp, 2)
            }
          })
        }
      }
      b(0, 6.56, 0, 0.42, 0.76, 0.46, snow)
      if (festive) {
        star(a, 0, 7.43, 0.36, 0.17)
        for (let i = 0; i < 8; i++)
          gift(
            a,
            Math.cos(i * 0.785) * 1.66,
            0,
            Math.sin(i * 0.785) * 1.66,
            0.5 + (i % 3) * 0.12,
            [red, 0x418f82, cream][i % 3],
            i % 2 ? gold : red,
          )
      }
    },
    h / 7.4,
  )
}
export function post(a: Blocks, x: number, z: number, k = 1) {
  const b = a.box
  a.at(
    x,
    0,
    z,
    0,
    () => {
      const metal = 0x304543
      b(0, 0.22, 0, 0.49, 0.44, 0.49, metal)
      b(0, 1.69, 0, 0.16, 3, 0.16, metal)
      for (const y of [0.5, 2.87, 3.85]) b(0, y, 0, 0.27, 0.12, 0.27, gold)
      b(0, 3.39, 0, 0.55, 0.75, 0.55, 0xffd763, 1)
      b(0, 3.4, 0, 0.57, 0.35, 0.57, 0xfff5ad, 2)
      for (const s of signs) {
        b(0, 3.39 + s * 0.39, 0, 0.81, 0.13, 0.81, metal)
        for (const q of signs) b(0.28 * s, 3.39, 0.28 * q, 0.065, 0.74, 0.065, metal)
      }
      b(0, 3.93, 0, 0.63, 0.23, 0.63, metal)
      b(0, 4.09, 0, 0.56, 0.13, 0.56, snow)
      b(0, 4.22, 0, 0.14, 0.25, 0.14, metal)
      b(0, 2.55, 0, 0.48, 0.46, 0.42, pine)
      ribbon(a, 0, 2.58, 0.23, 1)
    },
    k,
  )
}
export function bench(a: Blocks, x: number, z: number, angle = 0) {
  a.at(x, 0, z, angle, () => {
    for (const s of signs) {
      a.box(0.88 * s, 0.32, 0, 0.15, 0.62, 0.73, bark)
      a.box(0.88 * s, 0.87, -0.32, 0.14, 1, 0.14, bark)
      a.box(0, 0.99 + s * 0.14, -0.34, 2.37, 0.22, 0.11, oak)
      a.box(0, 0.62, 0.19 * s, 2.38, 0.12, 0.34, oak)
    }
    a.box(0, 1.3, -0.34, 2.39, 0.12, 0.23, snow)
  })
}
export function fence(a: Blocks, x: number, z: number, n: number, angle = 0) {
  a.at(x, 0, z, angle, () => {
    for (let i = 0; i <= n; i++) {
      a.box(0.48 * i, 0.58, 0, 0.25, 1.15, 0.24, i % 5 ? oak : bark)
      a.box(0.48 * i, 1.17, 0, 0.31, 0.13, 0.32, snow)
    }
    for (const y of [0.35, 0.87]) a.box(n * 0.24, y, -0.12, n * 0.48, 0.17, 0.17, oak)
  })
}
export function snowman(a: Blocks, x: number, z: number) {
  const b = a.box
  a.at(x, 0, z, -0.36, () => {
    b(0, 0.53, 0, 1.12, 1.05, 1.05, snow)
    b(0, 1.38, 0, 0.83, 0.81, 0.84, snow)
    b(0, 1.03, 0, 1.1, 0.21, 1.1, red)
    b(0.3, 0.82, 0.57, 0.21, 0.53, 0.1, red)
    b(0, 1.86, 0, 1.08, 0.18, 1.08, ink)
    b(0, 2.16, 0, 0.76, 0.54, 0.76, ink)
    b(0, 2, 0, 0.8, 0.14, 0.8, berry)
    for (const s of signs) {
      b(0.21 * s, 1.48, 0.43, 0.11, 0.12, 0.06, ink)
      b(0.77 * s, 0.89, 0, 0.77, 0.09, 0.12, oak, 0, s * 0.6)
    }
    b(0, 1.33, 0.56, 0.14, 0.13, 0.37, 0xee7721)
    for (let i = 0; i < 2; i++) b(0, 0.4 + 0.27 * i, 0.54, 0.105, 0.1, 0.07, ink)
  })
}
export function floorboards(a: Blocks) {
  const rng = random(50)
  for (let j = 0; j < 21; j++)
    for (let i = 0; i < 5; i++) {
      const x = (i - 2) * 3.6 + (j % 2) * 1.8,
        z = (j - 10) * 0.7
      a.box(
        x,
        -0.1,
        z,
        3.585,
        0.2,
        0.688,
        [0xd49255, 0xe8b36c, 0xdca368, 0xde9d5b][Math.floor(rng() * 4)],
      )
      a.box(x + rng() - 0.5, 0.002, z + 0.18, 1.1, 0.004, 0.02, 0xc78b50)
    }
}
