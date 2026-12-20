import { useState } from 'react'
import { needs, rescue } from './data'
import { useCommons } from '../../api/Commons'
import type { Animal } from '../../api/contracts'
import {
  Act,
  Field,
  Form,
  Locality,
  skills,
  Photo,
  Attachment,
  items,
  when,
  isoLocal,
} from '../../ui/Form'
import { Report } from '../../ui/Report'
import { Point } from '../table/Host'

function AnimalReport({ done }: { done: () => void }) {
  const { me, account } = useCommons()
  return (
    <>
      {me ? (
        <Form cmd="animal" label="Submit report" success="Animal report recorded" done={done}>
          <Locality value={me.area} />
          <div className="pair">
            <Field name="animal" label="Animal" options={['Dog', 'Cat', 'Other']} />
            <Field
              name="condition"
              label="Observed condition"
              options={['Needs food', 'Needs shelter', 'Needs water', 'Distressed', 'Injured']}
            />
          </div>
          <Field
            name="observed"
            label="Observed at · device time"
            type="datetime-local"
            required
            value={isoLocal(Date.now())}
          />
          <Field
            name="description"
            type="textarea"
            label="Description for the care team"
            required
            placeholder="Colour, size and visible needs. Avoid precise addresses."
            max={800}
          />
          <Photo />
          <small>
            Your locality and needs are public. Descriptions and photos are limited to the care team,
            reporter and reviewers.
          </small>
          <Field name="task" label="Requested help" options={skills} />
          <div className="pair">
            <Field name="item" label="Needed item" options={items} />
            <Field type="number" name="amount" label="Units" min={1} max={100} value={1} required />
          </div>
        </Form>
      ) : (
        <button className="primary" onClick={account}>
          Sign in to report an animal
        </button>
      )}
    </>
  )
}
function Case({ c, donate = false }: { c: Animal; donate?: boolean }) {
  const { me, account } = useCommons(),
    target = c.id
  const active = !['RESOLVED', 'CANCELLED', 'MERGED'].includes(c.status) && !c.hidden
  const leader = c.assigned || me?.admin
  const actions = [
    'UPDATE',
    'ESCALATED',
    ...(leader && c.worker ? ['IN PROGRESS', 'RELEASE'] : []),
    ...(leader ? ['RESOLVED'] : []),
    ...(c.own || me?.admin ? ['CANCELLED'] : []),
  ]
  return (
    <details className="fold">
      <summary>
        {c.urgent ? 'Urgent · ' : ''}
        {c.animal} · {c.area} · {c.condition}
      </summary>
      <div className="flow">
        <b>
          {c.status} · Priority {c.priority}/100 {c.manual != null ? '(reviewer)' : ''}
        </b>
        <small>
          Observed {when(c.observed)} · {c.task}
          {c.km !== null ? ' · ' + c.km + ' km' : ''}
        </small>
        <p>{c.description}</p>
        <small>
          Need {c.amount} × {c.item} · {c.stock} listed nearby · {c.promised} pledged including{' '}
          {c.supplied} delivered.
        </small>
        {c.urgent && <b>Contact a qualified rescue team. Reporting here does not dispatch help.</b>}
        {c.reviewed &&
          active &&
          donate &&
          (!me?.roles.includes('Donor') ? (
            <button onClick={account} className="text">
              Enable Donor in your profile
            </button>
          ) : c.pledge?.status === 'promised' ? (
            <Act
              label="Withdraw pledge"
              cmd="fulfill"
              data={{ target, pledge: c.pledge.id, status: 'withdrawn' }}
            />
          ) : !c.pledge || c.pledge.status === 'withdrawn' ? (
            c.promised < c.amount ? (
              <Form cmd="pledge" label="Pledge supplies" extra={{ target }}>
                <Field
                  name="amount"
                  type="number"
                  label="Units to provide"
                  min={1}
                  max={c.amount - c.promised}
                  value={1}
                  required
                />
              </Form>
            ) : (
              <p>Fully pledged.</p>
            )
          ) : (
            <small>Your pledge was received.</small>
          ))}
        {!donate && active && (
          <>
            {!c.reviewed ? (
              <small>Waiting for moderator review before volunteer assignment.</small>
            ) : c.eligible && !c.assigned && !c.helping ? (
              <Act
                label={c.hasPrimary ? 'Join as helper' : 'Claim task'}
                cmd={c.hasPrimary ? 'help' : 'claim'}
                data={{ target }}
              />
            ) : (
              !c.eligible && (
                <button className="text" onClick={account}>
                  Set volunteer skills, availability and radius
                </button>
              )
            )}
            <small>
              {c.worker ? 'Primary · ' + c.worker + ' · ' : ''}
              {c.helpers} helpers
            </small>
            {c.pledges
              ?.filter((p) => p.status === 'promised')
              .map((p) => (
                <Act
                  key={p.id}
                  cmd="fulfill"
                  label={'Confirm delivery · ' + p.name + ' × ' + p.amount}
                  data={{ target, pledge: p.id, status: 'fulfilled' }}
                  confirm="Confirm you received these supplies?"
                />
              ))}
            {(leader || c.own || c.helping) && (
              <Form cmd="case" label="Update case" extra={{ target }}>
                <Field name="status" label="Next step" options={actions} />
                <Field name="reason" label="Update or resolution reason" required max={380} />
                <Photo />
              </Form>
            )}
            {me?.admin && (
              <>
                <Form cmd="triage" label="Review need" extra={{ target }}>
                  <Field
                    name="manual"
                    type="number"
                    label="Priority override · optional"
                    min={0}
                    max={100}
                  />
                  <Field name="reason" label="Review notes" required max={220} />
                </Form>
                {c.duplicates?.map((d) => (
                  <section key={d.id}>
                    <p>Possible duplicate · {d.description}</p>
                    <Act
                      cmd="merge"
                      label="Merge into this other case"
                      confirm="Have you checked both reports? Preserve history and move assignment?"
                      data={{ target, into: d.id }}
                    />
                  </section>
                ))}
              </>
            )}
          </>
        )}
        {!donate && me?.admin && c.hidden && (
          <Act label="Restore report" cmd="restore" data={{ target }} />
        )}
        {!donate && (me?.admin || c.own) && ['RESOLVED', 'CANCELLED'].includes(c.status) && (
          <Form cmd="case" label="Reopen" extra={{ target, status: 'REOPEN' }}>
            <Field name="reason" label="Reason" required />
          </Form>
        )}
        {c.timeline?.map((t, i) => (
          <small key={i}>
            {when(t.at)} · {t.name} · {t.message} <Attachment id={t.photo} />
          </small>
        ))}
        <Report kind="case" target={target} />
      </div>
    </details>
  )
}
function Resources() {
  const { resources, me } = useCommons()
  return (
    <>
      <a className="text" href="#map">
        Explore public resources →
      </a>
      <a href={rescue.url} target="_blank" rel="noreferrer">
        {rescue.name} · Hebbal ↗
      </a>
      {resources.map((r) => (
        <section key={r.id} className="flow">
          <a href={r.source} target="_blank" rel="noreferrer">
            {r.title} · {r.area} · {r.kind} ↗
          </a>
          <small>
            {r.stock} × {r.item} · {r.status}
          </small>
          {(me?.admin || me?.id === r.owner) && (
            <Form cmd="stock" label="Update stock" extra={{ target: r.id }}>
              <Field
                name="stock"
                type="number"
                label="Current available units"
                min={0}
                max={10000}
                required
                value={r.stock}
              />
            </Form>
          )}
          <div className="actions">
            {me?.admin &&
              ['approved', 'suspended'].map((status) => (
                <Act
                  key={status}
                  label={status === 'approved' ? 'Publish' : 'Suspend'}
                  cmd="resourceReview"
                  data={{ target: r.id, status }}
                />
              ))}
            <Report kind="resource" target={r.id} />
          </div>
        </section>
      ))}
      {me && (me.admin || me.roles.includes('Volunteer')) && (
        <details className="fold">
          <summary>Submit a public resource</summary>
          <Form cmd="resource" label="Submit resource">
            <small>Requires reviewed partner evidence at Town Hall.</small>
            <Field name="title" label="Organization / site" required max={80} />
            <Locality />
            <Field
              name="kind"
              label="Type"
              options={['Shelter', 'Feeding station', 'Water point', 'Welfare partner']}
            />
            <Field name="source" label="Public source URL" type="url" required />
            <Field name="item" label="Available item" options={items} />
            <Field name="stock" label="Available units" type="number" min={0} required />
            <Point />
          </Form>
        </details>
      )}
    </>
  )
}
export default function Paws() {
  const [i, choose] = useState(/food|tasks/.test(location.hash) ? 1 : 0)
  const [filter, set] = useState(location.hash.includes('food') ? 'Needs food' : 'All reports')
  const { weather, cases, pledges } = useCommons()
  const list = cases.filter((c) =>
    i === 3
      ? c.reviewed && !c.hidden && !['CANCELLED', 'MERGED', 'RESOLVED'].includes(c.status)
      : filter === 'My tasks'
        ? c.own || c.assigned || c.helping
        : filter === 'Eligible'
          ? c.eligible
          : filter === 'Needs food'
            ? c.condition === 'Needs food'
            : true,
  )
  return (
    <>
      <small>
        Injured or distressed animal? Call <a href={'tel:' + rescue.phone}>CUPA {rescue.phone}</a> ·{' '}
        <a href={rescue.url} target="_blank" rel="noreferrer">
          Check hours ↗
        </a>
        . No automatic dispatch.
      </small>
      <div className="needs">
        {needs.map(({ icon: Icon, name }, n) => (
          <button key={name} aria-pressed={i === n} onClick={() => choose(n)}>
            <Icon />
            {name}
          </button>
        ))}
      </div>
      <section className="case">
        {i === 0 ? (
          <AnimalReport
            done={() => {
              set('My tasks')
              choose(1)
            }}
          />
        ) : i === 2 ? (
          <Resources />
        ) : (
          <>
            {i === 1 ? (
              <>
                <small>
                  {weather
                    ? 'Bengaluru · feels like ' +
                      weather.feels +
                      '°C · precipitation ' +
                      weather.rain +
                      ' mm · ' +
                      when(weather.at)
                    : 'Weather unavailable. Priority excludes exposure until conditions refresh.'}{' '}
                  ·{' '}
                  <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
                    Open-Meteo
                  </a>
                </small>
                <select aria-label="Filter cases" value={filter} onChange={(e) => set(e.target.value)}>
                  {['All reports', 'My tasks', 'Eligible', 'Needs food'].map((f) => (
                    <option key={f}>{f}</option>
                  ))}
                </select>
              </>
            ) : (
              <>
                <small>Reviewed requests only. Pledge items directly, without payment.</small>
                {pledges.map((p) => (
                  <small key={p.id}>
                    {cases.find((c) => c.id === p.parent)?.area || 'Case'} · {p.amount} units ·{' '}
                    {p.status}
                  </small>
                ))}
              </>
            )}
            {!list.length && (
              <p>No {i === 3 ? 'reviewed care-kit requests' : 'matching reports'} yet.</p>
            )}
            {list.map((c) => (
              <Case key={c.id} c={c} donate={i === 3} />
            ))}
          </>
        )}
      </section>
    </>
  )
}
