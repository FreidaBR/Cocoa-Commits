import { useState } from 'react'
import { useCommons } from '../../api/Commons'
import type { Gathering } from '../../api/contracts'
import { Act, Share, when } from '../../ui/Form'
import { Report } from '../../ui/Report'
import { Modal } from '../../ui/Modal'
export const price = (e: Gathering) => (e.price ? '₹' + e.price : 'Free')
export function Directions({ address }: { address: string }) {
  return (
    <a
      target="_blank"
      rel="noreferrer"
      href={
        'https://www.google.com/maps/dir/?api=1&destination=' +
        encodeURIComponent(address + ', Bengaluru')
      }
    >
      Directions ↗
    </a>
  )
}
export function Event({ item: e }: { item: Gathering }) {
  const { me, account, bookmarks } = useCommons()
  const [asking, ask] = useState(false),
    [group, opt] = useState(false)
  const saved = bookmarks.includes(e.id)
  const seat = e.seat
  const request = e.available ? 'Request a seat' : 'Join waitlist'
  return (
    <>
      <p>
        {e.venue} · {e.area || 'Online'} · {e.languages.join(', ')}
      </p>
      <small>
        {e.km != null && e.venue !== 'Online' && <>{e.km} km by locality · </>}
        {e.ownerName} · {e.verified ? 'Organizer evidence reviewed' : 'Verification expired'} ·{' '}
        {e.available} seats left
      </small>
      <small>
        {e.eligibility} · {e.accessible ? 'Step-free' : 'Access not confirmed'}{' '}
        {e.diet.length > 0 && ' · ' + e.diet.join(', ')}
      </small>
      {e.address && (
        <small>
          {e.address} · <Directions address={e.address} />
        </small>
      )}
      {e.instructions && <p>{e.instructions}</p>}
      {e.meeting && (
        <a className="text" target="_blank" rel="noreferrer" href={e.meeting}>
          Join meeting ↗
        </a>
      )}
      {e.source && (
        <a href={e.source} target="_blank" rel="noreferrer">
          Organizer information ↗
        </a>
      )}
      {e.church && e.confirmed > 0 && (
        <small>
          {e.stale ? 'Schedule needs reconfirmation' : 'Confirmed'} · {when(e.confirmed)}. Check before
          travelling.
        </small>
      )}
      <div className="actions">
        {seat && seat.status !== 'cancelled' ? (
          <>
            <b>{seat.status}</b>
            {!['declined', 'cancelled'].includes(seat.status) && (
              <Act
                label="Cancel"
                cmd="seat"
                confirm="Cancel your request and release any reserved seat?"
                data={{ target: seat.id, status: 'cancelled' }}
              />
            )}
          </>
        ) : e.own ? (
          <a className="text" href="#safety">
            Review attendees
          </a>
        ) : e.active && e.eligible && (e.waitlist || e.available) ? (
          <button className="primary" onClick={() => (me ? ask(true) : account())}>
            {request}
          </button>
        ) : (
          <small>{!e.active ? 'Closed' : e.eligible ? 'Full' : 'Restricted eligibility'}</small>
        )}
        {e.active && (
          <Act label={saved ? 'Unsave' : 'Save'} cmd="save" data={{ target: e.id, on: !saved }} />
        )}
        <Share
          title={e.title}
          detail={
            e.title +
            ' · ' +
            when(e.when) +
            ' · ' +
            (e.venue === 'Public' ? e.address : e.venue) +
            ' ' +
            location.origin +
            '/#' +
            (e.church ? 'church' : 'table') +
            '?event=' +
            e.id
          }
        />
        <Report kind="event" target={e.id} label={e.church ? 'Suggest a correction' : 'Report'} />
        {!e.own && me && (
          <Act
            cmd="block"
            label="Block host"
            confirm="Cancel invitations with this host and block them?"
            data={{ target: e.owner }}
          />
        )}
      </div>
      {asking && me && (
        <Modal title="Confirm your request" close={() => ask(false)}>
          <h3>{e.title}</h3>
          <p>
            {when(e.when)} · {price(e)} · One seat
          </p>
          <small>
            The organizer will see your display name. Review does not guarantee personal safety. No
            payments are taken here.
          </small>
          {me.buddy && e.groupSize > 1 && (
            <label className="tick">
              <input type="checkbox" checked={group} onChange={(v) => opt(v.target.checked)} />
              Share my display name with a compatible buddy group if approved
            </label>
          )}
          <Act
            label={request}
            cmd="request"
            data={{ event: e.id, consent: true, group }}
            done={() => ask(false)}
            success="Request recorded"
          />
        </Modal>
      )}
    </>
  )
}
