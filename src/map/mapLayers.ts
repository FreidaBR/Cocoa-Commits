import type { MapItem } from './listings'
import type { Map, GeoJSONSource } from 'maplibre-gl'

import { categories } from '../data/markers'

function pin({ color, glyph }: (typeof categories)[number]) {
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
export function mountLayers(map: Map, show: (ids: string[]) => void) {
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

  // A single source makes cluster counts follow the active layers. The
  // directory can also contain multiple venues at the same locality point.
  for (const category of categories)
    map.addImage('listing-' + category.id, pin(category), { pixelRatio: 2 })
  map.addSource('places', {
    type: 'geojson',
    data: { type: 'FeatureCollection', features: [] },
    cluster: true,
    clusterRadius: 30,
    clusterMaxZoom: 17,
  })
  map.addLayer({
    id: 'place-pins',
    type: 'symbol',
    source: 'places',
    filter: ['!', ['has', 'point_count']],
    layout: {
      'icon-image': ['concat', 'listing-', ['get', 'layer']],
      'icon-anchor': 'bottom',
      'icon-size': ['interpolate', ['linear'], ['zoom'], 9, 0.68, 11, 0.8, 14, 1],
      'icon-allow-overlap': true,
      'icon-ignore-placement': true,
    },
  })
  map.addLayer({
    id: 'place-groups',
    type: 'circle',
    source: 'places',
    filter: ['has', 'point_count'],
    paint: {
      'circle-radius': 14,
      'circle-color': '#315c48',
      'circle-stroke-width': 2.5,
      'circle-stroke-color': '#fff8e7',
      'circle-translate': [0, -13],
    },
  })
  map.addLayer({
    id: 'place-counts',
    type: 'symbol',
    source: 'places',
    filter: ['has', 'point_count'],
    layout: {
      'text-field': ['get', 'point_count_abbreviated'],
      'text-font': ['Noto Sans Bold'],
      'text-size': 14,
      'text-allow-overlap': true,
      'text-ignore-placement': true,
    },
    paint: { 'text-color': '#fff8e7', 'text-translate': [0, -13] },
  })
  const targets = ['place-groups', 'place-pins']
  map.on('click', targets, async (e) => {
    const hit = e.features?.[0]
    if (!hit || hit.geometry.type !== 'Point') return
    const id = hit.properties.id
    if (id) {
      show([id])
      return
    }
    const source = map.getSource('places') as GeoJSONSource
    const index = hit.properties.cluster_id
    try {
      const [leaves, zoom] = await Promise.all([
        source.getClusterLeaves(index, hit.properties.point_count, 0),
        source.getClusterExpansionZoom(index),
      ])
      show(leaves.map((l) => l.properties?.id))
      // Co-located records stay selectable in the panel even at full zoom.
      map.easeTo({
        center: hit.geometry.coordinates as [number, number],
        zoom: Math.min(zoom, 15),
        offset: mapOffset(),
        duration: 650,
      })
    } catch {
      // Filters may replace the source while the worker resolves a cluster.
      if (map.getSource('places')) map.easeTo({ center: e.lngLat, zoom: map.getZoom() + 1 })
    }
  })
  map.on('mouseenter', targets, () => (map.getCanvas().style.cursor = 'pointer'))
  map.on('mouseleave', targets, () => (map.getCanvas().style.cursor = ''))
}

export const mapOffset = (): [number, number] =>
  innerWidth > 740 ? [165, 15] : [0, Math.min(145, innerHeight * 0.18)]

export function updatePins(map: Map, pins: MapItem[]) {
  const source = map.getSource('places') as GeoJSONSource | undefined
  source?.setData({
    type: 'FeatureCollection',
    features: pins.map(({ id, point, layer }) => ({
      type: 'Feature',
      properties: { id, layer },
      geometry: { type: 'Point', coordinates: point },
    })),
  })
}
