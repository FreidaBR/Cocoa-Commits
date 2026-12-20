import { areas } from './areas'
import { popular } from '../data/markers'

// Fallback only. A small equirectangular plot of actual OSM label points.
// It carries no synthetic streets, land use, buildings or event markers.
export default function Localities({ name }: { name: string }) {
  const selected = Object.hasOwn(areas, name) ? name : 'Bengaluru'
  const labels = [
    ...new Set([selected, 'Bengaluru', 'Yelahanka', ...popular.filter((n) => Object.hasOwn(areas, n))]),
  ]
  const project = ([lon, lat]: number[]) => [(lon - 77.38) * 975, (13.16 - lat) * 1000]
  const occupied: number[][] = []
  return (
    <div className="localities">
      <strong>Locality index · Offline</strong>
      <svg
        viewBox="-35 0 510 365"
        role="img"
        aria-label="Bengaluru locality label positions from OpenStreetMap"
      >
        {Object.values(areas).map((ll, i) => {
          const [x, y] = project(ll)
          return <circle key={i} cx={x} cy={y} r="1.8" fill="#89a9a4" />
        })}
        {labels.map((n) => {
          const [x, y] = project(areas[n])
          const half = 4.4 * n.length
          const tx = Math.min(470 - half, Math.max(half - 30, x))
          const ty = y < 27 ? y + 22 : y - 10
          if (occupied.some(([px, py, r]) => Math.abs(tx-px) < half+r+6 && Math.abs(ty-py) < 23))
            return null
          occupied.push([tx, ty, half])
          return (
            <g key={n} fill={n === selected ? '#a63d40' : '#315c48'}>
              <circle r={n === selected ? 7 : 4} cx={x} cy={y} />
              <text
                x={tx}
                y={ty}
                stroke="#e3eff2"
                strokeWidth="4"
                paintOrder="stroke"
                textAnchor="middle"
                fontSize="15"
              >
                {n}
              </text>
            </g>
          )
        })}
      </svg>
      <small>
        Place labels © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>{' '}
        · ODbL
      </small>
    </div>
  )
}
