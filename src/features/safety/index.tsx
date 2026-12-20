import { useState } from 'react'
import { ChevronDown } from 'lucide-react'
import { registers } from './data'
export default function Safety() {
  const [row, toggle] = useState(0)
  return (
    <>
      <p>Review the sample records at the town clerk’s desk.</p>
      <div className="ledger">
        {registers.map(([title, state, note], i) => (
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
              <div>
                <strong>{state}</strong>
                <p>{note}</p>
                {i === 2 && (
                  <label>
                    <input type="checkbox" /> Preview arrival reminder
                  </label>
                )}
                {i === 3 && (
                  <label>
                    Reason{' '}
                    <select>
                      <option>Incorrect details</option>
                      <option>Safety concern</option>
                    </select>
                  </label>
                )}
              </div>
            )}
          </section>
        ))}
      </div>
    </>
  )
}
