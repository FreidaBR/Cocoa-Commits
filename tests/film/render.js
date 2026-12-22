import * as T from 'three'
import { sceneFor } from './scenes'
import { random } from '../../src/village/blocks'

const W = 1600,
  H = 900
const canvas = document.createElement('canvas')
canvas.width = W
canvas.height = H
const c = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
renderer.setSize(1344, 756)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const cream = '#fff7e5',
  gold = '#ffd178',
  ink = '#092d2b'
const clamp = (t) => Math.max(0, Math.min(1, t))
const ease = (x) => {
  const t = clamp(x)
  return t * t * (3 - 2 * t)
}
const rand = random(173)
const snow = Array.from({ length: 112 }, () => [
  rand() * W,
  rand() * H,
  rand() * 4 + 2,
  rand() * 22 + 15,
  rand() * 5,
])
let data, model, img, previous, old
function gradient(x, y, x2, y2, ...colors) {
  const grad = c.createLinearGradient(x, y, x2, y2)
  colors.forEach((color, i) => grad.addColorStop(i / (colors.length - 1), color))
  return grad
}
function box(x, y, w, h, color, r = 0) {
  c.fillStyle = color
  if (!r) return c.fillRect(x, y, w, h)
  c.beginPath()
  c.roundRect(x, y, w, h, r)
  c.fill()
}
function label(text, x, y, font, color = cream, align = 'left') {
  c.font = font
  c.fillStyle = color
  c.textAlign = align
  c.fillText(text, x, y)
}
function sparkle(x, y, r, col) {
  box(x - r, y - r * 0.19, 2 * r, 0.38 * r, col)
  box(x - r * 0.19, y - r, 0.38 * r, 2 * r, col)
  box(x - 0.48 * r, y - 0.48 * r, 0.96 * r, 0.96 * r, col)
}
function titleCard(key, u, t) {
  box(0, 0, 1020, H, gradient(0, 0, 1020, 0, '#082a28', '#0c3832', '#0c383200'))
  for (const [x, y, r, s, a] of snow) {
    c.globalAlpha = 0.45 + 0.27 * Math.sin(a + t * 0.89)
    const cy = (y + t * s) % H,
      cx = x + 16 * Math.sin(a + t * 0.35)
    if (a < 0.7) sparkle(cx, cy, 1.8 * r, cream)
    else box(cx, cy, r, r, cream)
  }
  c.globalAlpha = 1
  c.save()
  c.translate(0, 18 * (1 - ease(u * 5)))
  sparkle(127, 208, 16, gold)
  label(
    key === 'title' ? 'ONE EXTRA PLATE' : 'BENGALURU  /  A COMMUNITY PROJECT',
    165,
    219,
    '40px Pixel',
    gold,
  )
  label('The Christmas', 106, 363, '93px Fraunces')
  label('Commons', 106, 481, '128px Fraunces', gold)
  box(114, 534, 98, 5, '#ec715b')
  label('No person alone. No paw forgotten.', 112, 604, '39px Body')
  c.restore()
}
function subtitles(text, ui) {
  const fontsize = ui ? 34 : 39
  const font = fontsize + 'px Body'
  c.font = font
  const lines = [text]
  if (c.measureText(text).width > (ui ? 1470 : 1340)) {
    const parts = text.split(' ')
    let best = Infinity
    for (let k = 1; k < parts.length; k++) {
      const a = parts.slice(0, k).join(' '),
        b = parts.slice(k).join(' ')
      const width = Math.max(c.measureText(a).width, c.measureText(b).width)
      if (width < best) {
        best = width
        lines.splice(0, lines.length, a, b)
      }
    }
  }
  const y = (ui ? 847 : 815) - (lines.length - 1) * fontsize * 0.62
  for (const [i, str] of lines.entries())
    label(str, W / 2, y + i * fontsize * 1.23, font, cream, 'center')
}
function pointer(u, cursor) {
  const { x, y, at } = cursor
  const d = u - at
  if (d > 0.145) return
  const f = ease(1 + d / Math.min(0.24, at))
  c.save()
  c.translate(x + (x < 900 ? 136 : -132) * (1 - f), y + 64 * (1 - f) - 24 * Math.sin(f * Math.PI))
  c.globalAlpha = clamp(u * 16) * clamp((0.145 - d) * 16)
  if (d > -0.065) {
    const pulse = clamp((d + 0.065) * 6)
    c.strokeStyle = '#ffb844'
    c.fillStyle = '#ffb42142'
    c.lineWidth = 5
    c.beginPath()
    c.arc(0, 0, 14 + pulse * 27, 0, Math.PI * 2)
    c.fill()
    c.stroke()
  }
  c.scale(1.32, 1.32)
  c.fillStyle = '#151724'
  c.lineWidth = 2.8
  c.lineJoin = 'round'
  c.strokeStyle = '#fff9e1'
  c.beginPath()
  c.moveTo(0, 0)
  c.lineTo(3, 26)
  c.lineTo(9, 20)
  c.lineTo(15, 31)
  c.lineTo(20, 28)
  c.lineTo(14, 17)
  c.lineTo(24, 16)
  c.closePath()
  c.stroke()
  c.fill()
  c.restore()
}
window.setup = async (info) => {
  model?.close()
  old = img = undefined
  data = info
  model = info.film ? null : sceneFor(info.key, renderer)
}
async function demo(film, u, heading, number) {
  const r = film.frames.findLast((f) => f.at <= u)
  if (!r) throw Error(film.name + ' missing first frame')
  if (r.file !== old) {
    img = new Image()
    img.src = 'data:image/jpeg;base64,' + r.src
    await img.decode()
    old = r.file
  }
  box(0, 0, W, H, gradient(0, 0, W, H, '#114334', ink, '#0a2626'))
  const x = 97,
    y = 64,
    w = 1406,
    h = 720
  sparkle(x + 11, 32, 11, gold)
  label(heading, x + 39, 44, '39px Pixel')
  label(
    'DEMO DATA    /    ' + String(number).padStart(2, '0') + ' OF 14',
    x + w,
    42,
    '31px Pixel',
    gold,
    'right',
  )
  box(x - 3, y - 3, w + 6, h + 6, '#edcc8d', 5)
  c.save()
  c.translate(x, y)
  c.scale(w / 1366, h / 700)
  c.beginPath()
  c.rect(0, 0, 1366, 700)
  c.clip()
  // Push in on the active form or result without covering it with callouts.
  const focus = {
    profile: [0.51, 683, 305, 0.19, 0.43],
    table: [0.53, 1350, 410, 0.43, 0.71],
    request: [0.45, 1340, 495, 0.57, 0.8],
    approve: [0.61, 1366, 450, 0.02, 0.33],
    buddy: [0.49, 0, 452, 0.1, 0.42],
    play: [0.63, 1366, 640, 0.07, 0.29],
    map: [0.32, 0, 141, 0.54, 0.86],
    report: [0.49, 1366, 359, 0.02, 0.24],
    review: [0.62, 1366, 548, 0.09, 0.38],
    claim: [0.53, 1366, 509, 0.08, 0.38],
    pledge: [0.52, 1366, 529, 0.07, 0.33],
    resolve: [0.56, 1366, 464, 0.06, 0.36],
    arrive: [0.56, 1366, 305, 0.08, 0.4],
  }[film.name]
  if (focus) {
    const [scale, fx, fy, start, end] = focus
    const k =
      scale *
      ease((u - start) / (end - start)) *
      (film.name === 'report' ? 1 - ease((u - 0.58) / 0.22) : 1)
    c.translate(-fx * k, -fy * k)
    c.scale(1 + k, 1 + k)
  }
  c.drawImage(img, 0, 0, 1366, 700)
  pointer(u, film.cursor[0])
  c.restore()
}

