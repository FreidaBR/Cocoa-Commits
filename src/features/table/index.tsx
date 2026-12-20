import { useState } from 'react'
import { ArrowRight, SlidersHorizontal, Users } from 'lucide-react'
import { gatherings, options } from './data'
import { Preview } from '../../ui/Preview'
export default function Table() {
  const [page, set] = useState(0),
    [modal, open] = useState('')
  const item = gatherings[page]
  return (
    <>
      <div className="line">
        <p>Sample celebrations</p>
        <button className="text" onClick={() => open('Preferences')}>
          <SlidersHorizontal /> Preferences
        </button>
      </div>
      <div className="ticket">
        <div className="line">
          <b>{item.when}</b>
          <span>Free</span>
        </div>
        <h2>{item.name}</h2>
        <p>
          {item.place} · {item.language}
        </p>
        <small>{item.note}</small>
        <div className="line">
          <button className="primary" onClick={() => open('Invitation request')}>
            Request a seat
          </button>
          <button className="text" onClick={() => set((page + 1) % gatherings.length)}>
            Next <ArrowRight />
          </button>
        </div>
      </div>
      <button className="text" onClick={() => open('Suggested groups')}>
        <Users /> Explore group suggestions
      </button>
      {modal && (
        <Preview title={modal} close={() => open('')}>
          {modal === 'Preferences' ? (
            <fieldset>
              <legend>Sample preferences</legend>
              {options.map((o) => (
                <label key={o}>
                  <input type="checkbox" /> {o}
                </label>
              ))}
            </fieldset>
          ) : modal === 'Invitation request' ? (
            <>
              <p>
                {item.name} · {item.when}
              </p>
              <p>This sample request would go to the host for approval.</p>
              <label>
                Seats{' '}
                <select>
                  <option>1 seat</option>
                  <option>2 seats</option>
                </select>
              </label>
            </>
          ) : (
            <>
              <h3>First Christmas in Bengaluru</h3>
              <p>
                Sample group · Four people looking for a quiet dinner together. Joining would require
                your consent.
              </p>
            </>
          )}
        </Preview>
      )}
    </>
  )
}
