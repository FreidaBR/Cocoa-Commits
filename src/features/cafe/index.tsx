import { useState } from 'react'
import { Coffee } from 'lucide-react'
import { feelings, activities } from './data'
export default function Cafe() {
  const [choice, select] = useState('')
  return (
    <>
      <p>How do you feel about joining a celebration?</p>
      <div className="feelings">
        {feelings.map((m) => (
          <button key={m} onClick={() => select(m)} aria-pressed={m === choice}>
            {m}
          </button>
        ))}
      </div>
      <small>Optional and private. Your choice stays on this screen.</small>
      <h3>At your own pace</h3>
      {activities.map((a, i) => (
        <details key={a}>
          <summary>
            <Coffee />
            {a}
          </summary>
          <p>
            {
              [
                'Preview a one-to-one introduction before joining a group.',
                'A small supper for people who prefer a little less noise.',
                'Listen to carols from home with your camera off.',
              ][i]
            }
          </p>
        </details>
      ))}
    </>
  )
}