window.draw = async (n) => {
  const { key, heading, lines, starts, fps, duration, film, number } = data
  const t = n / fps,
    u = n / (duration - 1),
    title = key === 'title' || key === 'end'
  const subtitle = lines[starts.findLastIndex((s) => n >= s)]
  if (film) {
    await demo(film, u, heading, number)
  } else {
    model.frame(u, t)
    c.drawImage(renderer.domElement, 0, 0, W, H)
    if (title) titleCard(key, u, t)
    else {
      box(0, 0, W, 221, gradient(0, 0, 0, 221, '#071d2c94', '#071d2c00'))
      const w = c.measureText.bind(c)
      c.font = '39px Pixel'
      box(58, 48, w(heading).width + 97, 64, '#092d2bf2', 6)
      sparkle(92, 80, 11, gold)
      label(heading, 120, 92, '39px Pixel')
    }
    box(0, 636, W, 264, gradient(0, 636, 0, 900, '#07191800', '#07191888', '#051b19f0', '#051b19'))
  }
  if (!title || key === 'title' || u < 0.89) subtitles(subtitle, !!film)
  if (n === duration - 1) {
    previous ??= document.createElement('canvas')
    previous.width = W
    previous.height = H
    previous.getContext('2d').drawImage(canvas, 0, 0)
  }
  if (previous && n < 5) {
    c.globalAlpha = 1 - ease((n + 1) / 6)
    c.drawImage(previous, 0, 0)
    c.globalAlpha = 1
  }
  if (key === 'end' && u > 0.919) box(0, 0, W, H, 'rgba(6,26,25,' + ease((u - 0.919) / 0.081) + ')')
  return canvas.toDataURL('image/jpeg', 0.947).split(',')[1]
}
