import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { Plus, Minus, RotateCcw, Shirt, Map, Sun, Sunset, BookOpen } from 'lucide-react'
import { places } from '../data/places'
import { street, town, plan } from './land'
import { dispose, pi, pine, red } from './blocks'
import { horizon } from './sky'
import { flakes, viewport } from './viewport'
import './village.css'

type Props = {
  home: boolean
  outfit: number
  setOutfit: (c: number) => void
  open: () => void
  fallback: () => void
}
const coats = [
  ['Pine', pine],
  ['Cranberry', red],
  ['Honey', 0xe39827],
  ['Lake', 0x2a7ea7],
] as const

export default function Village(props: Props) {
  const host = useRef<HTMLDivElement>(null),
    labels = useRef<HTMLDivElement>(null)
  const [custom, customize] = useState(false),
    [evening, setEvening] = useState(false)
  const action = useRef<(i: number) => void>(() => {}),
    values = useRef({ ...props, evening })
  values.current = { ...props, evening }
  useEffect(() => {
    const el = host.current!
    let v: ReturnType<typeof viewport>
    try {
      v = viewport(el)
    } catch {
      values.current.fallback()
      return
    }
    const { scene, camera, canvas, light, fill, point, reduce } = v
    const ctrl = new OrbitControls(camera, canvas)
    ctrl.enableDamping = true
    ctrl.screenSpacePanning = false
    ctrl.maxPolarAngle = 1.25
    ctrl.minPolarAngle = 0.25
    ctrl.minDistance = 10
    ctrl.maxDistance = 132
    ctrl.maxTargetRadius = 17
    const sky = horizon(),
      stars = horizon(true)
    scene.background = sky
    const fog = new T.Fog(0xfff3dd, 31, 85)
    scene.fog = fog
    const village = town()
    scene.add(village.root)
    let streetView: ReturnType<typeof street> | undefined
    let aspect = 0,
      progress = values.current.home ? 0 : 1,
      choice = -1,
      hover = -1
    const signs = Array.from(labels.current!.querySelectorAll('button'))
    const falling = flakes(scene)
    const mid = new T.Vector3(0, 3.75, 0)
    function overview() {
      const k = Math.max(1, Math.min(2.22, 0.95 / camera.aspect))
      return new T.Vector3(4.1, 38 * k, 40 * k)
    }
    const start = new T.Vector3(),
      aim = new T.Vector3()
    function syncSize() {
      aspect = camera.aspect
      if (progress < 1) {
        if (streetView) {
          scene.remove(streetView.group)
          dispose(streetView.group)
        }
        streetView = street(aspect)
        scene.add(streetView.group)
        start.set(0, aspect < 1.1 ? 2.65 : 3.35, 46)
        aim.set(0, aspect < 1.1 ? 10.25 : 8.97, 0)
      } else {
        camera.position.copy(overview())
        ctrl.target.copy(mid)
        camera.lookAt(mid)
        ctrl.update()
      }
    }
    function releaseStreet() {
      if (streetView) {
        scene.remove(streetView.group)
        dispose(streetView.group)
        streetView = undefined
      }
    }
    ctrl.enabled = !values.current.home
    syncSize()
    let delay = 0
    const target = new T.Vector3(),
      eye = new T.Vector3()
    action.current = (id: number) => {
      if (choice >= 0 || progress < 1) return
      if (id === -3) {
        camera.position.copy(overview())
        ctrl.target.copy(mid)
        ctrl.update()
      } else if (id < 0) {
        camera.position
          .sub(ctrl.target)
          .multiplyScalar(id === -1 ? 0.8 : 1.25)
          .add(ctrl.target)
      } else {
        choice = id
        ctrl.enabled = false
        const [x, z, angle] = plan[places[id].id]
        target.set(x, 2.85, z)
        eye.set(x + Math.sin(angle) * 10, 5.5, z + Math.cos(angle) * 10)
        el.classList.add('leaving')
      }
    }
    function pick(e: PointerEvent) {
      const hit = point(e).intersectObjects(village.hits, false)[0]
      return hit ? village.hits.indexOf(hit.object as T.Mesh) : -1
    }
    let downX = 0,
      downY = 0,
      pressed = false
    canvas.onpointerdown = (e) => {
      downX = e.clientX
      downY = e.clientY
      pressed = e.isPrimary && e.button === 0
    }
    canvas.onpointermove = (e) => {
      if (!ctrl.enabled || e.pointerType === 'touch') return
      hover = pick(e)
      canvas.style.cursor = hover >= 0 ? 'pointer' : 'grab'
    }
    canvas.onpointerleave = () => {
      hover = -1
    }
    canvas.onpointerup = (e) => {
      if (!pressed || !ctrl.enabled || Math.hypot(e.clientX - downX, e.clientY - downY) > 6) return
      pressed = false
      const id = pick(e)
      if (id >= 0) {
        action.current(id)
        return
      }
      const goal = point(e).ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), new T.Vector3())
      if (goal && Math.hypot(goal.x, goal.z) > 3.5 && Math.abs(goal.x) < 7.8 && Math.abs(goal.z) < 9)
        village.playerGoal.copy(goal)
    }
    const walk = (e: KeyboardEvent) => {
      if (!ctrl.enabled || document.querySelector('dialog[open]') || e.altKey || e.metaKey || e.ctrlKey)
        return
      const key = e.key.toLowerCase(),
        index = ['w', 'a', 's', 'd'].indexOf(key)
      if (index < 0) return
      const step = new T.Vector3([0, -1, 0, 1][index], 0, [-1, 0, 1, 0][index]).applyAxisAngle(
        new T.Vector3(0, 1, 0),
        ctrl.getAzimuthalAngle(),
      )
      const goal = village.playerGoal.clone().addScaledVector(step, 0.75)
      if (goal.length() > 3.5 && Math.abs(goal.x) < 7.8 && Math.abs(goal.z) < 9)
        village.playerGoal.copy(goal)
    }
    window.addEventListener('keydown', walk)
    const lost = () => values.current.fallback()
    canvas.addEventListener('webglcontextlost', lost)
    let glow = 0
    v.run((t, dt) => {
      const { home, evening, outfit } = values.current
      if (home && progress !== 0) {
        progress = 0
        choice = -1
        delay = 0
        hover = -1
        ctrl.enabled = false
        el.classList.remove('leaving')
        syncSize()
      } else if (aspect !== camera.aspect) syncSize()
      if (!home) progress = Math.min(1, progress + (reduce.matches ? 1 : dt / 1.48))
      if (progress < 1) {
        const f = progress * progress * (3 - 2 * progress)
        camera.position.lerpVectors(start, overview(), f)
        camera.position.z -= Math.sin(progress * pi) * 9
        camera.position.y += Math.sin(progress * pi) * 3
        ctrl.target.lerpVectors(aim, mid, f)
        camera.lookAt(ctrl.target)
        streetView?.tick(t)
        if (streetView) streetView.group.visible = progress < 0.62
      } else if (streetView) {
        releaseStreet()
        camera.position.copy(overview())
        ctrl.target.copy(mid)
        ctrl.enabled = true
      }
      if (choice >= 0) {
        delay += dt
        const amount = 1 - Math.exp(-dt * 5)
        camera.position.lerp(eye, amount)
        ctrl.target.lerp(target, amount)
        camera.lookAt(ctrl.target)
        if (delay > 0.75 || reduce.matches) location.hash = places[choice].id
      } else if (ctrl.enabled) ctrl.update()
      const f = progress
      fog.near = 26 + f * 99
      fog.far = 68 + f * 142
      light.position.z = 21 + 21 * (1 - f)
      light.target.position.z = 21 * (1 - f)
      glow += ((evening && !home ? 1 : 0) - glow) * Math.min(1, dt * 4)
      scene.background = glow > 0.55 ? stars : sky
      light.color.set(0xffeed4).lerp(new T.Color(0xffad64), glow)
      fill.intensity = 1.88 - glow * 1.02
      light.intensity = 1.98 - glow * 1.4
      fill.color.set(0xf3f9ff).lerp(new T.Color(0x97b6ec), glow)
      fog.color.set(0xfff3dd).lerp(new T.Color(0x405876), glow)
      light.position.y = 36 - 18 * glow
      camera.updateMatrixWorld()
      falling(t, dt)
      village.tick(t, dt, outfit)
      if (progress === 1)
        signs.forEach((sign, i) => {
          const [x, z] = plan[places[i].id]
          const p = new T.Vector3(x, [9.2, 13.8, 7.2, 7.2, 9.2, 11.8, 8.6, 12.8][i], z).project(camera)
          sign.classList.toggle('hot', hover === i)
          sign.hidden = choice >= 0 || p.z > 1 || Math.abs(p.x) > 0.946 || Math.abs(p.y) > 0.91
          sign.style.setProperty(
            '--shift',
            Math.max(
              100 - (innerWidth * (p.x + 1)) / 2,
              Math.min(0, (innerWidth * (1 - p.x)) / 2 - 100),
            ) + 'px',
          )
          sign.style.left = 50 + p.x * 50 + '%'
          const top = (0.5 - p.y * 0.5) * innerHeight
          sign.style.top = Math.max(114, top) + 'px'
          sign.classList.toggle('near-top', top < 155)
        })
      labels.current!.hidden = progress < 1 || choice >= 0
    })
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      window.removeEventListener('keydown', walk)
      ctrl.dispose()
      village.hits.forEach(dispose)
      ;(scene.background === sky ? stars : sky).dispose()
      v.destroy()
    }
  }, [])
  return (
    <>
      <div className={'land ' + (props.home ? 'opening' : '')} ref={host} aria-hidden />
      <div className="signs" ref={labels} hidden>
        {places.map((p, i) => (
          <button
            className="sign"
            key={p.id}
            aria-label={p.building + ' — ' + p.title}
            onClick={() => action.current(i)}
          >
            <p.icon />
            <span>{p.building}</span>
          </button>
        ))}
      </div>
      {!props.home && (
        <div className="tools">
          <div className="village-intro">
            <h1>Christmas Village</h1>
            <span>Choose a building or tap a path to walk</span>
          </div>
          <div className="camera">
            <button className="square" title="Zoom in" onClick={() => action.current(-1)}>
              <Plus />
            </button>
            <button className="square" title="Zoom out" onClick={() => action.current(-2)}>
              <Minus />
            </button>
            <button className="square" title="Reset camera" onClick={() => action.current(-3)}>
              <RotateCcw />
            </button>
            <button
              className="square"
              title="Toggle day and night"
              aria-pressed={evening}
              onClick={() => setEvening(!evening)}
            >
              {evening ? <Sun /> : <Sunset />}
            </button>
          </div>
          <div className="dock">
            <button onClick={props.open}>
              <BookOpen />
              Guide
            </button>
            <button aria-expanded={custom} onClick={() => customize(!custom)}>
              <Shirt />
              Outfit
            </button>
            <a href="#map">
              <Map />
              City map
            </a>
          </div>
          {custom && (
            <div className="outfit">
              <b>Choose your coat</b>
              <div>
                {coats.map(([name, color]) => (
                  <button
                    key={name}
                    title={name}
                    aria-pressed={color === props.outfit}
                    style={{ background: '#' + color.toString(16) }}
                    onClick={() => props.setOutfit(color)}
                  />
                ))}
              </div>
              <small>Walk with WASD or tap the square.</small>
            </div>
          )}
        </div>
      )}
    </>
  )
}
