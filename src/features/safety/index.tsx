import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { useCommons } from '../../api/Commons'
import { Form, Field, Photo, Attachment, Act, when } from '../../ui/Form'
import { HostList } from '../table/Host'
import { Event } from '../table/Event'

function Verification() {
  const { verifications, me } = useCommons()
  return (
    <>
      {verifications.map((v) => (
        <section className="flow" key={v.id}>
          <b>
            {v.name} · {v.status}
          </b>
          <small>{v.evidence}</small>
          <Attachment id={v.photo} />
          {v.expires && v.status === 'approved' && <small>Expires {when(v.expires)}</small>}
          <small>{v.note}</small>
          {me?.admin && v.owner !== me.id && (
            <Form cmd="verifyReview" extra={{ target: v.id }} label="Record review">
              <Field name="status" label="Decision" options={['approved', 'rejected', 'revoked']} />
              <Field name="note" label="Reason (visible to applicant)" max={200} required />
            </Form>
          )}
        </section>
      ))}
      {me?.roles.some((r) => ['Host', 'Volunteer'].includes(r)) ? (
        <Form cmd="verify" label="Submit evidence" success="Evidence sent for review">
          <Field
            name="evidence"
            label="Organization, public source and evidence of your role"
            type="textarea"
            required
            max={700}
          />
          <Photo />
          <small>
            Visible to reviewers. Avoid identity documents. Resubmission replaces previous evidence and
            pauses publication until review.
          </small>
        </Form>
      ) : (
        <p>Select Host or Volunteer in your profile to submit evidence.</p>
      )}
      <small>
        Organizational review is not a background check. A verified profile cannot guarantee safety.
      </small>
    </>
  )
}
function CheckIns() {
  const { me, contacts, checkins, events } = useCommons()
  const bookings = events.filter(
    (e) => e.seat?.status === 'approved' && e.status === 'published' && e.when + 86400000 > Date.now(),
  )
  const trusted = contacts.filter((c) => !c.incoming && c.status === 'accepted')
  return (
    <>
      <small>
        Optional check-ins appear in your activity. This is not emergency monitoring. No live location
        is shared.
      </small>
      <Form cmd="contact" label="Invite trusted contact" success="Contact request sent">
        <Field name="login" label="Their Commons username" required max={32} />
      </Form>
      {contacts.map((c) => (
        <div className="actions" key={c.id}>
          <span>
            {c.name} · {c.incoming ? 'Trusts you' : 'Your contact'} · {c.status}
          </span>
          {c.incoming && c.status === 'pending' && (
            <Act label="Accept" cmd="contactReply" data={{ target: c.id, accept: true }} />
          )}
          <Act
            label={c.status === 'accepted' ? 'Remove' : 'Decline'}
            cmd="contactReply"
            data={{ target: c.id, accept: false }}
          />
          <Act
            label="Block"
            cmd="block"
            data={{ target: c.other }}
            confirm="Block contact and cancel any shared invitations?"
          />
        </div>
      ))}
      {!bookings.length && <p>Check-ins become available after a host approves your seat.</p>}
      {bookings.map((e) => (
        <section className="flow" key={e.id}>
          <b>
            {e.title} · {checkins.find((c) => c.parent === e.id)?.state || 'No check-in yet'}
          </b>
          <Form cmd="checkin" label="Confirm update" extra={{ target: e.id }}>
            <Field name="state" label="Update" options={['Arrived', 'Departed', 'Share event']} />
            <label className="entry">
              Optional sharing
              <select name="contact">
                <option value="">Only me</option>
                {trusted.map((c) => (
                  <option key={c.id} value={c.other}>
                    Send to {c.name}
                  </option>
                ))}
              </select>
            </label>
            <small>
              Choosing a contact sends your display name, gathering title, time and update to their
              in-app inbox.
            </small>
          </Form>
          <Form cmd="checkin" label="Set in-app reminder" extra={{ state: 'Reminder', target: e.id }}>
            <Field
              name="minutes"
              type="number"
              label="Remind me in minutes"
              value={30}
              min={1}
              max={1440}
              required
            />
            <small>Check your account after the interval. No SMS or background push.</small>
          </Form>
        </section>
      ))}
      {me && !me.notify && (
        <small>
          General notifications are off. Explicit reminders and consented updates still appear in your
          account.
        </small>
      )}
    </>
  )
}
function Reports() {
  const { me, reports, blocks } = useCommons()
  return (
    <>
      <Form cmd="report" label="Send report" success="Sent for review">
        <Field
          name="kind"
          label="Concern"
          options={['other', 'event', 'member', 'church', 'resource', 'case']}
        />
        <Field name="target" label="Name or record reference" required max={80} />
        <Field name="reason" label="What happened?" type="textarea" required />
        <Photo />
      </Form>
      {reports.map((r) => (
        <section key={r.id} className="flow">
          <h3>
            {r.kind} · {r.status}
          </h3>
          <small>{r.target}</small>
          <p>{r.reason}</p>
          <Attachment id={r.photo} />
          <small>{r.note}</small>
          {me?.admin && r.owner !== me.id && (
            <Form cmd="moderate" extra={{ target: r.id }} label="Record decision">
              <Field
                name="status"
                label="Status"
                options={[
                  'reviewing',
                  'resolved',
                  'dismissed',
                  ...(['case', 'resource', 'event'].includes(r.kind) ? ['suspended'] : []),
                ]}
              />
              <Field name="note" label="Decision visible to reporter" type="textarea" required />
            </Form>
          )}
        </section>
      ))}
      {blocks.map((v) => (
        <Act key={v.id} cmd="block" label={'Unblock ' + v.name} data={{ target: v.id, remove: true }} />
      ))}
    </>
  )
}
export default function Safety() {
  const { me, account, events } = useCommons()
  const [row, toggle] = useState(1)
  const seats = events.filter((e) => e.seat)
  return (
    <>
      <p>
        For emergencies in India, call <a href="tel:112">112</a>.{' '}
        <a
          href="https://www.mha.gov.in/emergency-response-support-system-erss"
          target="_blank"
          rel="noreferrer"
        >
          Emergency services ↗
        </a>
      </p>
      <div className="ledger">
        {['Host verification', 'Controlled invitations', 'Safety check-ins', 'Report a concern'].map(
          (title, i) => (
            <section key={title}>
              <button
                className="line"
                aria-expanded={row === i}
                onClick={() => toggle(row === i ? -1 : i)}
              >
                <b>0{i + 1}</b>
                {title}
                <ChevronDown />
              </button>
              {row === i && (
                <div className="flow">
                  {!me ? (
                    <button className="primary" onClick={account}>
                      Sign in to continue
                    </button>
                  ) : i === 0 ? (
                    <Verification />
                  ) : i === 1 ? (
                    <>
                      {seats.length === 0 && (
                        <a className="text" href="#table">
                          Find a celebration →
                        </a>
                      )}
                      {seats.map((e) => (
                        <details className="fold" key={e.id}>
                          <summary>
                            {e.title} ·{' '}
                            {e.active ? e.seat?.status : e.status === 'published' ? 'Past' : e.status}
                          </summary>
                          <div className="flow">
                            <b>{when(e.when)}</b>
                            <Event item={e} />
                          </div>
                        </details>
                      ))}
                      <HostList />
                    </>
                  ) : i === 2 ? (
                    <CheckIns />
                  ) : (
                    <Reports />
                  )}
                </div>
              )}
            </section>
          ),
        )}
      </div>
    </>
  )
}
