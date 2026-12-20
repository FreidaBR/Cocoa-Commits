import type { State } from '../api/contracts'
import { areas } from './areas'
import { rescue } from '../features/paws/data'
import { parish } from '../features/church/data'
export interface MapItem {
  id: string
  layer: string
  point: [number, number]
  title: string
  note: string
  href: string
}
export function listings(s: State) {
  const pins: MapItem[] = [
    {
      id: 'stmarks',
      layer: 'churches',
      point: [77.607, 12.975],
      title: parish.name,
      note: 'MG Road area · Verify times with parish',
      href: '#church',
    },
    {
      id: 'cupa',
      layer: 'shelters',
      point: areas.Hebbal,
      title: rescue.name,
      note: 'Hebbal area · Contact before visiting',
      href: rescue.url,
    },
  ]
  for (const e of s.events) {
    if (!e.active || e.venue !== 'Public') continue
    pins.push({
      id: e.id,
      layer: e.church ? 'churches' : e.kind === 'Community' ? 'community' : 'celebrations',
      point: e.point || areas[e.area],
      title: e.title,
      note: e.area + (e.point ? ' · Organizer pin' : ' · Locality only'),
      href: '#' + (e.church ? 'church' : 'table') + '?event=' + e.id,
    })
  }
  for (const r of s.resources) {
    if (r.status !== 'approved') continue
    pins.push({
      id: r.id,
      layer: ['Feeding station', 'Water point'].includes(r.kind) ? 'feeding' : 'shelters',
      point: r.point || areas[r.area],
      title: r.title,
      note: r.kind + ' · ' + r.area + (r.point ? '' : ' · Locality only'),
      href: r.source,
    })
  }
  return pins
}
