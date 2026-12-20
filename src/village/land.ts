import * as T from 'three'
import { model, hitTarget, random, signs, pi, snow, red, gold, pine, leaf, berry } from './blocks'
import { person, dog } from './actors'
import { fir, bench, post, snowman, fence, gift } from './details'
import { house } from './buildings'
import { places } from '../data/places'
// Positions and headings in the fictional world only, indexed by place ID.
export const plan = {
  table: [-14, -9, 0.52],
  church: [-5, -12, 0.17],
  paws: [-14, 0.8, 1.1],
  cafe: [13, 1.4, -1.03],
  arcade: [-10.8, 10, 0.46],
  advent: [5, -12, -0.16],
  voice: [11, 10, -0.5],
  safety: [14, -9, -0.49],
}
export function town() {
  const root = new T.Group()
  const hits: T.Mesh[] = []
  const buildings = places.map((p) => {
    const [x, z, angle] = plan[p.id]
    const building = model((a) => house(a, p.id))
    building.position.set(x, 0, z)
    building.rotation.y = angle
    root.add(building)
    hits.push(hitTarget(p.id, x, 3.3, z, 7.2, 6.6, 5.8, angle))
    return building
  })
  const ground = model((a) => {
    const rng = random(753)
    const b = a.box
    b(0, -0.36, 0, 139, 0.62, 137, 0xe7f1fb)
    // Inlaid paths and square, with a mix of flagstones showing through the snow.
    for (let j = -17; j < 36; j++)
      for (let i = -19; i <= 19; i++) {
        const x = i + (j % 2) * 0.5,
          z = j,
          rad = Math.hypot(x, z)
        if (
          !(
            rad < 7.4 ||
            Math.abs(x) < 2.9 ||
            (Math.abs(z) < 1.8 && Math.abs(x) < 14) ||
            (Math.abs(Math.abs(x) - 5.8) < 1.7 && Math.abs(z) < 13) ||
            (Math.abs(z + 6.2) < 1.4 && Math.abs(x) < 16)
          )
        )
          continue
        const hue = rng()
        b(
          x,
          -0.048,
          z,
          0.98,
          0.094,
          0.977,
          hue < 0.1 ? 0xfffbf3 : hue < 0.34 ? 0xe9d5c1 : hue < 0.68 ? 0xd6c4b1 : 0xcab7ac,
        )
        if (hue > 0.6) b(x + 0.13, 0.005, z + 0.31, 0.61, 0.012, 0.11, 0xf7f5ef)
      }
    for (let i = 0; i < 24; i++)
      a.at(0, 0, 0, (i * pi) / 12, () => b(0, 0.095, 3.17, 0.825, 0.25, 0.43, 0xb08967))
    fir(a, 0, 0, 10.6, true)
    for (const x of signs)
      for (const z of signs) {
        post(a, x * 4.19, z * 4.2, 0.83)
        bench(a, x * 3.27, z * 5.67, Math.atan2(-x, -z))
        fir(a, x * 9.14, z * 4.9, 3.6)
        post(a, 9.6 * x, 2.43 * z, 0.75)
        fence(a, x * 7.8, 6 * z, 6, x > 0 ? 0 : pi)
      }
    snowman(a, -3.68, 7.65)
    for (let j = 0; j < 85; j++) {
      const angle = rng() * 2 * pi,
        radius = 19.8 + rng() * 18
      const x = radius * Math.cos(angle),
        z = radius * Math.sin(angle)
      if (Math.abs(x) < 8 && z > 0) continue
      // Shorter outer trees keep the entrances visible from above.
      fir(a, x, z, (z > 8 ? 2.35 : 3.6) + rng() * (z > 8 ? 2.1 : 4.5))
    }
    for (let j = 0; j < 165; j++) {
      const x = rng() * 41 - 20,
        z = rng() * 37 - 17
      if (Math.abs(x) < 3 || Math.hypot(x, z) < 8) continue
      b(x, 0, z, 0.5 + rng(), rng() * 0.21 + 0.11, 0.83, snow)
    }
  })
  root.add(ground)
  const walkers = [person(0x2b706e, red), dog(), person(0xed9544, pine), dog(), person(berry, gold)]
  root.add(...walkers)
  const player = person(),
    pet = dog()
  root.add(player, pet)
  player.position.set(1, 0, 8)
  pet.position.set(2, 0, 8)
  const playerGoal = player.position.clone()
  let walkerColor = pine
  function outfit(color: number) {
    const replace = person(color, red)
    const prev = new T.Group()
    prev.add(...player.children.slice())
    prev.traverse((o) => {
      if (o instanceof T.InstancedMesh) {
        o.geometry.dispose()
        o.material.dispose()
        o.dispose()
      }
    })
    player.add(...replace.children.slice())
    walkerColor = color
  }
  function tick(t: number, dt: number, coat: number) {
    if (coat !== walkerColor) outfit(coat)
    walkers.forEach((walker, i) => {
      const u = t * 0.32 + i * 2
      const x = i < 2 ? Math.cos(u) * 4.7 : i < 4 ? 5.76 : -5.65
      const z = i < 2 ? Math.sin(u) * 4.7 : Math.sin(u) * 6
      walker.position.set(x, 0.052 + Math.abs(Math.sin(t * 6 + i)) * 0.1, z)
      walker.rotation.y = i < 2 ? -u : Math.cos(u) > 0 ? 0 : pi
      if (i === 1 || i === 3) walker.getObjectByName('tail')!.rotation.y = Math.sin(7 * t) * 0.62
    })
    const v = playerGoal.clone().sub(player.position)
    v.y = 0
    const radius = Math.hypot(player.position.x, player.position.z)
    // Follow a tangent when the shortest walk would cut through the tree.
    if (radius < 3.92 && player.position.x * v.x + player.position.z * v.z < 0 && v.length() > 1) {
      const side = player.position.x * v.z - player.position.z * v.x >= 0 ? 1 : -1
      v.set(-side * player.position.z, 0, side * player.position.x)
    }
    const speed = Math.min(v.length(), dt * 4.8)
    if (speed > 0.001) {
      player.rotation.y = Math.atan2(v.x, v.z)
      player.position.addScaledVector(v.normalize(), speed)
      player.position.y = 0.13 * Math.abs(Math.cos(t * 9))
    } else player.position.y = 0.022 * Math.sin(t * 2) + 0.03
    pet.position.lerp(player.position.clone().add(new T.Vector3(1.13, 0, 0.2)), Math.min(dt * 4, 1))
    pet.rotation.y = player.rotation.y
    pet.getObjectByName('tail')!.rotation.y = Math.sin(t * 7) * 0.75
  }
  return { root, buildings, hits, tick, playerGoal }
}

