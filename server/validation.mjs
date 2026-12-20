import { z } from 'zod'
import { areas } from '../src/map/areas.ts'
export const text = (len = 150) => z.string().trim().max(len)
export const required = (len = 150) => text(len).min(1)
export const count = (min = 0, max = 10000) => z.number().int().min(min).max(max)
export const flag = z.boolean().default(false)
export const area = text(60).refine(
  (n) => Object.hasOwn(areas, n),
  'Choose a listed Bengaluru locality',
)
export const list = z.array(required(42)).max(20).default([])
export const id = required(64)
export const schema = (fields, body) => z.object(fields).parse(body)
export const link = text(500).refine((s) => {
  if (!s) return true
  try {
    const url = new URL(s)
    return url.protocol === 'https:' && !url.username && !url.password
  } catch {
    return false
  }
}, 'Enter an HTTPS URL')
export const roles = z.enum(['Participant', 'Host', 'Volunteer', 'Donor'])
export const account = z.object({
  name: required(42),
  roles: z.array(roles).min(1).max(4),
  area: area.or(z.literal('')).default(''),
  languages: list,
  interests: list,
  diet: text(42).default(''),
  accessible: flag,
  budget: count(0, 100000).nullable().default(null),
  time: z.enum(['Any', 'Morning', 'Afternoon', 'Evening']).default('Any'),
  zone: required(70).refine((s) => {
    try {
      new Intl.DateTimeFormat('en', { timeZone: s })
      return true
    } catch {
      return false
    }
  }, 'Choose a valid time zone'),
  notify: z.boolean().default(true),
  volunteer: flag,
  skills: list,
  radius: count(1, 100).default(15),
  coat: z.enum(['Pine', 'Cranberry', 'Honey', 'Lake']).default('Pine'),
  student: flag,
  buddy: flag,
  adapt: flag,
  lowMobility: flag,
  quiet: flag,
})
export const credentials = z.object({
  login: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_-]{3,32}$/, 'Use 3–32 letters, digits, underscores or hyphens'),
  password: z.string().min(12).max(128),
})
export const coords = z.tuple([z.number().min(77.3).max(77.98), z.number().min(12.65).max(13.38)])
export const reportTypes = ['event', 'case', 'resource', 'member', 'church', 'other']
export function calendar(zone, now = new Date()) {
  const [y, m, d] = new Intl.DateTimeFormat('sv-SE', {
    timeZone: zone,
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  })
    .format(now)
    .split('-')
    .map(Number)
  return { year: y, unlocked: m === 12 ? Math.min(d, 24) : 0 }
}
export function distance(a, b) {
  if (!a || !b) return null
  const [lon, lat] = areas[a],
    [x, y] = areas[b],
    k = Math.PI / 180
  const h =
    Math.sin(((lat - y) * k) / 2) ** 2 +
    Math.cos(lat * k) * Math.cos(y * k) * Math.sin(((lon - x) * k) / 2) ** 2
  return Math.round(12742 * Math.asin(Math.sqrt(h)) * 10) / 10
}
export const intersects = (a, b) => a.some((n) => b.includes(n))
export const verified = (s, user) => {
  const r = s.one('verify', user)
  return !!r && r.status === 'approved' && r.expires > Date.now()
}
