import type { State } from '../api/contracts'
import { areas } from './areas'
import { categories } from '../data/markers'
import { directory } from './mapDirectory'

export type Layer = (typeof categories)[number]['id']
export interface MapItem {
  id: string
  layer: Layer
  point: [number, number]
  title: string
  area: string
  note: string
  href: string
  source?: string
}

// The directory is read-only. Only records returned by the API can take bookings or pledges.
export function listings({ events, resources }: Pick<State, 'events' | 'resources'>) {
  const pins: MapItem[] = [...directory]
  for (const e of events) {
    if (!e.active || e.venue !== 'Public') continue
    pins.push({
      id: e.id,
      layer: e.church ? 'churches' : e.kind === 'Community' ? 'community' : 'celebrations',
      point: e.point || areas[e.area],
      title: e.title,
      area: e.area,
      note: e.point ? 'Organizer pin' : 'Locality only',
      href: '#' + (e.church ? 'church' : 'table') + '?event=' + e.id,
    })
  }
  for (const r of resources) {
    if (r.status !== 'approved') continue
    pins.push({
      id: r.id,
      layer: ['Feeding station', 'Water point'].includes(r.kind) ? 'feeding' : 'shelters',
      point: r.point || areas[r.area],
      title: r.title,
      area: r.area,
      note: r.kind + (r.point ? '' : ' · Locality only'),
      href: r.source,
    })
  }
  return pins
}
