import { useState } from 'react'
import { MapPinned } from 'lucide-react'
import { services } from './data'
export default function Church() {
  const [event, pick] = useState(0)
  return (
    <>
      <p>Nearby churches · Sample programme</p>
      <div className="programme">
        {services.map(([name, day, note], i) => (
          <button key={name} aria-pressed={i === event} onClick={() => pick(i)}>
            <span>{name}</span>
            <small>{day}</small>
            {i === event && <em>{note}</em>}
          </button>
        ))}
      </div>
      <p className="notice">No confirmed church listings yet. Demo pins show localities only.</p>
      <a href="#map" className="primary">
        <MapPinned />
        Explore Bengaluru
      </a>
    </>
  )
}
