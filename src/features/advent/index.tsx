import { useState } from 'react'
import { Preview } from '../../ui/Preview'
import { Pixel } from '../../assets/Pixel'
import { challenges } from './data'
export default function Advent() {
  const [day, reveal] = useState(-1)
  return (
    <>
      <p>Open a December door to see a small act of kindness.</p>
      <div className="calendar">
        {challenges.map((_, i) => (
          <button
            key={i}
            aria-label={'December ' + (i + 1)}
            aria-pressed={i === day}
            onClick={() => reveal(i)}
          >
            {i + 1}
          </button>
        ))}
      </div>
      <p className="treeLabel">
        <Pixel name="pine" />
        My Christmas tree · Sample ornaments
      </p>
      {day >= 0 && (
        <Preview title={'December ' + (day + 1)} close={() => reveal(-1)}>
          <h3>{challenges[day]}</h3>
          <label>
            Private reflection
            <textarea maxLength={250} rows={3} placeholder="What stayed with you today?" />
          </label>
        </Preview>
      )}
    </>
  )
}
