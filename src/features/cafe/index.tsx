import { useState } from 'react'
import { Coffee } from 'lucide-react'
import { feelings, prompts } from './data'
import { useCommons } from '../../api/Commons'
import { Act } from '../../ui/Form'
import { Report } from '../../ui/Report'
export function Icebreaker() {
  const [index, show] = useState(0),
    [muted, mute] = useState(false)
  return (
    <div className="flow">
      {!muted && <p>{prompts[index]}</p>}
      <div className="actions">
        {!muted && (
          <button className="text" onClick={() => show((index + 1) % prompts.length)}>
            Skip
          </button>
        )}
        <button className="text" onClick={() => mute(!muted)}>
          {muted ? 'Show prompt' : 'Mute prompts'}
        </button>
        <Report kind="other" target={'Prompt ' + (index + 1)} />
      </div>
    </div>
  )
}
export default function Cafe() {
  const [choice, select] = useState('')
  const { events, social, me, account, act } = useCommons()
  const seats = events.filter((e) => e.seat?.status === 'approved' && e.active && e.groupSize > 1)
  const muted = social.some((r) => r.parent === 'cafe')
  const options = events
    .filter(
      (e) =>
        !e.church &&
        e.active &&
        e.available &&
        (!me || e.recommended) &&
        !social.some((r) => r.parent === e.id) &&
        (!e.seat || e.seat.status === 'cancelled'),
    )
    .sort(
      (a, b) =>
        Number(b.venue === 'Online' || b.capacity <= 6 || b.kind === 'Quiet table') -
          Number(a.venue === 'Online' || a.capacity <= 6 || a.kind === 'Quiet table') ||
        b.score - a.score,
    )
  return (
    <>
      <p>How do you feel about joining a celebration?</p>
      <div className="feelings">
        {feelings.map((m) => (
          <button key={m} onClick={() => select(m === 'Skip' ? '' : m)} aria-pressed={m === choice}>
            {m}
          </button>
        ))}
      </div>
      <small>Optional and private. Your choice stays on this screen.</small>
      {choice && !muted && (
        <div className="flow">
          {me && !options.length && (
            <Act label="Mute suggestions" cmd="social" data={{ target: 'cafe', choice: 'mute' }} />
          )}
          {options.length ? (
            <>
              <a href={'#table?event=' + options[0].id} className="text">
                {options[0].title} · {options[0].venue} →
              </a>
              {me && (
                <div className="actions">
                  <Act
                    label="Another suggestion"
                    cmd="social"
                    data={{ target: options[0].id, choice: 'dismiss' }}
                  />
                  <Act
                    label="Mute suggestions"
                    cmd="social"
                    data={{ target: 'cafe', choice: 'mute' }}
                  />
                </div>
              )}
            </>
          ) : (
            <a className="text" href="#table?venue=Online">
              Browse online options →
            </a>
          )}
        </div>
      )}
      {social.map((r) => (
        <Act
          key={r.id}
          cmd="social"
          label={
            r.parent === 'cafe'
              ? 'Unmute suggestions'
              : 'Restore ' + (events.find((e) => e.id === r.parent)?.title || 'suggestion')
          }
          data={{ target: r.parent, choice: 'restore' }}
        />
      ))}
      <h3>At your own pace</h3>
      <details open={choice === feelings[0]}>
        <summary>
          <Coffee />
          Meet a celebration buddy
        </summary>
        <div className="flow">
          {!me ? (
            <button className="text" onClick={account}>
              Sign in for opt-in groups
            </button>
          ) : (
            <>
              <p>
                Share your display name only with consenting guests at the same approved gathering.
                Groups match time, interests and language.
              </p>
              <button className="text" onClick={() => void act('profile', { ...me, buddy: !me.buddy })}>
                {me.buddy ? 'Withdraw from all buddy groups' : 'Enable buddy groups'}
              </button>
              {!seats.length && (
                <a className="text" href="#table">
                  Find a gathering first →
                </a>
              )}
              {me.buddy &&
                seats.map((e) => (
                  <div key={e.id} className="flow">
                    <b>{e.title}</b>
                    <Act
                      label={e.seat!.group ? 'Leave group' : 'Join group'}
                      cmd="seat"
                      data={{ target: e.seat!.id, status: e.seat!.group ? 'withdraw' : 'group' }}
                    />
                    {e.seat!.group && !e.groupMembers.length && (
                      <small>Waiting for compatible guests at this event.</small>
                    )}
                    {e.groupMembers.map((m) => (
                      <div className="actions" key={m.id}>
                        {m.name}
                        <Act
                          cmd="block"
                          label="Block"
                          data={{ target: m.id }}
                          confirm="Block this person and cancel invitations with them?"
                        />
                        <Report kind="member" target={m.id} />
                      </div>
                    ))}
                  </div>
                ))}
            </>
          )}
          <Icebreaker />
        </div>
      </details>
      <a className="text" href="#table?kind=Quiet%20table">
        <Coffee /> Join a quiet table
      </a>
      <a className="text" href="#table?venue=Online">
        <Coffee /> Try an online activity
      </a>
    </>
  )
}
