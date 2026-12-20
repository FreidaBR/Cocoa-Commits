import { useEffect, useRef, useState } from 'react'
import { useCommons } from '../../api/Commons'
import { Pixel } from '../../assets/Pixel'
import { Modal } from '../../ui/Modal'
import { games } from './data'
import { Act, Form, Field, Tick } from '../../ui/Form'
import { Icebreaker } from '../cafe'
function shuffle<T>(cards: T[]) {
  const result = [...cards]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
type Round = { finish: (points: number) => void }
function Snowball({ finish }: Round) {
  const [cell, move] = useState(4),
    [points, hit] = useState(0),
    [seconds, tick] = useState(20)
  const score = useRef(0)
  useEffect(() => {
    const end = Date.now() + 20000
    const timer = setInterval(() => {
      const left = Math.ceil((end - Date.now()) / 1000)
      tick(left)
      if (left <= 0) {
        clearInterval(timer)
        finish(score.current)
      }
    }, 200)
    const jump = setInterval(() => move((i) => (i + 1 + Math.floor(Math.random() * 8)) % 9), 950)
    return () => {
      clearInterval(jump)
      clearInterval(timer)
    }
  }, [finish])
  return (
    <>
      <p>
        Hit the star · {seconds}s · {points} hits
      </p>
      <div className="playgrid">
        {Array.from({ length: 9 }, (_, i) => (
          <button
            key={i}
            aria-label={i === cell ? 'Target' : 'Snow ' + (i + 1)}
            onClick={() => {
              if (i === cell) {
                score.current++
                hit(score.current)
                move((i + 1 + Math.floor(Math.random() * 8)) % 9)
              }
            }}
          >
            {i === cell && <Pixel name="star" />}
          </button>
        ))}
      </div>
    </>
  )
}
function Memory({ finish }: Round) {
  const [deck] = useState(() =>
    shuffle(['star', 'pine', 'house', 'heart', 'star', 'pine', 'house', 'heart'] as const),
  )
  const [up, turn] = useState<number[]>([]),
    [pairs, mark] = useState<number[]>([]),
    [round, count] = useState(0)
  useEffect(() => {
    if (up.length !== 2) return
    const timer = setTimeout(() => {
      if (deck[up[0]] === deck[up[1]]) {
        mark([...pairs, ...up])
        if (pairs.length === 6) finish(Math.max(1, 104 - (round + 1) * 4))
      }
      count(round + 1)
      turn([])
    }, 640)
    return () => clearTimeout(timer)
  }, [up, deck, pairs, round, finish])
  return (
    <>
      <p>
        {pairs.length / 2} of 4 pairs · {round} turns
      </p>
      <div className="playgrid memory">
        {deck.map((c, i) => {
          const shown = up.includes(i) || pairs.includes(i)
          return (
            <button
              key={i}
              aria-label={shown ? c : 'Gift ' + (i + 1)}
              disabled={shown || up.length === 2}
              onClick={() => turn([...up, i])}
            >
              {shown ? <Pixel name={c} /> : '?'}
            </button>
          )
        })}
      </div>
    </>
  )
}
const questions = [
  ['What is a group of singers called?', 'Choir', 'Orchard', 'Atlas'],
  ['Which tree keeps its needles through winter?', 'Pine', 'Maple', 'Apple'],
  ['How many points does a classic snow crystal have?', 'Six', 'Five', 'Eight'],
  ['Which spice comes from tree bark?', 'Cinnamon', 'Pepper', 'Nutmeg'],
  ['Which month comes after December?', 'January', 'November', 'March'],
  ['What does a lantern give off?', 'Light', 'Snow', 'Rain'],
  ['What is a song sung at Christmas called?', 'Carol', 'Sonnet', 'Limerick'],
  ['Which craft folds paper into shapes?', 'Origami', 'Pottery', 'Weaving'],
]
function Trivia({ finish }: Round) {
  const [cards] = useState(() =>
    shuffle(questions).map(([question, ...answers]) => ({
      question,
      answers: shuffle(answers),
      correct: answers[0],
    })),
  )
  const [i, next] = useState(0),
    [score, add] = useState(0),
    [answer, choose] = useState('')
  const q = cards[i]
  return (
    <>
      <small>
        Take turns · Question {i + 1} of {cards.length}
      </small>
      <h3>{q.question}</h3>
      {q.answers.map((v) => (
        <button
          key={v}
          className="primary"
          disabled={!!answer}
          onClick={() => {
            choose(v)
            if (v === q.correct) add(score + 1)
          }}
        >
          {v}
        </button>
      ))}
      {answer && (
        <>
          <p>{answer === q.correct ? 'Correct!' : 'Answer · ' + q.correct}</p>
          <button
            className="text"
            onClick={() => {
              if (i === cards.length - 1) finish(score)
              else {
                next(i + 1)
                choose('')
              }
            }}
          >
            {i === cards.length - 1 ? 'See score' : 'Next question'}
          </button>
        </>
      )}
    </>
  )
}
export function Play({ selection, close }: { selection: number; close: () => void }) {
  const [points, finish] = useState<number | null>(null)
  const { me, scores } = useCommons()
  const game = games[selection][0]
  const Game = [Snowball, Memory, Trivia][selection]
  const { act } = useCommons()
  const saved = useRef(false)
  useEffect(() => {
    if (points !== null && me && !saved.current) {
      saved.current = true
      void act('score', { game, points }, 'Score saved')
    }
  }, [points, game, me, act])
  return (
    <Modal title={game} close={close}>
      {points === null ? (
        <Game finish={finish} />
      ) : (
        <>
          <h3>Your score · {points}</h3>
          <small>
            {me
              ? 'Personal best · ' + (scores.find((s) => s.parent === game)?.best ?? points)
              : 'Sign in before a round to keep your scores.'}
          </small>
          <button
            className="primary"
            onClick={() => {
              saved.current = false
              finish(null)
            }}
          >
            Play again
          </button>
        </>
      )}
    </Modal>
  )
}
export function Extras() {
  const { exchanges } = useCommons()
  return (
    <>
      <details className="fold">
        <summary>Icebreaker room</summary>
        <Icebreaker />
      </details>
      <details className="fold">
        <summary>Secret Santa</summary>
        {exchanges.length === 0 ? (
          <a className="text" href="#table">
            Join an approved gathering to play →
          </a>
        ) : (
          exchanges.map((e) => (
            <section key={e.id} className="flow">
              <h3>{e.title}</h3>
              <small>
                {e.count} participants · {e.budget != null ? '₹' + e.budget : 'Set a budget to begin'}
              </small>
              {e.drawn ? (
                <p>{e.recipient ? 'Your recipient is ' + e.recipient : 'The draw is closed.'}</p>
              ) : (
                <>
                  {e.joined ? (
                    <Act cmd="exchange" label="Leave exchange" data={{ target: e.id, mode: 'leave' }} />
                  ) : (
                    <Form
                      cmd="exchange"
                      label="Opt in"
                      extra={{ target: e.id, mode: 'join', budget: e.budget }}
                    >
                      {e.budget == null && (
                        <Field
                          name="budget"
                          type="number"
                          label="Budget in ₹"
                          min={0}
                          max={5000}
                          required
                        />
                      )}
                      <Tick name="consent" required>
                        I agree to share my display name for this gift exchange
                      </Tick>
                    </Form>
                  )}
                  {e.host && (
                    <Act
                      label="Draw names"
                      cmd="exchange"
                      confirm="Close sign-ups and randomly assign names?"
                      data={{ target: e.id, mode: 'draw' }}
                    />
                  )}
                </>
              )}
            </section>
          ))
        )}
      </details>
    </>
  )
}
