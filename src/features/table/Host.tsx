import { useState } from 'react'
import type { Gathering } from '../../api/contracts'
import { useCommons } from '../../api/Commons'
import { Modal } from '../../ui/Modal'
import {
  Act,
  Field,
  Form,
  Checks,
  Tick,
  Locality,
  languages,
  diets,
  kinds,
  interests,
  isoLocal,
  when,
} from '../../ui/Form'

export function Point({ point }: { point?: [number, number] }) {
  return (
    <details>
      <summary>Optional public map coordinates</summary>
      <div className="pair">
        <Field
          type="number"
          name="longitude"
          label="Longitude"
          min={77.3}
          max={77.98}
          value={point?.[0]}
        />
        <Field
          type="number"
          name="latitude"
          label="Latitude"
          min={12.65}
          max={13.38}
          value={point?.[1]}
        />
      </div>
      <small>Without a pair of coordinates, the pin shows the approximate locality.</small>
    </details>
  )
}
export function Host({ church = false, event }: { church?: boolean; event?: Gathering }) {
  const { me, account } = useCommons()
  const [show, toggle] = useState(false)
  const [venue, change] = useState(event?.venue || 'Public')
  const close = () => toggle(false)
  const item = event
  return (
    <>
      <button className="text" onClick={() => (me ? toggle(true) : account())}>
        {item ? 'Edit submission' : church ? 'Submit a church service' : 'Host a gathering'}
      </button>
      {show && (
        <Modal
          title={item ? 'Edit submission' : church ? 'Church service' : 'Host a gathering'}
          close={close}
        >
          {!me?.roles.includes('Host') ? (
            <>
              <p>Choose Host in your account, then submit evidence at Town Hall.</p>
              <button
                className="primary"
                onClick={() => {
                  close()
                  account()
                }}
              >
                My account
              </button>
            </>
          ) : (
            <Form
              cmd="event"
              extra={{ id: item?.id, venue, church, meeting: '', area: '', address: '', source: '' }}
              success="Sent for review"
              label="Submit for review"
              done={close}
            >
              <p>
                A separate reviewer must approve the listing and organizer before publication.{' '}
                <a href="#safety">Visit Town Hall</a>
              </p>
              <Field
                name="title"
                label={church ? 'Parish and service name' : 'Gathering name'}
                value={item?.title}
                required
                max={95}
              />
              <Field
                name="kind"
                label="Category"
                options={church ? ['Mass', 'Service', 'Carols', 'Community'] : kinds}
                value={item?.kind}
              />
              <Field
                name="when"
                type="datetime-local"
                label="Date and time · your device time"
                required
                value={item ? isoLocal(item.when) : ''}
              />
              {!church && (
                <label className="entry">
                  Venue
                  <select value={venue} onChange={(e) => change(e.target.value)}>
                    {['Public', 'Private', 'Online'].map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                </label>
              )}
              {venue === 'Online' ? (
                <Field
                  name="meeting"
                  type="url"
                  label="Meeting link · HTTPS, approved guests only"
                  value={item?.meeting}
                  required
                />
              ) : (
                <>
                  <Locality value={item?.area} />
                  <Field
                    name="address"
                    label={
                      venue === 'Public'
                        ? 'Public venue address'
                        : 'Private address · approved guests only'
                    }
                    required
                    max={230}
                    value={item?.address}
                  />
                </>
              )}
              {venue === 'Public' && (
                <>
                  <Field
                    name="source"
                    type="url"
                    label={'Organizer source · HTTPS' + (church ? ' (required)' : '')}
                    required={church}
                    value={item?.source}
                  />
                  <Point point={item?.point} />
                </>
              )}
              <Field
                name="instructions"
                label="Attendance instructions"
                type="textarea"
                value={item?.instructions}
                max={480}
              />
              <div className="pair">
                <Field
                  name="price"
                  type="number"
                  label="Price in ₹"
                  value={item?.price ?? 0}
                  min={0}
                  required
                />
                <Field
                  name="capacity"
                  type="number"
                  label="Total seats"
                  value={item?.capacity ?? 8}
                  min={1}
                  max={500}
                  required
                />
                <Field
                  name="groupSize"
                  type="number"
                  label="Buddy group size"
                  value={item?.groupSize ?? 1}
                  min={1}
                  max={16}
                  required
                />
                <Field
                  name="eligibility"
                  label="Eligible adults"
                  options={['Adults', 'Students', 'Volunteers']}
                  value={item?.eligibility}
                />
              </div>
              <Checks
                name="languages"
                label="Languages"
                options={languages}
                value={item?.languages || ['English']}
              />
              <Checks name="diet" label="Dietary options" options={diets} value={item?.diet} />
              <Checks
                name="interests"
                label="Activities and interests"
                options={interests}
                value={item?.interests}
              />
              <Tick name="waitlist" value={item?.waitlist ?? true}>
                Enable waitlist
              </Tick>
              <Tick name="accessible" value={item?.accessible}>
                Step-free access
              </Tick>
            </Form>
          )}
        </Modal>
      )}
    </>
  )
}
export function HostList() {
  const { events, me } = useCommons()
  return (
    <>
      {events
        .filter((e) => e.own || me?.admin)
        .map((e) => (
          <details className="fold" key={e.id}>
            <summary>
              {e.title} · {e.status}
            </summary>
            <div className="flow">
              <b>
                {when(e.when)} · {e.available} of {e.capacity} seats left
              </b>
              <small>
                {e.ownerName} · {e.verified ? 'Evidence reviewed' : 'No current review'} · {e.venue}{' '}
                {e.area} · {e.address}
              </small>
              <small>{e.instructions}</small>
              {e.source && (
                <a href={e.source} target="_blank" rel="noreferrer">
                  Check organizer source
                </a>
              )}
              <div className="actions">
                {e.own ? (
                  <>
                    {['rejected', 'pending'].includes(e.status) && <Host church={e.church} event={e} />}
                    {e.status !== 'cancelled' && (
                      <Act
                        label="Cancel gathering"
                        cmd="eventReview"
                        confirm="Cancel this gathering for all guests?"
                        data={{ target: e.id, status: 'cancelled' }}
                      />
                    )}
                  </>
                ) : (
                  e.status !== 'cancelled' && (
                    <>
                      <Act
                        cmd="eventReview"
                        label="Confirm & publish"
                        confirm="Have you checked the venue and schedule with the organizer?"
                        data={{ target: e.id, status: 'published' }}
                      />
                      {e.status === 'pending' && (
                        <Act
                          cmd="eventReview"
                          label="Reject"
                          data={{ target: e.id, status: 'rejected' }}
                        />
                      )}
                      <Act
                        cmd="eventReview"
                        label="Suspend"
                        data={{ target: e.id, status: 'suspended' }}
                      />
                    </>
                  )
                )}
              </div>
              {e.attendees.map((row) => (
                <div key={row.id} className="actions">
                  {row.name} · {row.status}
                  {['requested', 'waitlisted'].includes(row.status) && (
                    <>
                      <Act label="Approve" cmd="seat" data={{ target: row.id, status: 'approved' }} />
                      <Act label="Decline" cmd="seat" data={{ target: row.id, status: 'declined' }} />
                    </>
                  )}
                  {row.status === 'approved' && (
                    <Act
                      label="Release seat"
                      confirm="Cancel this guest’s seat?"
                      cmd="seat"
                      data={{ target: row.id, status: 'cancelled' }}
                    />
                  )}
                  <Act
                    label="Block"
                    cmd="block"
                    confirm="Block this participant and cancel any shared invitations?"
                    data={{ target: row.owner }}
                  />
                </div>
              ))}
            </div>
          </details>
        ))}
    </>
  )
}
