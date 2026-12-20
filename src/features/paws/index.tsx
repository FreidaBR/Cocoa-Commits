import { useState } from 'react'
import { needs } from './data'
export default function Paws() {
  const [i, choose] = useState(0)
  return (
    <>
      <p>Help the street animals in your neighbourhood.</p>
      <div className="needs">
        {needs.map(({ icon: Icon, name }, n) => (
          <button key={name} aria-pressed={i === n} onClick={() => choose(n)}>
            <Icon />
            {name}
          </button>
        ))}
      </div>
      <section className="case">
        <h3>{needs[i].detail}</h3>
        <p>{needs[i].note}</p>
        {i === 0 ? (
          <label>
            Observed condition{' '}
            <select>
              <option>Needs food</option>
              <option>Needs shelter</option>
              <option>Injured</option>
            </select>
          </label>
        ) : i === 2 ? (
          <a className="text" href="#map">
            Bengaluru map →
          </a>
        ) : (
          <small>
            {i === 1 ? 'Demo task · No volunteers assigned' : 'In-kind donations · Pledges closed'}
          </small>
        )}
      </section>
    </>
  )
}
