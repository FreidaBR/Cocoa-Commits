import type { Map } from 'maplibre-gl'
import { areas } from './areas'
import { demos } from '../data/markers'

function pin({ color, glyph }: (typeof demos)[number]) {
  const c = document.createElement('canvas')
  c.width = 72
  c.height = 92
  const ctx = c.getContext('2d')!
  for (const [i, fill] of ['#56382c', '#fff8e7', color].entries()) {
    ctx.fillStyle = fill
    const k = i * 4
    ctx.fillRect(k, 10 + k, 72 - 2 * k, 52 - 2 * k)
    ctx.fillRect(k + 10, k, 52 - 2 * k, 72 - 2 * k)
    for (let j = 0; j < 4 - i; j++) ctx.fillRect(16 + k + j * 5, 67 + j * 5, 40 - 2 * k - 10 * j, 6)
  }
  ctx.fillStyle = '#fff7cd'
  glyph.forEach((line, j) =>
    Array.from(line).forEach((s, i) => {
      if (s === 'x') ctx.fillRect(16 + i * 8, 16 + j * 8, 8, 8)
    }),
  )
  return ctx.getImageData(0, 0, 72, 92)
}
export function mountLayers(map: Map, show: (i: number) => void, active: boolean[]) {
  for (const layer of map.getStyle().layers) {
    if (layer.type === 'fill' && layer['source-layer'] === 'water')
      map.setPaintProperty(layer.id, 'fill-color', '#a2d6e4')
    if (layer.type === 'fill' && layer['source-layer'] === 'park')
      map.setPaintProperty(layer.id, 'fill-color', '#b3d7b2')
    if (layer.type === 'fill-extrusion' && layer['source-layer'] === 'building') {
      map.setPaintProperty(layer.id, 'fill-extrusion-color', [
        'interpolate',
        ['linear'],
        ['coalesce', ['get', 'render_height'], 0],
        0,
        '#eadcc5',
        15,
        '#ecc296',
        45,
        '#bc7258',
      ])
    }
  }
  demos.forEach((m, i) => {
    const id = 'demo-' + m.id
    map.addImage(id, pin(m), { pixelRatio: 2 })
    map.addSource(id, {
      type: 'geojson',
      data: {
        type: 'Feature',
        properties: { demo: true },
        geometry: { type: 'Point', coordinates: areas[m.area] },
      },
    })
    map.addLayer({
      id,
      type: 'symbol',
      source: id,
      maxzoom: 14,
      layout: {
        'icon-image': id,
        'icon-anchor': 'bottom',
        'icon-allow-overlap': true,
        visibility: active[i] ? 'visible' : 'none',
      },
    })
    map.on('click', id, () => show(i))
    map.on('mouseenter', id, () => (map.getCanvas().style.cursor = 'pointer'))
    map.on('mouseleave', id, () => (map.getCanvas().style.cursor = ''))
  })
}
