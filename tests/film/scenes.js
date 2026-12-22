// Short, deterministic Three.js sequences using the same block models as the village.
import * as T from 'three'
import {
  model,
  pine,
  ink,
  red,
  bark,
  oak,
  gold,
  cream,
  leaf,
  berry,
  signs,
  random,
  dispose,
} from '../../src/village/blocks'
import { person, dog } from '../../src/village/actors'
import { post, bench, garland, gift, fir, wreath, floorboards } from '../../src/village/details'

const sin = Math.sin
const ease = (x) => {
  const n = Math.max(0, Math.min(1, x))
  return n * n * (3 - 2 * n)
}
const mix = (a, b, n) => a + (b - a) * n
const offset = (x, y, z) => new T.Matrix4().makeTranslation(x, y, z)
const pose = (x, y, z, rx, ry, rz) =>
  offset(x, y, z)
    .multiply(new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz)))
    .multiply(offset(-x, -y, -z))

// Articulate head, arms and legs about their joints while keeping the original instanced mesh.
function rig(group, puppy = false) {
  const mesh = group.children[0]
  const parts = []
  for (let i = 0; i < mesh.count; i++) {
    const rest = new T.Matrix4()
    mesh.getMatrixAt(i, rest)
    const [x, y, z] = new T.Vector3().setFromMatrixPosition(rest).toArray()
    const part = puppy
      ? y > 0.7
        ? 'head'
        : ''
      : y > 1.11
        ? 'head'
        : Math.abs(x) > 0.36 && z >= 0 && y > 0.4 && y < 1
          ? 'arm' + Math.sign(x)
          : y < 0.4
            ? 'leg' + Math.sign(x)
            : ''
    if (part) parts.push({ rest, part, i })
    if (!puppy && Math.abs(y - 1.379) < 0.001) mesh.setColorAt(i, new T.Color(0xc88355))
  }
  mesh.frustumCulled = false
  const frame = new T.Matrix4()
  return ({ nod = 0, turn = 0, left = 0, right = 0, wave = 0, walk = 0, tilt = 0 }) => {
    const transforms = puppy
      ? { head: pose(0, 0.65, 0.22, nod, turn, tilt) }
      : {
          head: pose(0, 1.12, 0, nod, turn, tilt),
          'arm-1': pose(-0.37, 0.97, 0, -left - walk, 0, -0.04),
          arm1: pose(0.37, 0.97, 0, -right + walk, 0, wave),
          'leg-1': pose(-0.16, 0.42, 0, walk, 0, 0),
          leg1: pose(0.16, 0.42, 0, -walk, 0, 0),
        }
    for (const { rest, part, i } of parts)
      mesh.setMatrixAt(i, frame.multiplyMatrices(transforms[part], rest))
    mesh.instanceMatrix.needsUpdate = true
  }
}
function plate(a, x, y, z, food = false) {
  const b = a.box
  for (const [r, h, t, c] of [
    [0.43, 0, 0.032, 0xf0c278],
    [0.41, 0.025, 0.03, 0xfff8e3],
    [0.335, 0.042, 0.014, 0xb9dbcb],
    [0.31, 0.055, 0.014, 0xffefd5],
  ]) {
    for (let k = -4; k <= 4; k++)
      b(x + k * r * 0.22, y + h, z, 0.222 * r, t, 2 * Math.sqrt(r * r - (k * r * 0.22) ** 2), c)
  }
  if (food) {
    for (let k = -1; k <= 1; k++) {
      b(
        x + 0.07 * k,
        y + 0.1,
        z - 0.07 * k,
        0.23,
        0.075,
        0.17,
        k === 0 ? 0xe59134 : 0xf3b85b,
        0,
        0,
        0,
        0.45,
      )
      b(x - 0.17, y + 0.084, z + k * 0.071, 0.08, 0.08, 0.095, k === 0 ? leaf : 0x7bb454)
    }
  }
}
function mug(a, x, y, z, color = red) {
  const b = a.box
  b(x, y + 0.145, z, 0.3, 0.28, 0.3, color)
  b(x, y + 0.286, z, 0.255, 0.008, 0.25, bark)
  b(x + 0.168, y + 0.165, z, 0.135, 0.132, 0.08, color)
  b(x, y + 0.15, z + 0.155, 0.13, 0.045, 0.02, cream)
  b(x, y + 0.15, z + 0.155, 0.045, 0.13, 0.02, cream)
}
function nightWindow(a, x, y, z, w, h) {
  const b = a.box,
    rnd = random(49)
  b(x, y, z, w + 0.24, h + 0.26, 0.26, bark)
  b(x, y, z + 0.14, w, h, 0.08, 0x294672, 1)
  for (let i = 0; i < 15; i++) {
    const x1 = x - w * 0.46 + w * 0.066 * i
    const height = (rnd() * 0.52 + 0.14) * h
    b(x1, y - h * 0.5 + height * 0.5, z + 0.19, w * 0.068, height, 0.025, 0x1c3450, 1)
    for (let j = 0; j < height - 0.15; j += 0.19)
      if (rnd() > 0.58)
        b(
          x1,
          y - h * 0.5 + j + 0.13,
          z + 0.216,
          0.054,
          0.069,
          0.03,
          rnd() > 0.5 ? 0xfdd880 : 0x7792ac,
          1,
        )
  }
  for (let i = 0; i < 22; i++)
    b(
      x + (rnd() - 0.5) * w,
      y + 0.12 * h + rnd() * 0.37 * h,
      z + 0.225,
      0.02,
      0.02,
      0.012,
      0xfcebba,
      1,
    )
  b(x, y, z + 0.24, w, 0.055, 0.06, oak)
  for (let s of signs) {
    b(x + s * w * 0.17, y, z + 0.24, 0.074, h, 0.08, oak)
    b(x + s * (w * 0.5 + 0.07), y, z + 0.3, 0.34, h + 0.55, 0.23, 0x93373c)
    b(x + s * (w * 0.5 + 0.07), y - 0.14, z + 0.315, 0.385, 0.11, 0.27, gold)
  }
  b(x, y - h / 2 - 0.1, z + 0.2, w + 0.62, 0.17, 0.5, oak)
}
function hall(a, room) {
  const b = a.box
  floorboards(a)
  b(0, 3, -3.3, 16, 6.2, 0.3, room ? 0x619092 : 0xf6c78d)
  for (let i = -15; i <= 15; i++)
    b(i * 0.5, 0.53, -3.11, 0.487, 1.07, 0.15, i % 2 ? 0x934929 : 0x844021)
  for (const y of [0.12, 1.06, 3.88]) b(0, y, -3, 16, 0.15, 0.21, oak)
  for (const x of [-5.2, -1.95, 1.95, 5.2]) b(x, 2.12, -3.06, 0.16, 4.23, 0.19, bark)
  if (room) {
    nightWindow(a, -1.52, 2.04, -2.95, 3.76, 2.38)
    // A hostel bed, schoolbooks and a reading lamp.
    b(2.63, 0.36, -1.52, 2.11, 0.6, 2.49, bark)
    b(2.63, 0.73, -1.52, 2.15, 0.21, 2.52, cream)
    b(2.6, 0.91, -2.33, 1.49, 0.26, 0.57, 0xfff3cf)
    b(2.63, 0.74, -1.2, 2.17, 0.37, 1.88, 0x438388)
    for (let i = 0; i < 6; i++) b(2.62, 0.75, -0.47 - i * 0.3, 2.19, 0.39, 0.075, 0x70b0a1)
    b(0, 0.88, 0.55, 4.4, 0.15, 1.06, oak)
    b(0, 0.74, 0.55, 4.37, 0.14, 1.04, bark)
    for (const s of signs) b(s * 1.92, 0.43, 0.6, 0.19, 0.82, 0.67, bark)
    for (let i = 0; i < 3; i++)
      b(
        -1.53,
        1 + i * 0.109,
        0.5,
        0.76,
        0.109,
        0.55,
        [berry, pine, gold][i],
        0,
        0,
        0,
        i * 0.12 - 0.2,
      )
    b(-1.63, 1.78, 0.45, 0.06, 1.18, 0.06, bark)
    b(-1.63, 1.38, 0.45, 0.36, 0.09, 0.36, gold)
    b(-1.63, 2.17, 0.45, 0.65, 0.41, 0.63, 0xffb349, 1)
    b(-1.63, 1.96, 0.45, 0.7, 0.062, 0.67, cream, 1)
    mug(a, 0.48, 0.955, 0.65)
    b(0.08, 0.963, 0.59, 0.36, 0.036, 0.57, ink, 0, 0, 0, 0.17)
    b(0.08, 0.983, 0.59, 0.305, 0.012, 0.49, 0x87b6cb, 1, 0, 0, 0.17)
    for (let i = 0; i < 4; i++) {
      b(1.27 + i * 0.142, 1.2, 0.54, 0.132, 0.53, 0.38, [gold, berry, pine, cream][i])
      b(1.27 + i * 0.142, 1.35, 0.733, 0.125, 0.044, 0.02, oak)
    }
    b(1.29, 2.4, -2.89, 1.5, 1.12, 0.12, bark)
    b(1.29, 2.4, -2.82, 1.34, 0.96, 0.04, 0xc5885a)
    for (let i = 0; i < 3; i++) {
      b(0.89 + i * 0.4, 2.42, -2.78, 0.34, 0.46, 0.03, cream, 0, (i - 1) * 0.12)
      b(0.89 + i * 0.4, 2.57, -2.747, 0.054, 0.054, 0.03, red)
    }
  } else {
    for (const x of [-3.65, 3.65]) nightWindow(a, x, 2, -2.92, 2.36, 2.04)
    wreath(a, 0, 2.39, -2.87, 0.73)
    for (const i of [-1, 0, 1]) garland(a, 3.94 * i, 3.68, -2.77, 3.89)
    fir(a, 3.06, -1.55, 3.83, true)
    // A cloth, woven runner, place settings and candlelight.
    b(0, 0.845, 1, 5.98, 0.15, 1.98, cream)
    b(0, 0.54, 1.986, 5.98, 0.76, 0.053, cream)
    for (let i = -2; i <= 2; i++) {
      b(i * 0.14, 0.935, 1, 0.14, 0.021, 2, i % 2 ? red : berry)
      b(i * 0.14, 0.527, 2.023, 0.14, 0.797, 0.04, i % 2 ? red : berry)
    }
    for (const s of signs) {
      for (const z of [0.55, 1.52]) {
        if (s === -1 || z > 1) plate(a, s * 1.06, 0.948, z, true)
        mug(a, s * 1.71, 0.926, z, s === 1 ? pine : red)
      }
      b(0.13 * s, 1.15, 1, 0.13, 0.45, 0.13, cream)
      b(0.13 * s, 1.48, 1, 0.069, 0.17, 0.073, 0xffdf69, 2)
      b(0.13 * s, 1, 1, 0.212, 0.132, 0.223, gold)
    }
    for (const x of [-2.36, -1, 1, 2.36]) {
      b(x, 0.38, -0.38, 0.86, 0.16, 0.65, oak)
      b(x, 0.72, -0.68, 0.84, 1.39, 0.13, pine)
      b(x, 1.35, -0.68, 0.9, 0.09, 0.18, 0xf0ae48)
    }
  }
}
function park(a, full) {
  const b = a.box,
    rng = random(47)
  b(0, -0.13, -2, 80, 0.25, 55, 0x245d50)
  for (let i = -14; i < 15; i++)
    for (let j = -3; j <= 4; j++)
      b(
        i * 0.81 + (j % 2) * 0.4,
        -0.01,
        0.51 * j,
        0.797,
        0.04,
        0.501,
        [0x907064, 0xa78873, 0x997764][Math.floor(rng() * 3)],
      )
  for (let i = -15; i <= 15; i++) {
    const h = 2 + 7 * rng(),
      x = i * 1.38,
      z = -10 - rng() * 4
    b(x, h / 2, z, 1.47, h, 2, 0x234059)
    for (let k = 0; k < 9; k++)
      for (let j = 0; j < 3; j++)
        if (k * 0.57 < h - 0.5 && rng() > 0.43)
          b(
            x + (j - 1) * 0.4,
            h - 0.53 - k * 0.57,
            z + 1.04,
            0.17,
            0.23,
            0.05,
            rng() > 0.3 ? 0xffcc62 : 0x85acc6,
            1,
          )
  }
  for (const x of [-6, -4, 0, 4.4, 6]) {
    b(x, 1.7, -3, 0.34, 4, 0.31, bark)
    for (let j = 0; j < 7; j++)
      b(
        x + (rng() - 0.5) * 2,
        3.6 + rng() * 1.8,
        -3 + rng(),
        1.2 + rng(),
        1.35,
        1.7,
        j % 2 ? 0x1f6745 : 0x378451,
      )
  }
  for (let j = -17; j < 18; j++) {
    const x = j * 0.44
    b(x, 0.32, -1.84, 0.45, 0.44 + rng() * 0.29, 0.69, j % 2 ? 0x245f48 : 0x307e51)
    b(x, 0.78, -1.84, 0.089, 0.129, 0.09, j % 2 ? gold : red)
  }
  bench(a, -1.88, -0.74)
  post(a, 2.34, -0.94, 0.91)
  post(a, -4.1, -1.02, 0.85)
  for (let j = 0; j <= 34; j++) {
    const x = (j - 17) * 0.28,
      y = 3.42 - 0.59 * Math.cos(x * 0.72)
    b(x, y, -1.57, 0.295, 0.032, 0.032, ink, 0, 0.3 * sin(x * 0.72))
    if (j % 2) b(x, y - 0.098, -1.57, 0.108, 0.16, 0.11, j % 3 ? 0xffde75 : 0xff9464, 1)
  }
  const x = 0.32,
    z = 1.4
  b(x, 0.096, z, 0.91, 0.18, 0.71, berry)
  b(x, 0.178, z, 0.81, 0.13, 0.61, red)
  b(x, 0.255, z, 0.72, 0.042, 0.5, cream)
  b(x, 0.275, z, 0.65, 0.03, 0.43, full ? 0x9d5526 : 0x572d20)
  if (full)
    for (let i = 0; i < 36; i++)
      b(
        x + (rng() - 0.5) * 0.51,
        0.29 + rng() * 0.091,
        z + (rng() - 0.5) * 0.34,
        0.087,
        0.074,
        0.09,
        i % 2 ? 0xd49243 : 0x935631,
        0,
        rng(),
      )
}

