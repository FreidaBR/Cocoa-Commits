import { z } from 'zod'
import { randomInt } from 'node:crypto'
import { check } from './store.mjs'
import {
  required,
  text,
  count,
  schema,
  id,
  calendar,
  reportTypes,
  verified,
  account,
} from './validation.mjs'
import { publicEvent } from './events.mjs'
export function community(s, u, action, b, photo) {
  const uid = u.id
  switch (action) {
    case 'profile': {
      const data = account.parse(b)
      if (!data.buddy || !u.buddy) {
        for (const seat of s.mine('seat', uid)) s.update('seat', { ...seat, group: false })
      }
      s.profile({ ...u, ...data })
      break
    }
    case 'coat':
      s.profile({ ...u, coat: account.shape.coat.parse(b.coat) })
      break
    case 'verify': {
      const evidence = required(700).parse(b.evidence)
      const prev = s.one('verify', uid)
      check(u.roles.includes('Host') || u.roles.includes('Volunteer'))
      if (prev?.photo) s.db.prepare('DELETE FROM photos WHERE id=?').run(prev.photo)
      s.replace('verify', uid, '', { status: 'pending', evidence, photo, submitted: Date.now() })
      break
    }
    case 'verifyReview': {
      const r = s.need('verify', id.parse(b.target))
      check(u.admin && r.owner !== uid)
      const status = z.enum(['approved', 'rejected', 'revoked']).parse(b.status)
      r.status = status
      r.reviewer = uid
      r.expires = Date.now() + 90 * 86400000
      r.note = required(200).parse(b.note)
      s.update('verify', r)
      s.audit(uid, action, r.id, status)
      s.notify(r.owner, 'Organizer review · ' + status, 'safety')
      break
    }
    case 'report': {
      const data = schema({ kind: z.enum(reportTypes), target: required(80), reason: required(600) }, b)
      const dup = s
        .mine('report', uid)
        .some((v) => v.target === data.target && v.status === 'open' && v.reason === data.reason)
      if (!dup) s.put('report', uid, data.target, { ...data, photo, status: 'open' })
      else if (photo) s.db.prepare('DELETE FROM photos WHERE id=?').run(photo)
      break
    }
    case 'moderate': {
      check(u.admin)
      const r = s.need('report', id.parse(b.target))
      const { status, note } = schema(
        { status: z.enum(['reviewing', 'resolved', 'dismissed', 'suspended']), note: required(500) },
        b,
      )
      check(r.owner !== uid, 'Another moderator must review your own report.')
      if (status === 'suspended') {
        check(['case', 'event', 'resource'].includes(r.kind), 'Review this record manually.', 400)
        const target = s.need(r.kind, r.target)
        check(target.owner !== uid)
        if (r.kind === 'case') target.hidden = true
        else target.status = 'suspended'
        s.update(r.kind, target)
        s.notify(target.owner, 'A listing was suspended after review', 'safety')
        if (r.kind === 'event')
          for (const v of s.related('seat', target.id))
            s.notify(v.owner, target.title + ' was suspended. Do not attend.', 'safety')
      }
      s.update('report', { ...r, status, note, decided: Date.now(), reviewer: uid })
      s.audit(uid, action, r.id, status)
      s.notify(r.owner, 'Report · ' + status, 'safety')
      break
    }
    case 'restore': {
      const c = s.need('case', id.parse(b.target))
      check(u.admin && c.hidden)
      c.hidden = false
      c.reviewed = false
      s.update('case', c)
      s.audit(uid, action, c.id, 'restored')
      break
    }
    case 'block': {
      const other = id.parse(b.target)
      check(other !== uid)
      if (b.remove === true) {
        const r = s.one('block', uid, other)
        if (r) s.remove(r.id)
        break
      }
      check(s.user(other), 'Member unavailable.', 404)
      s.replace('block', uid, other, {})
      for (const r of s.all('seat')) {
        const e = s.get('event', r.parent)
        if (e && ((e.owner === uid && r.owner === other) || (r.owner === uid && e.owner === other))) {
          s.update('seat', { ...r, status: 'cancelled', group: false })
          s.db
            .prepare("DELETE FROM records WHERE kind='checkin' AND owner=? AND parent=?")
            .run(r.owner, e.id)
        }
      }
      for (const c of s.all('case')) {
        if (
          ![uid, other].includes(c.owner) &&
          ![uid, other].includes(c.assignee) &&
          !c.helpers.some((id) => [uid, other].includes(id))
        )
          continue
        // Remove the blocked relationship even when the two users shared an active task.
        const members = new Set([c.owner, c.assignee, ...c.helpers])
        if (!members.has(uid) || !members.has(other)) continue
        const leave =
          c.owner === uid ? other : c.owner === other ? uid : c.assignee === uid ? other : uid
        if (c.assignee === leave) {
          c.assignee = null
          if (['ASSIGNED', 'IN PROGRESS'].includes(c.status)) c.status = c.reviewed ? 'TRIAGED' : 'NEW'
        }
        c.helpers = c.helpers.filter((v) => v !== leave)
        s.update('case', c)
      }
      for (const contact of s.all('contact'))
        if ([uid, other].includes(contact.owner) && [uid, other].includes(contact.parent))
          s.remove(contact.id)
      break
    }
    case 'contact': {
      const login = required(32).parse(b.login).toLowerCase()
      const v = s.db.prepare('SELECT id FROM users WHERE login=?').get(login)
      check(v && v.id !== uid && !s.blocked(uid, v.id), 'Contact unavailable.', 404)
      check(
        s.mine('contact', uid).length < 6 && !s.one('contact', uid, v.id),
        'Already invited or contact limit reached.',
        409,
      )
      s.put('contact', uid, v.id, { status: 'pending' })
      s.notify(v.id, 'Trusted contact request', 'safety')
      break
    }
    case 'contactReply': {
      const c = s.need('contact', id.parse(b.target))
      if (b.accept === true) {
        check(c.parent === uid && !s.blocked(uid, c.owner))
        s.update('contact', { ...c, status: 'accepted' })
        s.notify(c.owner, 'Trusted contact accepted', 'safety')
      } else {
        check(c.parent === uid || c.owner === uid)
        s.remove(c.id)
      }
      break
    }
    case 'checkin': {
      const { target, state, contact, minutes } = schema(
        {
          target: id,
          state: z.enum(['Arrived', 'Departed', 'Share event', 'Reminder']),
          contact: text(64).default(''),
          minutes: count(0, 1440).default(0),
        },
        b,
      )
      const e = s.need('event', target)
      check(
        s.one('seat', uid, e.id)?.status === 'approved' &&
          verified(s, e.owner) &&
          e.status === 'published' &&
          e.when + 86400000 > Date.now(),
        'An active approved booking is required.',
      )
      if (state === 'Reminder') {
        check(minutes > 0, 'Choose a reminder interval.', 400)
        s.put('notice', uid, 'safety', {
          message: 'Check in for ' + e.title,
          due: Date.now() + 60000 * minutes,
          read: false,
          booking: e.id,
        })
        break
      }
      if (state === 'Share event') check(contact, 'Select an accepted contact.', 400)
      if (contact) {
        check(s.one('contact', uid, contact)?.status === 'accepted' && !s.blocked(uid, contact))
        s.put('notice', contact, 'safety', {
          message:
            u.name +
            ' · ' +
            e.title +
            ' · ' +
            new Date(e.when).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' }) +
            ' IST · ' +
            state,
          due: 0,
          read: false,
          source: uid,
        })
      }
      if (state !== 'Share event') s.replace('checkin', uid, e.id, { state, at: Date.now() })
      break
    }
    case 'read': {
      for (const note of s.mine('notice', uid))
        if (note.due <= Date.now() && !note.read) s.update('notice', { ...note, read: true })
      break
    }
    case 'social': {
      const { target, choice } = schema(
        { target: id, choice: z.enum(['dismiss', 'mute', 'restore']) },
        b,
      )
      if (choice === 'restore') {
        const r = s.one('social', uid, target)
        if (r) s.remove(r.id)
      } else s.replace('social', uid, target, { choice })
      break
    }
    case 'advent': {
      const { day, reflection, challenge, status, variant } = schema(
        {
          day: count(1, 24),
          reflection: text(1800),
          challenge: required(240),
          status: z.enum(['completed', 'skipped', 'saved']),
          variant: count(0, 3),
        },
        b,
      )
      const { year, unlocked } = calendar(u.zone)
      check(day <= unlocked, 'This door has not opened yet.', 409)
      const key = year + '-' + day
      const old = s.one('advent', uid, key)
      if (old?.photo && (photo || b.clear === true))
        s.db.prepare('DELETE FROM photos WHERE id=?').run(old.photo)
      s.replace('advent', uid, key, {
        day,
        year,
        status,
        challenge,
        reflection,
        variant,
        photo: photo || (b.clear ? null : old?.photo),
      })
      break
    }
    case 'score': {
      const game = z.enum(['Snowball Challenge', 'Gift Match', 'Christmas Trivia']).parse(b.game)
      const points = count(0, 1000).parse(b.points),
        prev = s.one('score', uid, game)
      s.replace('score', uid, game, {
        best: Math.max(prev?.best || 0, points),
        rounds: (prev?.rounds || 0) + 1,
      })
      break
    }
    case 'exchange': {
      const event = s.need('event', id.parse(b.target))
      const join = s.one('seat', uid, event.id)
      check(publicEvent(s, event) && (join?.status === 'approved' || event.owner === uid))
      const prev = s.one('santa', uid, event.id)
      const entries = s.related('santa', event.id)
      check(!entries.some((e) => e.recipient), 'Names are already drawn.', 409)
      if (b.mode === 'join') {
        check(b.consent === true)
        const budget = count(0, 5000).parse(b.budget)
        check(!entries.length || entries[0].budget === budget, 'Use the group budget.', 409)
        if (!prev) s.put('santa', uid, event.id, { budget })
      } else if (b.mode === 'leave') {
        if (prev) s.remove(prev.id)
      } else {
        check(event.owner === uid && b.mode === 'draw')
        const eligible = entries.filter(
          (e) => e.owner === uid || s.one('seat', e.owner, event.id)?.status === 'approved',
        )
        check(eligible.length >= 3, 'At least three confirmed players must opt in.', 409)
        for (const v of eligible)
          for (const w of eligible)
            check(!s.blocked(v.owner, w.owner), 'Cannot draw for this group.', 409)
        for (let i = eligible.length - 1; i > 0; i--) {
          const j = randomInt(i + 1)
          ;[eligible[i], eligible[j]] = [eligible[j], eligible[i]]
        }
        eligible.forEach((v, i) => {
          s.update('santa', { ...v, recipient: eligible[(i + 1) % eligible.length].owner })
          s.notify(v.owner, 'Your Secret Santa name is ready', 'arcade')
        })
      }
      break
    }
    default:
      check(false, 'Unknown action.', 400)
  }
}
export function communityView(s, u) {
  const uid = u.id
  const own = (kind) => s.mine(kind, uid)
  const contacts = s
    .all('contact')
    .filter((c) => uid === c.parent || uid === c.owner)
    .map((c) => {
      const incoming = c.parent === uid,
        other = incoming ? c.owner : c.parent
      return { ...c, name: s.user(other)?.name, incoming, other }
    })
  const exchanges = s
    .all('event')
    .filter(
      (e) => publicEvent(s, e) && (e.owner === uid || s.one('seat', uid, e.id)?.status === 'approved'),
    )
    .map((e) => {
      const entries = s
        .related('santa', e.id)
        .filter((v) => v.owner === e.owner || s.one('seat', v.owner, e.id)?.status === 'approved')
      const r = entries.find((v) => v.owner === uid)
      return {
        id: e.id,
        title: e.title,
        host: e.owner === uid,
        count: entries.length,
        budget: entries[0]?.budget,
        joined: !!r,
        drawn: entries.some((x) => x.recipient),
        recipient:
          r?.recipient && entries.some((x) => x.owner === r.recipient) && !s.blocked(uid, r.recipient)
            ? s.user(r.recipient)?.name
            : null,
      }
    })
  return {
    contacts,
    exchanges,
    bookmarks: own('save').map((r) => r.parent),
    scores: own('score'),
    social: own('social'),
    blocks: own('block').map((v) => ({
      id: v.parent,
      name: s.user(v.parent)?.name || 'Former member',
    })),
    progress: own('advent'),
    calendar: calendar(u.zone),
    checkins: own('checkin'),
    pledges: own('pledge'),
    notices: own('notice')
      .filter(
        (n) =>
          n.due <= Date.now() &&
          (!n.source || !s.blocked(uid, n.source)) &&
          (!n.booking || s.one('seat', uid, n.booking)?.status === 'approved'),
      )
      .slice(0, 80),
    verifications: (u.admin ? s.all('verify') : own('verify')).map((v) => ({
      ...v,
      name: s.user(v.owner)?.name,
    })),
    reports: u.admin ? s.all('report') : own('report'),
  }
}
