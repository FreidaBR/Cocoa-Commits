import { areas } from './areas'
export function distance(a: string, b: string) {
  if (!a || !b || !areas[a] || !areas[b]) return null
  const [x, y] = areas[a],
    [lon, lat] = areas[b]
  const k = Math.PI / 180
  return (
    Math.round(
      127420 *
        Math.asin(
          Math.sqrt(
            Math.sin(((lat - y) * k) / 2) ** 2 +
              Math.cos(y * k) * Math.cos(lat * k) * Math.sin(((lon - x) * k) / 2) ** 2,
          ),
        ),
    ) / 10
  )
}
