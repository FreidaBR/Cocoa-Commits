import * as T from 'three'
import { dispose, random } from './blocks'
export function viewport(host: HTMLElement, inside = false) {
  const renderer = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' })
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(39, 1, 0.2, 175)
  const canvas = renderer.domElement
  host.append(canvas)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFShadowMap
  const light = new T.DirectionalLight(0xffeed4, 1.98)
  const fill = new T.HemisphereLight(0xf3f9ff, 0xe1d6eb, 1.88)
  light.castShadow = true
  light.shadow.mapSize.setScalar(inside ? 1024 : 2048)
  light.shadow.normalBias = 0.027
  light.shadow.bias = -0.00022
  const r = inside ? 11 : 33
  Object.assign(light.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: 115 })
  light.shadow.camera.updateProjectionMatrix()
  light.position.set(inside ? 6 : -21, inside ? 15 : 36, inside ? 12 : 21)
  scene.add(light, light.target, fill)
  const clock = new T.Timer()
  clock.connect(document)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)')
  const onResize = () => {
    const { clientWidth: w, clientHeight: h } = host
    if (!w || !h) return
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6, Math.sqrt(2050000 / (w * h))))
    renderer.setSize(w, h, false)
  }
  const resize = new ResizeObserver(onResize)
  resize.observe(host)
  onResize()
  const ray = new T.Raycaster(),
    p = new T.Vector2()
  function point(e: PointerEvent | MouseEvent) {
    const bounds = canvas.getBoundingClientRect()
    p.set(
      ((e.clientX - bounds.left) / bounds.width) * 2 - 1,
      1 - ((e.clientY - bounds.top) / bounds.height) * 2,
    )
    ray.setFromCamera(p, camera)
    return ray
  }
  function run(frame: (t: number, dt: number) => void) {
    const twinkling: T.MeshBasicMaterial[] = []
    scene.traverse((o) => {
      if (o.name === 'twinkle' && o instanceof T.Mesh) twinkling.push(o.material)
    })
    let last = -100,
      shadowTime = -500
    renderer.shadowMap.autoUpdate = false
    renderer.setAnimationLoop((now) => {
      if (document.hidden || now - last < 1000 / 55) return
      last = now
      clock.update(now)
      const dt = Math.min(0.18, clock.getDelta()),
        t = reduce.matches ? 0 : clock.getElapsed()
      for (const m of twinkling) m.color.setScalar(0.9 + 0.23 * Math.sin(t * 3))
      frame(t, dt)
      // Update moving shadows at a lower cadence than the camera.
      if (now - shadowTime > 120) {
        renderer.shadowMap.needsUpdate = true
        shadowTime = now
      }
      renderer.render(scene, camera)
    })
  }
  function destroy() {
    renderer.setAnimationLoop(null)
    resize.disconnect()
    clock.dispose()
    if (scene.background instanceof T.Texture) scene.background.dispose()
    light.shadow.dispose()
    dispose(scene)
    renderer.dispose()
    renderer.forceContextLoss()
    canvas.remove()
  }
  return { scene, camera, light, fill, canvas, point, run, destroy, reduce }
}
export function flakes(scene: T.Scene) {
  const rng = random(3492),
    count = 1350,
    coords = new Float32Array(count * 3)
  for (let i = 0; i < count; i++) {
    coords[i * 3] = rng() * 60 - 30
    coords[i * 3 + 1] = rng() * 28
    coords[i * 3 + 2] = rng() * 70 - 25
  }
  const g = new T.BufferGeometry(),
    position = new T.BufferAttribute(coords, 3)
  g.setAttribute('position', position)
  const points = new T.Points(
    g,
    new T.PointsMaterial({
      color: 0xffffff,
      size: 0.091,
      transparent: true,
      opacity: 0.91,
      depthWrite: false,
    }),
  )
  points.frustumCulled = false
  scene.add(points)
  return (t: number, dt: number) => {
    if (!t) return
    for (let i = 0; i < count; i++) {
      coords[3 * i + 1] -= dt * (0.55 + (i % 7) * 0.18)
      if (coords[3 * i + 1] < 0) coords[3 * i + 1] += 28
    }
    points.position.x = Math.sin(t * 0.52) * 0.7
    position.needsUpdate = true
  }
}
