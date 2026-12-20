import { z } from 'zod'
import { check } from './store.mjs'
import {
  id,
  area,
  count,
  text,
  required,
  flag,
  list,
  link,
  coords,
  distance,
  intersects,
  schema,
  verified,
} from './validation.mjs'
const fields = {
  title: required(95),
  kind: z.enum(['Dinner', 'Brunch', 'Carols', 'Community', 'Mass', 'Service', 'Quiet table']),
  when: count(1, 9000000000000),
  price: count(0, 100000),
  capacity: count(1, 500),
  groupSize: count(1, 16),
  venue: z.enum(['Public', 'Private', 'Online']),
  area: area.or(z.literal('')),
  address: text(230),
  instructions: text(480),
  meeting: link,
  diet: list,
  languages: list,
  interests: list,
  accessible: flag,
  church: flag,
  source: link,
  waitlist: flag,
  point: coords.optional(),
  eligibility: z.enum(['Adults', 'Students', 'Volunteers']).default('Adults'),
}
function period(timestamp) {
  const hour = new Date(timestamp + 19800000).getUTCHours()
  return hour < 12 ? 'Morning' : hour < 17 ? 'Afternoon' : 'Evening'
}
export function matches(e, me, free) {
  const online = e.venue === 'Online'
  const km = online ? null : distance(me.area, e.area)
  const time = period(e.when)
  const eligible =
    e.eligibility === 'Adults' ||
    (e.eligibility === 'Students' ? me.student : me.roles.includes('Volunteer'))
  const reasons = []
  const fits = [
    [25, me.time === 'Any' ? 0.6 : Number(me.time === time), time + ' availability'],
    [20, me.interests.length ? Number(intersects(me.interests, e.interests)) : 0.5, 'Shared interests'],
    [15, km === null ? 0.5 : Math.max(0, 1 - km / Math.max(me.radius ?? 15, 1)), km + ' km away'],
    [15, me.diet ? Number(e.diet.includes(me.diet)) : 1, 'Dietary fit'],
    [15, me.budget === null ? 0.75 : Number(e.price <= me.budget), 'Within budget'],
    [
      10,
      me.languages.length ? Number(intersects(me.languages, e.languages)) : 0.5,
      'Preferred language',
    ],
  ]
  if (online) fits.splice(2, 1)
  if (me.time === time) reasons.push(fits[0][2])
  if (fits[1][1] === 1) reasons.push('Shared interests')
  if (km !== null) reasons.push(km + ' km by locality')
  if (me.diet && e.diet.includes(me.diet)) reasons.push(me.diet)
  if (me.budget !== null && e.price <= me.budget) reasons.push('Within budget')
  if (intersects(me.languages, e.languages)) reasons.push('Shared language')
  const score = Math.round(
    (100 * fits.reduce((n, [w, v]) => n + w * v, 0)) / fits.reduce((n, [w]) => n + w, 0),
  )
  const compatible =
    eligible &&
    (!me.diet || e.diet.includes(me.diet)) &&
    (!me.accessible || e.accessible) &&
    (me.budget === null || e.price <= me.budget)
  return {
    km,
    time,
    eligible: !!eligible,
    reasons,
    score,
    recommended: !!(compatible && e.status === 'published' && e.when > Date.now() && free > 0),
  }
}
export function seatsLeft(s, e) {
  return e.capacity - s.related('seat', e.id).filter((x) => x.status === 'approved').length
}
export function publicEvent(s, e) {
  return e.status === 'published' && verified(s, e.owner) && e.when > Date.now()
}
function groups(s, e, rows) {
  const groups = []
  for (const r of rows) {
    if (!r.group || r.status !== 'approved') continue
    const u = s.user(r.owner)
    if (!u || !u.buddy || !matches(e, u, 1).recommended) continue
    const found = groups.find(
      (g) =>
        g.length < e.groupSize &&
        g.every(
          (v) =>
            !s.blocked(v.id, u.id) &&
            intersects(v.languages, u.languages) &&
            intersects(v.interests, u.interests) &&
            (v.time === 'Any' || u.time === 'Any' || v.time === u.time),
        ),
    )
    if (found) found.push(u)
    else groups.push([u])
  }
  return groups
}
export function eventView(s, u) {
  const events = []
  for (const e of s.all('event')) {
    const owner = e.owner === u?.id
    if (u && s.blocked(e.owner, u.id)) continue
    const seat = u && s.one('seat', u.id, e.id)
    const visible = publicEvent(s, e)
    if (!visible && !owner && !u?.admin && !seat) continue
    const available = seatsLeft(s, e)
    const rows = s.related('seat', e.id)
    const authorized =
      owner ||
      (u?.admin && !seat) ||
      (e.status === 'published' &&
        verified(s, e.owner) &&
        e.when > Date.now() - 86400000 &&
        seat?.status === 'approved')
    const activeStatus = e.status === 'published' && !verified(s, e.owner) ? 'expired' : e.status
    const members =
      seat?.group && visible ? groups(s, e, rows).find((g) => g.some((v) => v.id === u.id)) : null
    events.push({
      ...e,
      status: activeStatus,
      ownerName: s.user(e.owner)?.name || 'Former host',
      verified: verified(s, e.owner),
      available,
      seat,
      active: visible,
      own: owner,
      address: authorized || e.venue === 'Public' ? e.address : '',
      meeting: authorized ? e.meeting : '',
      instructions: authorized || e.venue === 'Public' ? e.instructions : '',
      ...(u
        ? matches(e, u, available)
        : { eligible: true, score: 0, reasons: [], km: null, time: period(e.when) }),
      recommended: !!(u && visible && !owner && matches(e, u, available).recommended),
      stale: !e.confirmed || Date.now() - e.confirmed > 30 * 86400000,
      attendees: owner
        ? rows.map((r) => ({ ...r, name: s.user(r.owner)?.name || 'Former guest' }))
        : [],
      groupMembers: (members || [])
        .filter((v) => v.id !== u.id)
        .map((v) => ({ id: v.id, name: v.name })),
    })
  }
  return events
}
export function booking(s, u, action, b) {
  const uid = u.id
  if (action === 'event') {
    check(u.roles.includes('Host'), 'Select the Host role in your profile.')
    const item = schema(fields, b)
    check(
      item.when > Date.now() && item.groupSize <= item.capacity,
      'Choose a future time and a group size within capacity.',
      400,
    )
    check(item.languages.length, 'Choose at least one language.', 400)
    check(
      item.venue === 'Online' ? item.meeting : item.address && item.area,
      'Specify a meeting link or a locality and address.',
      400,
    )
    check(
      !item.church || (item.source && item.venue === 'Public'),
      'Church listings need a public venue and an official HTTPS source.',
      400,
    )
    if (item.venue !== 'Public') {
      delete item.point
      item.source = ''
    }
    if (item.venue === 'Online') {
      item.address = ''
      item.area = ''
    } else item.meeting = ''
    if (b.id) {
      const e = s.need('event', id.parse(b.id))
      check(
        e.owner === uid && ['pending', 'rejected', 'draft'].includes(e.status),
        'Only your unpublished drafts can be edited.',
      )
      s.update('event', { ...item, id: e.id, parent: '', owner: uid, status: 'pending', confirmed: 0 })
    } else s.put('event', uid, '', { ...item, status: 'pending', confirmed: 0 })
    return
  }
  if (action === 'eventReview') {
    const { target, status } = schema(
      { target: id, status: z.enum(['published', 'rejected', 'suspended', 'cancelled']) },
      b,
    )
    const e = s.need('event', target)
    check(status === 'cancelled' ? e.owner === uid : u.admin && e.owner !== uid)
    check(e.status !== 'cancelled', 'Already cancelled', 409)
    if (status === 'published') {
      check(
        verified(s, e.owner) && e.when > Date.now(),
        'Approve current host evidence and check date before publishing.',
        409,
      )
      e.confirmed = Date.now()
    }
    if (status === 'rejected')
      check(e.status === 'pending', 'Only pending submissions can be rejected.', 409)
    e.status = status
    s.update('event', e)
    s.audit(uid, action, e.id, status)
    s.notify(e.owner, e.title + ' · ' + status, 'safety')
    for (const r of s.related('seat', e.id)) s.notify(r.owner, e.title + ' · ' + status, 'safety')
    return
  }
  if (action === 'request') {
    const { event, group, consent } = schema({ event: id, group: flag, consent: z.literal(true) }, b)
    const e = s.need('event', event)
    check(
      consent && uid !== e.owner && publicEvent(s, e) && !s.blocked(uid, e.owner),
      'This event is unavailable.',
      409,
    )
    check(matches(e, u, 1).eligible, 'Eligibility requirements not met.')
    const old = s.one('seat', uid, e.id)
    if (old && old.status !== 'cancelled') {
      check(old.status !== 'declined', 'This request was declined.', 409)
      return
    }
    const left = seatsLeft(s, e)
    check(left > 0 || e.waitlist, 'All seats taken.', 409)
    const status = left > 0 ? 'requested' : 'waitlisted'
    s.replace('seat', uid, event, { status, group: group && u.buddy })
    s.notify(e.owner, 'New request · ' + e.title, 'safety')
    return
  }
  if (action === 'seat') {
    const { target, status } = schema(
      { target: id, status: z.enum(['approved', 'declined', 'cancelled', 'group', 'withdraw']) },
      b,
    )
    const r = s.need('seat', target),
      e = s.need('event', r.parent)
    if (status === 'group' || status === 'withdraw') {
      check(r.owner === uid && r.status === 'approved' && (status === 'withdraw' || u.buddy))
      r.group = status === 'group'
      s.update('seat', r)
      return
    }
    check(status === 'cancelled' ? r.owner === uid || e.owner === uid : e.owner === uid)
    if (status === r.status) return
    if (status !== 'cancelled')
      check(['requested', 'waitlisted'].includes(r.status), 'Already decided.', 409)
    if (status === 'approved') {
      check(
        publicEvent(s, e) && !s.blocked(uid, r.owner) && matches(e, s.user(r.owner), 1).eligible,
        'No longer eligible.',
        409,
      )
      check(seatsLeft(s, e) > 0, 'No seats left. Cancel a booking first.', 409)
    }
    if (status === 'cancelled') {
      s.db
        .prepare("DELETE FROM records WHERE kind='checkin' AND owner=? AND parent=?")
        .run(r.owner, e.id)
      if (r.status === 'approved')
        for (const w of s.related('seat', e.id).filter((w) => w.status === 'waitlisted'))
          s.notify(w.owner, 'A seat has opened · ' + e.title, 'safety')
    }
    r.status = status
    s.update('seat', r)
    s.notify(r.owner, e.title + ' · ' + status, 'safety')
    if (r.owner === uid) s.notify(e.owner, 'Booking cancelled · ' + e.title, 'safety')
    return
  }
  if (action === 'save') {
    const { target, on } = schema({ target: id, on: z.boolean() }, b)
    if (on) {
      check(target === 'stmarks' || publicEvent(s, s.need('event', target)))
      s.replace('save', uid, target, {})
    } else {
      const old = s.one('save', uid, target)
      if (old) s.remove(old.id)
    }
    return
  }
  throw Object.assign(new Error('Unknown booking command'), { status: 400 })
}
