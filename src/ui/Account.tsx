import { useState } from 'react'
import { UserRound } from 'lucide-react'
import { useCommons } from '../api/Commons'
import { Modal } from './Modal'
import { Field, Form, Tick, Checks, Locality, Act, interests, languages, diets, skills } from './Form'
import type { Member } from '../api/contracts'

const zones = [
  ...new Set([
    'Asia/Kolkata',
    Intl.DateTimeFormat().resolvedOptions().timeZone,
    'UTC',
    ...Intl.supportedValuesOf('timeZone'),
  ]),
]
export const coats = { Pine: 0x216044, Cranberry: 0xca3540, Honey: 0xe39827, Lake: 0x2a7ea7 }
function Preferences({ u }: { u?: Member }) {
  return (
    <>
      <Field name="name" label="Display name" value={u?.name} required max={42} />
      <Checks
        name="roles"
        label="Roles · choose at least one"
        value={u?.roles || ['Participant']}
        options={['Participant', 'Host', 'Volunteer', 'Donor']}
      />
      <Locality value={u?.area} optional />
      <Checks
        name="languages"
        label="Preferred languages"
        options={languages}
        value={u?.languages || ['English']}
      />
      <Checks name="interests" label="Interests" options={interests} value={u?.interests} />
      <div className="pair">
        <Field
          name="budget"
          type="number"
          min={0}
          max={100000}
          label="Max ₹ per seat"
          placeholder="No limit"
          value={u?.budget}
        />
        <Field name="diet" label="Dietary need" value={u?.diet} options={['', ...diets]} />
        <Field
          name="time"
          label="Availability · IST"
          value={u?.time}
          options={['Any', 'Morning', 'Afternoon', 'Evening']}
        />
        <Field
          name="radius"
          label="Nearby radius · km"
          type="number"
          value={u?.radius ?? 15}
          min={1}
          max={100}
          required
        />
        <Field name="coat" label="Avatar coat" value={u?.coat} options={Object.keys(coats)} />
        <Field name="zone" label="Advent timezone" value={u?.zone} options={zones} />
      </div>
      <Tick name="student" value={u?.student}>
        I’m a student
      </Tick>
      <Tick name="accessible" value={u?.accessible}>
        Require step-free access
      </Tick>
      <Tick name="notify" value={u?.notify ?? true}>
        Show activity notifications in my account
      </Tick>
      <Tick name="buddy" value={u?.buddy}>
        Allow opt-in buddy groups at approved events
      </Tick>
      <Tick name="adapt" value={u?.adapt}>
        Personalize my Advent prompts
      </Tick>
      <Tick name="lowMobility" value={u?.lowMobility}>
        Prefer activities I can do at home
      </Tick>
      <Tick name="quiet" value={u?.quiet}>
        Prefer quieter activities
      </Tick>
      <Tick name="volunteer" value={u?.volunteer}>
        Available to volunteer near my locality
      </Tick>
      <Checks name="skills" label="Volunteer capabilities" options={skills} value={u?.skills} />
      <small>
        Hosts see requesters’ display names. Buddy groups see names only after consent. Locality and
        preferences are private. Check-ins and notifications expire after 30 days. Private Advent
        entries expire after 400 days.
      </small>
    </>
  )
}
function Activity({ u }: { u: Member }) {
  const s = useCommons()
  const seats = s.events.filter((e) => e.seat)
  const tasks = s.cases.filter((c) => c.assigned || c.helping || c.own)
  return (
    <>
      <h3>Activity</h3>
      <div className="activity">
        <a href="#safety">Invitations and bookings · {seats.length}</a>
        {seats.map((e) => (
          <small key={e.id}>
            {e.title} · {e.seat?.status}
          </small>
        ))}
        <a href="#paws">Animal reports and tasks · {tasks.length}</a>
        {tasks.map((c) => (
          <small key={c.id}>
            {c.animal} · {c.area} · {c.status}
          </small>
        ))}
        <a href="#paws">Care-kit pledges · {s.pledges.length}</a>
        <a href="#advent">
          Advent ·{' '}
          {s.progress.filter((r) => r.status === 'completed' && r.year === s.calendar.year).length}{' '}
          ornaments
        </a>
        <a href="#safety">My reports · {s.reports.filter((r) => r.owner === u.id).length}</a>
      </div>
      <div className="line">
        <h3>Notifications</h3>
        {s.notices.some((n) => !n.read) && <Act cmd="read" label="Mark read" />}
      </div>
      {s.notices.length === 0 && <p>No updates yet.</p>}
      {s.notices.slice(0, 20).map((n) => (
        <a key={n.id} href={'#' + n.parent}>
          {n.read ? '' : '● '}
          {n.message}
        </a>
      ))}
      {s.metrics && (
        <details>
          <summary>Pilot metrics</summary>
          {Object.entries(s.metrics).map(([k, v]) => (
            <p key={k}>
              {k} · {v ?? 'No observations'}
            </p>
          ))}
        </details>
      )}
    </>
  )
}
export function Account() {
  const { me, notices, account, accountOpen, closeAccount } = useCommons()
  const [signup, register] = useState(false),
    [edit, editing] = useState(false)
  function close() {
    closeAccount()
    register(false)
    editing(false)
  }
  return (
    <>
      <button title={me ? 'My account' : 'Sign in'} onClick={account} className="square account">
        <UserRound />
        {notices.some((n) => !n.read) && <i aria-label="Unread notifications" />}
      </button>
      {accountOpen && (
        <Modal
          title={me ? (edit ? 'Your profile' : me.name) : signup ? 'Join the Commons' : 'Sign in'}
          close={close}
        >
          {me ? (
            <>
              <div className="line">
                <button className="text" onClick={() => editing(!edit)}>
                  {edit ? 'My activity' : 'Edit profile'}
                </button>
                <Act cmd="logout" label="Sign out" done={close} success="Signed out" />
              </div>
              {edit ? (
                <>
                  <Form cmd="profile" label="Save profile" done={() => editing(false)}>
                    <Preferences u={me} />
                  </Form>
                  <details>
                    <summary>Delete account</summary>
                    <p>
                      Your bookings, posted gatherings, reports and private records will be removed.
                      Moderation audit entries retain opaque references.
                    </p>
                    <Form
                      cmd="delete"
                      label="Permanently delete"
                      done={close}
                      success="Account deleted"
                    >
                      <Field name="password" label="Confirm password" type="password" required />
                      <Tick name="confirm" required>
                        I understand this is permanent
                      </Tick>
                    </Form>
                  </details>
                </>
              ) : (
                <Activity u={me} />
              )}
            </>
          ) : (
            <>
              <button type="button" className="text" onClick={() => register(!signup)}>
                {signup ? 'Already a member? Sign in' : 'Create an account'}
              </button>
              <Form
                key={String(signup)}
                cmd={signup ? 'register' : 'login'}
                label={signup ? 'Create account' : 'Sign in'}
                done={close}
                success="Welcome to the Commons"
              >
                <Field name="login" label="Username" required max={32} />
                <Field
                  name="password"
                  label="Password · 12 or more characters"
                  type="password"
                  required
                  max={128}
                />
                {signup && (
                  <>
                    <Tick name="adult" required>
                      I am 18 or older
                    </Tick>
                    <Preferences />
                  </>
                )}
              </Form>
            </>
          )}
        </Modal>
      )}
    </>
  )
}
