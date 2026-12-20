import { useEffect, useRef, useState } from 'react'
import * as T from 'three'
import { ChevronLeft, ChevronRight, RotateCcw } from 'lucide-react'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { viewport } from './viewport'
import { interior } from './interiors'
import type { Feature } from '../data/places'

export default function RoomScene({
  id,
  selection,
  choose,
}: {
  id: Feature
  selection: number
  choose: (n: number) => void
}) {
  const ref = useRef<HTMLDivElement>(null),
    [error, hide] = useState(false)
  const turn = useRef<(step: number) => void>(() => {})
  const pick = useRef(choose),
    current = useRef(selection)
  pick.current = choose
  current.current = selection
  useEffect(() => {
    const host = ref.current!
    let stage: ReturnType<typeof viewport>
    try {
      stage = viewport(host, true)
    } catch {
      hide(true)
      return
    }
    const { scene, camera, canvas, run, reduce, point } = stage
    scene.background = new T.Color(0xffedc9)
    const { group, animate } = interior(id)
    scene.add(group)
    const controls = new OrbitControls(camera, canvas)
    controls.enableDamping = true
    controls.enablePan = false
    controls.enableZoom = false
    controls.minAzimuthAngle = -0.48
    controls.maxAzimuthAngle = 0.48
    controls.minPolarAngle = 1.07
    controls.maxPolarAngle = 1.53
    const aim = new T.Vector3(0, id === 'voice' ? 2.53 : id === 'advent' ? 3.15 : 2.38, 0)
    const start = new T.Vector3(
      id === 'voice' ? 0 : 1.07,
      id === 'table' ? 5.61 : 4.63,
      id === 'voice' ? 7.57 : 9.39,
    )
    function center() {
      controls.target.copy(aim)
      camera.position.copy(start)
      camera.fov = Math.max(
        id === 'advent' ? 44 : 38,
        Math.min(66, (id === 'advent' ? 55 : 50) / Math.sqrt(camera.aspect)),
      )
      camera.updateProjectionMatrix()
      controls.update()
    }
    center()
    turn.current = (step: number) => {
      if (!step) {
        center()
        return
      }
      const phase = T.MathUtils.clamp(controls.getAzimuthalAngle() + step * 0.28, -0.47, 0.47)
      const r = Math.hypot(camera.position.x - controls.target.x, camera.position.z - controls.target.z)
      camera.position.x = controls.target.x + r * Math.sin(phase)
      camera.position.z = controls.target.z + r * Math.cos(phase)
      controls.update()
    }
    let ratio = 0,
      dx = 0,
      dy = 0
    canvas.onpointerdown = (e) => {
      dx = e.clientX
      dy = e.clientY
    }
    canvas.onpointerup = (e) => {
      if (Math.hypot(e.clientX - dx, e.clientY - dy) > 5) return
      const p = point(e).ray.intersectPlane(new T.Plane(new T.Vector3(0, 0, 1), 0), new T.Vector3())
      if (id === 'arcade' && p) pick.current(Math.max(0, Math.min(2, Math.round(p.x / 3) + 1)))
      else turn.current(camera.position.x > 0 ? -1 : 1)
    }
    run((t, dt) => {
      if (ratio !== camera.aspect) {
        ratio = camera.aspect
        center()
      }
      if (id === 'arcade') {
        const target = (current.current - 1) * 2.15

        const offset = (target - controls.target.x) * (reduce.matches ? 1 : 1 - Math.exp(-dt * 5))
        controls.target.x += offset
        camera.position.x += offset
      }
      controls.update()
      animate(t)
    })
    return () => {
      controls.dispose()
      stage.destroy()
    }
  }, [id])
  if (error) return null
  return (
    <div className="stage">
      <div ref={ref} className="view" aria-hidden />
      <div className="orbit">
        <button aria-label="Look left" onClick={() => turn.current(-1)}>
          <ChevronLeft />
        </button>
        <button aria-label="Reset room view" onClick={() => turn.current(0)}>
          <RotateCcw />
        </button>
        <button aria-label="Look right" onClick={() => turn.current(1)}>
          <ChevronRight />
        </button>
      </div>
    </div>
  )
}