// Each vignette has its own camera move and gestures, timed in scene seconds.
export function sceneFor(key, renderer) {
  const scene = new T.Scene(),
    cam = new T.PerspectiveCamera(39, 16 / 9, 0.05, 65)
  const title = key === 'title' || key === 'end',
    outdoors = key === 'park' || key === 'bowl'
  const room = key === 'room',
    kitchen = key === 'kitchen',
    friends = key === 'friends'
  const bg = title ? 0x0c3832 : outdoors ? 0x223754 : room ? 0x5a6b75 : 0x713728
  scene.background = new T.Color(bg)
  scene.fog = new T.FogExp2(bg, outdoors ? 0.051 : 0.024)
  scene.add(new T.HemisphereLight(room || outdoors ? 0xd7eaff : 0xfff3dc, 0xffd0a5, 1.69))
  const sun = new T.DirectionalLight(room ? 0xb4dfff : 0xffe8c9, 1.76)
  sun.position.set(-4, 8, 5)
  sun.castShadow = true
  sun.shadow.mapSize.set(1024, 1024)
  Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 0.1, far: 25 })
  sun.shadow.normalBias = 0.017
  sun.shadow.bias = -0.0003
  scene.add(sun)
  function light(x, y, z, color, power) {
    const l = new T.PointLight(color, power, 7, 1.74)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  function put(obj, x = 0, z = 0, yaw = 0) {
    scene.add(obj)
    obj.position.set(x, 0, z)
    obj.rotation.y = yaw
    return obj
  }
  const a = put(person(pine, red), 1.06, -0.27)
  const asha = rig(a)
  const camera = (x, y, z, tx, ty, tz) => {
    cam.position.set(x, y, z)
    cam.lookAt(tx, ty, tz)
  }
  let action
  if (title) {
    put(
      model((b) => {
        fir(b, 1.8, -0.7, 4.68, true)
        gift(b, 2.68, 0, 0.75, 0.58, red)
        gift(b, 3.21, 0, 0.24, 0.79, cream, berry)
        gift(b, 0.47, 0, 0.48, 0.69, gold, red)
        b.box(1.8, -0.21, 0, 4.16, 0.36, 3.33, 0x547b64)
        b.box(1.8, -0.058, 0, 4.19, 0.15, 3.37, 0xfff8e2)
      }),
    )
    const pup = put(dog(), 2.04, 1.16, -0.25),
      wag = rig(pup, true)
    a.position.set(1.16, 0, 0.43)
    light(1.94, 2.56, 1.5, 0xffb650, 5)
    action = (u, t) => {
      camera(-0.56 + u * 0.78, 3.12, 8.89 - u * 0.36, -1.01, 2.02, 0)
      asha({ turn: 0.32 * sin(t * 1.4), wave: 2.3 + 0.4 * sin(6 * t), tilt: 0.095 * sin(t * 2) })
      wag({ tilt: 0.16 * sin(t * 2.3), turn: 0.26 * sin(t * 1.8) })
      pup.getObjectByName('tail').rotation.y = sin(t * 10)
    }
  } else if (outdoors) {
    const full = key === 'bowl'
    put(model((b) => park(b, full)))
    const pup = put(dog(), 0.84, 0.43, -0.52),
      wag = rig(pup, true)
    light(1.86, 2.34, 0.56, 0xffac52, 4.4)
    light(-2.6, 1.8, 1.5, 0xffc476, 3)
    action = (u, t) => {
      const move = ease(u / 0.54)
      a.position.set(-2.56 + move * 1.54, Math.abs(sin(t * 5)) * 0.065 * (1 - move), 0.18)
      a.rotation.y = 1.15 - 0.34 * move
      asha({
        walk: sin(t * 5) * 0.59 * (1 - move),
        nod: move * 0.41,
        turn: move * 0.26,
        tilt: move * 0.09,
      })
      wag({
        nod: full ? 0.74 * ease(u * 3) + 0.087 * sin(8 * t) : 0.29 - 0.58 * ease((u - 0.22) * 3),
        tilt: 0.1 * sin(2.35 * t),
        turn: full ? 0 : -0.57 * ease(u * 2),
      })
      pup.getObjectByName('tail').rotation.y = sin(t * (full ? 11 : 4)) * (full ? 1.3 : 0.54)
      camera(
        -0.43 + 0.46 * u,
        full ? 2.31 : 1.98 - 0.48 * u,
        full ? 4.83 - 0.56 * u : 5.91 - 0.52 * u,
        -0.19 + 0.39 * u,
        full ? 0.59 - 0.08 * u : 0.81 - 0.16 * u,
        full ? 1.12 : 0.87,
      )
    }
  } else if (room) {
    put(model((b) => hall(b, true)))
    light(-1.58, 1.94, 0.67, 0xffa444, 3.19)
    light(0.24, 1.24, 0.49, 0x95cdff, 0.76)
    a.position.set(0.74, 0, -0.31)
    a.rotation.y = -0.44
    action = (u, t) => {
      const look = ease((u - 0.28) * 2.6)
      asha({
        nod: 0.05 + 0.35 * look + 0.038 * sin(t * 1.86),
        left: 1.4 + 0.29 * look,
        turn: -0.85 + 0.69 * look,
        tilt: 0.13 * look,
      })
      camera(-1.25 + 0.86 * u, 2.16 + u * 0.15, 5.23 - 1.68 * u, 0.11 + u * 0.28, 1.09, 0.06)
    }
  } else {
    put(model((b) => hall(b, false)))
    const mum = key === 'plate'
    const friend = put(person(mum || kitchen ? red : 0x246e9c, gold), -1.06, -0.31, 0.28)
    const greet = rig(friend)
    const glow = light(0, 1.71, 0.94, 0xffa333, 2.3)
    light(3, 2.2, -0.51, 0xff8d41, 2.7)
    if (kitchen) {
      a.visible = false
      friend.position.x = -2.37
      for (const x of [-1.08, 1.08])
        put(
          model((b) => {
            b.box(x, 0.41, 2.53, 0.87, 0.18, 0.71, oak)
            b.box(x, 0.68, 2.92, 0.84, 1.32, 0.14, pine)
            b.box(x, 1.35, 2.91, 0.87, 0.096, 0.18, gold)
          }),
        )
      action = (u, t) => {
        camera(2.4 - 4 * u, 3.53 - 0.55 * u, 7.51 - 0.5 * u, 0, 1.05, 0)
        greet({
          turn: 0.66 * sin(0.88 * t),
          nod: 0.12 + 0.13 * sin(1.53 * t),
          right: 0.9 + 0.19 * sin(1.8 * t),
        })
      }
    } else if (friends) {
      action = (u, t) => {
        const move = ease((u - 0.03) * 1.54)
        a.position.set(
          3.68 - 2.62 * move,
          0.061 * Math.abs(sin(t * 5.4)) * (1 - move),
          -0.39 + 0.13 * move,
        )
        a.rotation.y = -1.06 + 0.49 * move
        asha({
          walk: 0.44 * sin(t * 5.4) * (1 - move),
          turn: -0.37 * move,
          nod: 0.09 * sin(t * 2),
          wave: move * 1.72,
        })
        greet({
          turn: 0.47,
          wave: ease(u * 4) * (2.29 + 0.34 * sin(t * 7)),
          tilt: 0.11 * sin(2.3 * t),
        })
        camera(1.4 - u * 1.2, 2.62 - 0.6 * u, 6.13 - u * 1.51, 1.1 - u, 1.03, 0)
      }
    } else {
      const extra = put(model((b) => plate(b, 0, 0, 0)))
      action = (u, t) => {
        const set = ease((u - 0.12) / 0.47)
        extra.position.set(1.06, 1.22 - 0.275 * set, 0.44 + 0.117 * set)
        asha({
          nod: 0.26 - 0.28 * ease((u - 0.55) * 3),
          turn: -0.74 * ease((u - 0.6) * 3),
          left: 2.0 - 0.46 * set,
          right: 2.0 - 0.46 * set,
        })
        greet({
          nod: 0.11 + 0.08 * sin(2.71 * t),
          turn: 0.57,
          tilt: 0.095 * sin(1.8 * t),
          right: 0.58 + ease((u - 0.44) * 3) * 0.94,
        })
        const slide = mum ? ease(u) : 1 - ease(u)
        camera(
          1.16 - 0.94 * slide,
          2.69 - 0.5 * slide,
          3.94 + 0.93 * slide,
          0.83 - 0.8 * slide,
          1.16 - 0.1 * slide,
          0,
        )
      }
    }
    const move = action
    action = (u, t) => {
      glow.intensity = 2.1 + 0.12 * sin(t * 11) + 0.09 * sin(t * 15)
      move(u, t)
    }
  }
  return {
    frame(u, t) {
      action(u, t)
      renderer.render(scene, cam)
    },
    close() {
      sun.shadow.dispose()
      dispose(scene)
    },
  }
}
