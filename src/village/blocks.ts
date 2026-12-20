import * as T from 'three'
export const snow = 0xfffdf5,
  ice = 0xc1dfed,
  cream = 0xffe4af,
  pine = 0x216044,
  leaf = 0x36875a,
  mint = 0x65ad74,
  red = 0xca3540,
  berry = 0x8b2335,
  gold = 0xffb530,
  lamp = 0xffdd78,
  oak = 0x965132,
  bark = 0x5c352a,
  ink = 0x382730
export const signs = [-1, 1]
export const pi = Math.PI
export function random(seed: number) {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
}
export function dispose(group: T.Object3D) {
  const materials = new Set<T.Material>(),
    geometries = new Set<T.BufferGeometry>()
  group.traverse((obj) => {
    if (obj instanceof T.Mesh || obj instanceof T.Points) {
      geometries.add(obj.geometry)
      for (const m of [obj.material].flat()) materials.add(m)
      if (obj instanceof T.InstancedMesh) obj.dispose()
    }
  })
  geometries.forEach((g) => g.dispose())
  materials.forEach((m) => m.dispose())
}
type Piece = { matrix: T.Matrix4; color: number }
// Batch solid, glowing and twinkling blocks separately. Dimensions use metres, Y up.
export class Blocks {
  private batches: Piece[][] = [[], [], []]
  private base = new T.Matrix4()
  private temp = new T.Matrix4()
  private rotation = new T.Euler()
  box = (
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: number,
    glow = 0,
    rz = 0,
    rx = 0,
    ry = 0,
  ) => {
    const m = this.temp.makeRotationFromEuler(this.rotation.set(rx, ry, rz, 'YXZ'))
    m.scale(new T.Vector3(w, h, d)).setPosition(x, y, z)
    this.batches[glow].push({ matrix: m.clone().premultiply(this.base), color })
  }
  at(x: number, y: number, z: number, angle: number, draw: () => void, scale = 1) {
    const old = this.base
    this.base = old.clone().multiply(
      new T.Matrix4()
        .makeRotationY(angle)
        .setPosition(x, y, z)
        .scale(new T.Vector3(scale, scale, scale)),
    )
    draw()
    this.base = old
  }
  build() {
    const group = new T.Group()
    const cube = new T.BoxGeometry()
    this.batches.forEach((pieces, i) => {
      if (!pieces.length) return
      const mat = i === 0 ? new T.MeshLambertMaterial() : new T.MeshBasicMaterial()
      const mesh = new T.InstancedMesh(cube, mat, pieces.length)
      const color = new T.Color()
      pieces.forEach(({ matrix, color: hex }, j) => {
        mesh.setMatrixAt(j, matrix)
        mesh.setColorAt(j, color.setHex(hex))
      })
      mesh.castShadow = mesh.receiveShadow = i === 0
      if (i === 2) mesh.name = 'twinkle'
      group.add(mesh)
    })
    this.batches = [[], [], []]
    return group
  }
}
export function model(draw: (a: Blocks) => void) {
  const a = new Blocks()
  draw(a)
  return a.build()
}
export function hitTarget(
  label: string,
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  angle = 0,
) {
  const mesh = new T.Mesh(new T.BoxGeometry(w, h, d), new T.MeshBasicMaterial({ visible: false }))
  mesh.name = label
  mesh.position.set(x, y, z)
  mesh.rotation.y = angle
  mesh.updateMatrixWorld()
  return mesh
}
