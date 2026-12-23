import type { State } from '../../api/contracts'

export interface PipPlan {
  intent: 'gatherings' | 'church' | 'other'
  filters: {
    kind: string | null
    area: string | null
    budget: number | null
    language: string | null
    diet: string | null
    time: string | null
    accessible: boolean
    freeOnly: boolean
    nearby: boolean
  }
}

export interface PipMatch {
  id: string
  title: string
  area: string
  kind: string
  when: number
  time: string
  price: number
  available: number
  waitlist: boolean
  reasons: string[]
}

export interface PipAIAnswer {
  response: string
  route: string
  name: string
  note: string
  items: PipMatch[]
}

const normalize = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()

export function searchFromPipPlan(plan: PipPlan, state: State): PipAIAnswer | null {
  if (plan.intent === 'other') return null
  const f = plan.filters
  const church = plan.intent === 'church'
  const area = f.area ? normalize(f.area) : ''
  const hasProfileArea = Boolean(state.me?.area)
  const matching = state.events
    .filter((event) => {
      const eventArea = normalize(event.area)
      const areaMatches =
        !area ||
        area === 'bengaluru' ||
        area === 'bangalore' ||
        (eventArea && (eventArea.includes(area) || area.includes(eventArea)))
      return (
        event.active &&
        event.eligible &&
        event.church === church &&
        (!church || !event.stale) &&
        (event.available > 0 || event.waitlist) &&
        (!f.kind || event.kind === f.kind) &&
        areaMatches &&
        (f.budget === null || event.price <= f.budget) &&
        (!f.language || event.languages.includes(f.language)) &&
        (!f.diet || event.diet.includes(f.diet)) &&
        (!f.time || event.time === f.time) &&
        (!f.accessible || event.accessible) &&
        (!f.freeOnly || event.price === 0) &&
        (!f.nearby || !hasProfileArea || (event.km !== null && event.km <= (state.me?.radius ?? 15)))
      )
    })
    .sort((a, b) => b.score - a.score || a.when - b.when)

  const describe = [
    f.kind,
    f.area,
    f.budget === null ? '' : `up to ₹${f.budget}`,
    f.language,
    f.diet,
    f.time,
    f.accessible ? 'accessible' : '',
    f.freeOnly ? 'free' : '',
    f.nearby ? (hasProfileArea ? 'near your profile area' : 'nearby') : '',
  ].filter(Boolean)
  const count = matching.length
  const response = count
    ? `I found ${count} published ${count === 1 ? 'gathering' : 'gatherings'} matching your request.`
    : 'I could not find a published gathering matching those filters. Try removing a constraint or browse the listings.'
  const note = [
    describe.length ? `AI understood: ${describe.join(' · ')}` : 'AI understood: any upcoming gathering',
    f.nearby && !hasProfileArea ? 'Set an approximate area in your profile to apply “near me”.' : '',
  ]
    .filter(Boolean)
    .join(' · ')
  const items: PipMatch[] = matching.slice(0, 3).map((event) => {
    const reasons = [
      f.kind ? event.kind : '',
      f.area ? event.area : '',
      f.budget !== null ? `Within ₹${f.budget}` : '',
      f.language ? `Language: ${f.language}` : '',
      f.diet ? event.diet.find((diet) => diet === f.diet) || '' : '',
      f.time ? event.time : '',
      f.accessible ? 'Accessible' : '',
      f.freeOnly ? 'Free' : '',
      f.nearby && hasProfileArea && event.km !== null ? `${event.km} km away` : '',
    ].filter(Boolean)
    return {
      id: event.id,
      title: event.title,
      area: event.area,
      kind: event.kind,
      when: event.when,
      time: event.time,
      price: event.price,
      available: event.available,
      waitlist: event.waitlist,
      reasons: reasons.length ? reasons : ['Published and upcoming'],
    }
  })
  return {
    response: count > 3 ? `${response} Showing the top three.` : response,
    route: items[0] ? `table?event=${encodeURIComponent(items[0].id)}` : 'table',
    name: items[0] ? 'Open first match' : 'Browse gatherings',
    note,
    items,
  }
}
