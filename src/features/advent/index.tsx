import { useState } from 'react'
import { Modal } from '../../ui/Modal'
import { Pixel } from '../../assets/Pixel'
import { challenges } from './data'
import { useCommons } from '../../api/Commons'
import { Form, Field, Tick, Photo, Attachment, Act, Share } from '../../ui/Form'
export default function Advent() {
  const [day, reveal] = useState(0),
    [variant, change] = useState(0),
    [journey, open] = useState(false)
  const { progress, calendar, me, account } = useCommons()
  const year = calendar.year,
    month = progress.filter((r) => r.year === year)
  const completed = month.filter((r) => r.status === 'completed')
  const prior = month.find((r) => r.day === day)
  const atHome = [
    'Write a kind message at home. Sending it is optional.',
    'Make a small drawing of something you appreciate.',
    'Write a note of encouragement for yourself.',
    'Name three people who made you feel welcome.',
    'Make up a quiet winter story.',
    'Think about a moment of kindness you want to repeat.',
  ]
  const themes: Record<string, string[]> = {
    Animals: [
      'Thank a local animal welfare volunteer.',
      'Look up a verified local shelter.',
      'Check whether a partner needs supplies on Paw Noël.',
    ],
    Cooking: [
      'Write down a favourite recipe to share.',
      'Create an inclusive menu for a friend.',
      'Ask someone about their favourite comfort food.',
    ],
    Music: [
      'Share a favourite song with someone.',
      'Make a tiny playlist for a friend.',
      'Learn a tune from another tradition.',
    ],
    Games: [
      'Invite someone to a game of trivia.',
      'Try an arcade icebreaker.',
      'Design a simple puzzle for a friend.',
    ],
    Art: ['Sketch your favourite place.', 'Make a paper ornament.', 'Draw a tiny thank-you card.'],
    Volunteering: [
      'Check the public resources at Paw Noël.',
      'Learn about a local community group.',
      'Offer help with a small task.',
    ],
    Conversation: [
      'Ask a friend about a favourite memory.',
      'Invite someone to a virtual event.',
      'Share a story about a small kindness.',
    ],
  }
  const home = me?.lowMobility || me?.quiet || me?.accessible
  const tailored = home ? atHome : me?.interests.flatMap((i) => themes[i] || []) || []
  const personal =
    me?.adapt && tailored.length && ((home && day % 2 === 0) || day % 3 === 2)
      ? tailored[Math.floor(day / 3) % tailored.length]
      : null
  const options = [
    personal || challenges[day - 1],
    personal ? challenges[day - 1] : atHome[day % atHome.length],
    'Offline · ' + atHome[(day + 2) % atHome.length],
    'Pause and name a small moment of kindness.',
  ]
  const challenge = prior && prior.variant === variant ? prior.challenge : options[variant]
  const close = () => reveal(0)
  return (
    <>
      <p>{me ? 'December ' + year + ' · ' + me.zone : 'Sign in to open your December doors.'}</p>
      <div className="calendar">
        {challenges.map((_, i) => {
          const r = month.find((d) => d.day === i + 1)
          return (
            <button
              key={i}
              title={r?.status}
              aria-label={'December ' + (i + 1)}
              disabled={!!me && i >= calendar.unlocked}
              aria-pressed={i + 1 === day}
              onClick={() => {
                if (!me) {
                  account()
                  return
                }
                reveal(i + 1)
                change(r?.variant || 0)
              }}
            >
              {r?.status === 'completed' ? '✓' : i + 1}
            </button>
          )
        })}
      </div>
      <button className="treeLabel text" onClick={() => (me ? open(true) : account())}>
        <Pixel name="pine" />
        My tree · {completed.length} ornaments
      </button>
      {day > 0 && me && (
        <Modal title={'December ' + day} close={close}>
          <h3>{challenge}</h3>
          <button className="text" onClick={() => change((variant + 1) % 4)}>
            Replace challenge
          </button>
          <Form cmd="advent" label="Save entry" done={close} extra={{ day, challenge, variant }}>
            <Field
              type="textarea"
              label="Private reflection (optional)"
              name="reflection"
              max={1800}
              value={prior?.reflection}
            />
            <Photo />
            <Attachment id={prior?.photo} />
            {prior?.photo && <Tick name="clear">Remove previous photo</Tick>}
            <Field
              label="Progress"
              name="status"
              options={['completed', 'saved', 'skipped']}
              value={prior?.status}
            />
          </Form>
          <Act
            label="Skip today"
            cmd="advent"
            data={{ day, challenge, variant, status: 'skipped', reflection: prior?.reflection || '' }}
            done={close}
          />
        </Modal>
      )}
      {journey && (
        <Modal
          title={calendar.unlocked === 24 ? 'Christmas Kindness Journey' : 'My Christmas tree'}
          close={() => open(false)}
        >
          <div className="ornaments">
            <Pixel name="pine" />
            {completed.map((r, i) => (
              <span
                key={r.day}
                title={r.challenge}
                style={{
                  left: 50 + Math.sin(i * 2.4) * (10 + Math.floor(i / 5) * 4) + '%',
                  top: 28 + Math.floor(i / 5) * 13 + '%',
                }}
              >
                <Pixel name={i % 2 ? 'star' : 'heart'} />
              </span>
            ))}
          </div>
          <p>{completed.length} of 24 completed</p>
          {month
            .sort((a, b) => a.day - b.day)
            .map((r) => (
              <details key={r.day}>
                <summary>
                  Day {r.day} · {r.status}
                </summary>
                <p>{r.challenge}</p>
                <p>{r.reflection}</p>
                <Attachment id={r.photo} />
              </details>
            ))}
          {calendar.unlocked === 24 && (
            <Share
              title="My Kindness Journey"
              detail={'I completed ' + completed.length + ' acts of kindness this December.'}
            />
          )}
        </Modal>
      )}
    </>
  )
}
