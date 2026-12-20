import { Mic, Languages } from 'lucide-react'
import { useState } from 'react'
import { languages, conversation } from './data'
export default function Voice() {
  const [demo, play] = useState(false)
  return (
    <>
      <div className="line">
        <label htmlFor="language">
          <Languages /> Language
        </label>
        <select id="language">
          {languages.map((l) => (
            <option key={l}>{l}</option>
          ))}
        </select>
      </div>
      <div className="chat">
        <small>Sample conversation</small>
        {conversation.map(([name, line]) => (
          <p key={name}>
            <b>{name}</b> {line}
          </p>
        ))}
      </div>
      <div className="line">
        <button className="primary" onClick={() => play(!demo)}>
          <Mic /> Voice preview
        </button>
        <a href="#table" className="text">
          Go to the Table →
        </a>
      </div>
      <p className="notice" aria-live="polite">
        {demo
          ? 'Microphone off. Speech and translation are unavailable in this preview.'
          : 'Pip can guide you around the village. This demo uses no audio input.'}
      </p>
    </>
  )
}