// Street outside the square. Only mounted during the opening shot.
export function street(aspect: number) {
  const group = new T.Group()
  const slim = aspect < 1.1
  const span = slim ? Math.max(3.8, aspect * 7.8) : aspect * 6.48
  const k = slim ? Math.min(0.74, aspect * 0.99) : 1
  const set = model((a) => {
    const b = a.box,
      rng = random(401)
    a.at(-span, 0, 27, 0.22, () => house(a, 'table'), k * 1.09)
    fir(a, span * 0.89, 27.4, 9.6 * k, true)
    snowman(a, span * 0.76, 29.8)
    for (const s of signs) {
      // Frame the road into the square with shops, lamps, sugar pines and drifts.
      fir(a, span * s * 1.27, 29, 6.25 * k)
      post(a, span * s * 0.695, 26.9, 1.13 * k)
      post(a, span * s * 0.52, 22, 0.9 * k)
      a.at(s * span * 0.73, 0, 19.2, -s * 0.36, () => house(a, s === 1 ? 'cafe' : 'voice'), k * 0.82)
      fence(a, span * s * 0.67, 30, 11, s < 0 ? pi : 0)
      fir(a, s * span * 0.46, 16, 4.8 * k)
      for (let i = 0; i < 14; i++) {
        const x = s * (rng() * 7 + 2.69)
        b(x, 0.035, 15 + rng() * 17, 1.5, rng() * 0.38, 0.79, snow)
      }
    }
    for (let j = 0; j < 8; j++)
      for (const s of signs) {
        b(s * 0.24, 0.021, 29.9 + j * 0.61 + s * 0.22, 0.16, 0.02, 0.26, 0x9d856e)
      }
    gift(a, span * 0.64, 0.02, 30.55, 0.82, red)
    gift(a, span * 0.64 + 0.69, 0.02, 30.56, 0.58, leaf)
  })
  const kid = person(),
    pup = dog()
  kid.position.set(-0.54, 0, 29)
  pup.position.set(0.74, 0, 29.13)
  kid.rotation.y = pi - 0.14
  pup.rotation.y = pi + 0.23
  kid.scale.setScalar(1.09)
  pup.scale.setScalar(1.06)
  group.add(set, kid, pup)
  function tick(t: number) {
    kid.position.y = 0.05 + 0.027 * Math.sin(t * 2.7)
    pup.position.y = 0.055 + 0.042 * Math.sin(t * 3.4)
    pup.rotation.y = pi + Math.sin(t * 0.91) * 0.32
    pup.getObjectByName('tail')!.rotation.y = Math.sin(t * 7) * 0.82
  }
  return { group, tick }
}
