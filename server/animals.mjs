import { z } from 'zod'
import {
  id,
  area,
  required,
  text,
  count,
  link,
  distance,
  schema,
  coords,
  verified,
} from './validation.mjs'
import { check } from './store.mjs'
const urgency = {
  Injured: 1,
  Distressed: 0.95,
  'Needs food': 0.65,
  'Needs water': 0.8,
  'Needs shelter': 0.55,
}
const days = 86400000
const closed = ['RESOLVED', 'CANCELLED', 'MERGED']
const helper = (u, c) =>
  u.roles.includes('Volunteer') &&
  u.volunteer &&
  u.skills.includes(c.task) &&
  !!u.area &&
  distance(u.area, c.area) <= u.radius
export function priority(c, weather, stock, now = Date.now()) {
  const exposure = weather
    ? Math.min(1, Math.max(weather.rain / 4, (14 - weather.feels) / 12, (weather.feels - 31) / 10, 0))
    : null
  const waiting = Math.max(0, Math.min(1, (now - c.observed) / days))
  const need = Math.max(0, 1 - stock / c.amount)
  return Math.round(40 * urgency[c.condition] + 25 * (exposure ?? 0) + 20 * waiting + 15 * need)
}
function similar(a, b) {
  if (
    a.id === b.id ||
    a.animal !== b.animal ||
    Math.abs(a.observed - b.observed) > Number(process.env.DUPLICATE_HOURS || 24) * 3600000 ||
    distance(a.area, b.area) > Number(process.env.DUPLICATE_KM || 2)
  )
    return false
  const words = (t) =>
    new Set(
      t
        .toLowerCase()
        .split(/[^\p{L}\p{N}]+/u)
        .filter((w) => w.length > 2),
    )
  const A = words(a.description),
    B = words(b.description)
  const overlap = [...A].filter((w) => B.has(w)).length / Math.max(1, Math.min(A.size, B.size))
  return overlap >= 0.32 || a.condition === b.condition
}
function record(s, c, u, message, photo) {
  c.timeline.push({ at: Date.now(), actor: u.id, message, photo })
  s.update('case', c)
  for (const id of new Set([c.owner, c.assignee, ...c.helpers]))
    if (id && id !== u.id && !s.blocked(id, u.id))
      s.notify(id, 'Paw Noël · ' + c.animal + ' · ' + c.status, 'paws')
}
function stockFor(c, resources) {
  return resources
    .filter((p) => p.status === 'approved' && p.item === c.item && distance(p.area, c.area) <= 4)
    .reduce((n, p) => n + p.stock, 0)
}
export function animalView(s, u, weather) {
  const admin = u?.admin
  const resources = s
    .all('resource')
    .map((r) =>
      r.status === 'approved' && !s.user(r.owner)?.admin && !verified(s, r.owner)
        ? { ...r, status: 'expired' }
        : r,
    )
    .filter((r) => r.status === 'approved' || r.owner === u?.id || admin)
  const cases = s.all('case')
  const publicCases = []
  for (const c of cases) {
    const owner = c.owner === u?.id,
      assigned = !!u && c.assignee === u.id
    const access = owner || admin || assigned || c.helpers.includes(u?.id)
    if (!admin && !owner && (c.hidden || (u && s.blocked(u.id, c.owner)))) continue
    if (!access && (closed.includes(c.status) || c.hidden || (u && s.blocked(u.id, c.owner)))) continue
    const pledges = s.related('pledge', c.id)
    const stock = stockFor(c, resources)
    const promised = pledges
      .filter((p) => p.status !== 'withdrawn')
      .reduce((sum, p) => sum + p.amount, 0)
    const supplied = pledges
      .filter((p) => p.status === 'fulfilled')
      .reduce((sum, p) => sum + p.amount, 0)
    publicCases.push({
      id: c.id,
      area: c.area,
      observed: c.observed,
      status: c.status,
      animal: c.animal,
      condition: c.condition,
      task: c.task,
      item: c.item,
      amount: c.amount,
      stock,
      promised,
      supplied,
      helpers: c.helpers.length,
      hasPrimary: !!c.assignee,
      own: owner,
      assigned,
      helping: c.helpers.includes(u?.id),
      reviewed: c.reviewed,
      hidden: c.hidden,
      km: u ? distance(u.area, c.area) : null,
      eligible: !!(u && c.reviewed && !closed.includes(c.status) && helper(u, c)),
      priority: c.manual ?? priority(c, weather, stock + supplied),
      urgent: urgency[c.condition] >= 0.95,
      manual: c.manual,
      pledge: u ? pledges.find((p) => p.owner === u.id) : undefined,
      ...(access
        ? {
            owner: c.owner,
            description: c.description,
            assignee: c.assignee,
            worker: s.user(c.assignee || '')?.name,
            timeline: c.timeline.map((t) => ({ ...t, name: s.user(t.actor)?.name || 'Former user' })),
            pledges:
              admin || assigned ? pledges.map((p) => ({ ...p, name: s.user(p.owner)?.name })) : [],
            duplicates: admin
              ? cases
                  .filter((x) => !closed.includes(x.status) && similar(c, x))
                  .map((x) => ({ id: x.id, description: x.description }))
              : [],
          }
        : {}),
    })
  }
  return {
    resources,
    cases: publicCases.sort((a, b) => Number(b.urgent) - Number(a.urgent) || b.priority - a.priority),
  }
}
export function animals(s, u, action, b, photo) {
  const uid = u.id
  if (action === 'resource') {
    check(
      u.admin || (u.roles.includes('Volunteer') && verified(s, uid)),
      'Only reviewed partners may submit a resource.',
    )
    const data = schema(
      {
        title: required(80),
        area,
        kind: z.enum(['Shelter', 'Feeding station', 'Water point', 'Welfare partner']),
        source: link.refine(Boolean),
        stock: count(),
        item: required(42),
        point: coords.optional(),
      },
      b,
    )
    s.put('resource', uid, '', { ...data, status: u.admin ? 'approved' : 'pending' })
    return
  }
  if (action === 'stock') {
    const r = s.need('resource', id.parse(b.target))
    check(u.admin || (r.owner === uid && verified(s, uid)))
    r.stock = count().parse(b.stock)
    s.update('resource', r)
    s.audit(uid, action, r.id, String(r.stock))
    return
  }
  if (action === 'resourceReview') {
    check(u.admin)
    const resource = s.need('resource', id.parse(b.target))
    resource.status = z.enum(['approved', 'suspended']).parse(b.status)
    if (resource.status === 'approved')
      check(
        verified(s, resource.owner) || s.user(resource.owner)?.admin,
        'Current partner evidence required.',
        409,
      )
    s.update('resource', resource)
    s.audit(uid, action, resource.id, resource.status)
    return
  }
  if (action === 'animal') {
    const data = schema(
      {
        animal: z.enum(['Dog', 'Cat', 'Other']),
        condition: z.enum(Object.keys(urgency)),
        area,
        description: required(800),
        observed: count(1, 9000000000000),
        amount: count(1, 100),
        item: z.enum(['Food', 'Blanket', 'Water', 'Shelter']),
        task: z.enum(['Deliver supplies', 'Check shelter', 'Contact rescue']),
      },
      b,
    )
    check(
      data.observed <= Date.now() + 60000 && data.observed >= Date.now() - 30 * days,
      'Use an observation time within the last 30 days.',
      400,
    )
    const urgent = urgency[data.condition] >= 0.95
    if (urgent) data.task = 'Contact rescue'
    s.put('case', uid, '', {
      ...data,
      helpers: [],
      status: urgent ? 'ESCALATED' : 'NEW',
      reviewed: false,
      timeline: [
        { actor: uid, at: Date.now(), message: urgent ? 'Urgent referral needed' : 'Reported', photo },
      ],
    })
    return
  }
  const c = s.need('case', id.parse(b.target))
  const active = !closed.includes(c.status) && !c.hidden
  check(u.admin || !s.blocked(uid, c.owner))
  if (action === 'triage') {
    check(u.admin && active)
    c.reviewed = true
    c.manual = b.manual === null ? null : count(0, 100).parse(b.manual)
    if (c.status === 'NEW' || c.status === 'ESCALATED') c.status = c.assignee ? 'ASSIGNED' : 'TRIAGED'
    record(s, c, u, 'Reviewed · ' + required(220).parse(b.reason), photo)
    s.audit(uid, action, c.id, c.status)
  } else if (action === 'merge') {
    const other = s.need('case', id.parse(b.into))
    check(u.admin && active && !closed.includes(other.status) && !other.hidden && similar(c, other))
    check(
      !c.assignee || !other.assignee || c.assignee === other.assignee,
      'Resolve conflicting primary assignments first.',
      409,
    )
    check(
      !s.related('pledge', c.id).some((p) => p.status !== 'withdrawn'),
      'Resolve existing pledges before merging.',
      409,
    )
    const team = [c.assignee, ...c.helpers, other.assignee, ...other.helpers].filter(Boolean)
    check(
      !team.some((v) => s.blocked(v, other.owner) || team.some((w) => s.blocked(v, w))),
      'Review volunteer conflicts before merging.',
      409,
    )
    other.assignee = other.assignee || c.assignee
    other.helpers = [...new Set([...other.helpers, ...c.helpers])].filter((v) => v !== other.assignee)
    if (other.assignee) other.status = 'ASSIGNED'
    if (urgency[c.condition] > urgency[other.condition]) other.condition = c.condition
    other.observed = Math.min(other.observed, c.observed)
    if (urgency[other.condition] >= 0.95) {
      other.task = 'Contact rescue'
      other.status = 'ESCALATED'
    }
    c.status = 'MERGED'
    c.into = other.id
    record(s, other, u, 'Linked earlier report ' + c.id)
    record(s, c, u, 'Merged into ' + other.id)
    s.audit(uid, action, c.id, other.id)
  } else if (action === 'claim' || action === 'help') {
    check(
      active && c.reviewed && helper(u, c) && !s.blocked(uid, c.owner),
      'Opt in as a nearby volunteer with this skill.',
    )
    check(!c.helpers.some((v) => s.blocked(v, uid)), 'Volunteer conflict. Contact a reviewer.', 409)
    if (action === 'claim') {
      if (c.assignee === uid) return
      check(!c.assignee, 'This task already has a primary volunteer.', 409)
      c.assignee = uid
      c.status = 'ASSIGNED'
      c.helpers = c.helpers.filter((h) => h !== uid)
    } else {
      check(c.assignee && c.assignee !== uid && !s.blocked(uid, c.assignee))
      if (c.helpers.includes(uid)) return
      c.helpers.push(uid)
    }
    record(s, c, u, action === 'claim' ? 'Primary volunteer assigned' : 'Helper joined')
  } else if (action === 'case') {
    const { status, reason } = schema(
      {
        status: z.enum([
          'IN PROGRESS',
          'RESOLVED',
          'CANCELLED',
          'ESCALATED',
          'REOPEN',
          'RELEASE',
          'UPDATE',
        ]),
        reason: required(380),
      },
      b,
    )
    const leader = u.admin || uid === c.assignee
    const reporter = uid === c.owner
    if (status === 'REOPEN') {
      check((u.admin || reporter) && ['RESOLVED', 'CANCELLED'].includes(c.status))
      c.status = 'NEW'
      c.assignee = null
      c.helpers = []
      c.reviewed = false
    } else {
      check(active, 'Case already closed.', 409)
      if (status === 'CANCELLED') check(u.admin || reporter)
      else if (status === 'ESCALATED' || status === 'UPDATE')
        check(leader || reporter || c.helpers.includes(uid))
      else check(leader)
      if (status === 'IN PROGRESS') check(!!c.assignee)
      if (status === 'RELEASE') {
        c.assignee = null
        c.status = c.reviewed ? 'TRIAGED' : 'NEW'
      } else if (status !== 'UPDATE') c.status = status
      if (status === 'ESCALATED') c.task = 'Contact rescue'
    }
    if (['CANCELLED', 'RESOLVED'].includes(status))
      for (const p of s.related('pledge', c.id))
        if (p.status === 'promised') {
          s.update('pledge', { ...p, status: 'withdrawn' })
          s.notify(p.owner, 'Case closed · remaining pledge released', 'paws')
        }
    record(s, c, u, status + ' · ' + reason, photo)
  } else if (action === 'pledge') {
    check(u.roles.includes('Donor') && active && c.reviewed && !s.blocked(uid, c.owner))
    const amount = count(1, 100).parse(b.amount)
    const others = s.related('pledge', c.id).filter((p) => p.status !== 'withdrawn')
    check(!others.some((p) => p.owner === uid), 'You already pledged here.', 409)
    check(
      amount + others.reduce((n, p) => n + p.amount, 0) <= c.amount,
      'Pledge exceeds outstanding need.',
      409,
    )
    s.replace('pledge', uid, c.id, { amount, status: 'promised' })
    record(s, c, u, 'In-kind pledge recorded')
  } else if (action === 'fulfill') {
    const p = s.need('pledge', id.parse(b.pledge))
    check(p.parent === c.id && p.status === 'promised')
    const status = z.enum(['fulfilled', 'withdrawn']).parse(b.status)
    check(status === 'withdrawn' ? uid === p.owner : u.admin || c.assignee === uid)
    p.status = status
    s.update('pledge', p)
    record(s, c, u, 'Pledge ' + status)
    s.notify(p.owner, 'Your pledge was ' + status, 'paws')
  } else check(false, 'Unknown animal action', 400)
}
