import { useState, useRef, useEffect } from 'react'
import { Languages, Mic } from 'lucide-react'
import { useCommons } from '../../api/Commons'
import { languages, locales, phrases, interpret } from './data'
interface Recognition {
  lang: string
  start: () => void
  abort: () => void
  onresult: (e: { results: { transcript: string }[][] }) => void
  onend: () => void
  onerror: (e: { error: string }) => void
}
type SpeechWindow = Window & {
  SpeechRecognition?: new () => Recognition
  webkitSpeechRecognition?: new () => Recognition
}
export default function Voice() {
  const s = useCommons()
  const [i, set] = useState(0),
    [input, type] = useState(''),
    [listening, listen] = useState(false),
    [sound, speak] = useState(false),
    [note, notify] = useState(''),
    [chat, send] = useState<Array<{ q: string; response: string; route: string; name: string }>>([])
  const audible = useRef(false)
  const mic = useRef<Recognition | null>(null)
  useEffect(
    () => () => {
      mic.current?.abort()
      window.speechSynthesis?.cancel()
    },
    [],
  )
  function ask(q: string) {
    if (!q.trim()) return
    notify('')
    const answer = interpret(q, i, s)
    send((old) => [...old.slice(-2), { ...answer, q }])
    type('')
    if (audible.current) {
      if (!window.speechSynthesis) {
        notify('Voice output unavailable. Read the transcript below.')
        return
      }
      speechSynthesis.cancel()
      const line = new SpeechSynthesisUtterance(answer.response)
      line.lang = locales[i]
      const voices = speechSynthesis.getVoices()
      const voice = voices.find((v) => v.lang.startsWith(line.lang.slice(0, 2)))
      if (voices.length && !voice) {
        notify('No installed voice for this language. Read the transcript.')
        return
      }
      if (voice) line.voice = voice
      line.onerror = () => notify('Could not play this response. The transcript is available.')
      speechSynthesis.speak(line)
    }
  }
  function microphone() {
    if (listening) {
      mic.current?.abort()
      listen(false)
      return
    }
    const w = window as SpeechWindow,
      Api = w.SpeechRecognition || w.webkitSpeechRecognition
    if (!Api) {
      notify('Speech input is unavailable in this browser. Use text instead.')
      return
    }
    try {
      const capture = new Api()
      mic.current = capture
      capture.lang = locales[i]
      capture.onresult = (e) => ask(e.results[0][0].transcript)
      capture.onerror = (e) => {
        notify(
          e.error === 'not-allowed'
            ? 'Microphone permission denied. You can type instead.'
            : 'Voice unavailable (' + e.error + '). Try typing.',
        )
        listen(false)
      }
      capture.onend = () => listen(false)
      capture.start()
      listen(true)
      notify('')
    } catch {
      notify('Microphone unavailable. Use the text box.')
    }
  }
  return (
    <>
      <div className="line">
        <label htmlFor="language">
          <Languages /> Language
        </label>
        <select
          id="language"
          value={i}
          disabled={listening}
          onChange={(e) => {
            set(+e.target.value)
            notify('')
            window.speechSynthesis?.cancel()
          }}
        >
          {languages.map((n, j) => (
            <option key={n} value={j}>
              {n}
            </option>
          ))}
        </select>
      </div>
      <div className="chat" aria-live="polite">
        {!chat.length && (
          <p>
            <b>Pip</b>
            {
              [
                'Ask about the village or a gathering.',
                'गाँव या समारोह के बारे में पूछें।',
                'ಗ್ರಾಮ ಅಥವಾ ಕೂಟದ ಬಗ್ಗೆ ಕೇಳಿ.',
              ][i]
            }
          </p>
        )}
        {chat.map((m, n) => (
          <div key={n}>
            <p>
              <b>You</b>
              {m.q}
            </p>
            <p>
              <b>Pip</b>
              {m.response}
            </p>
            {m.route && (
              <a className="text" href={'#' + m.route}>
                {m.name} →
              </a>
            )}
          </div>
        ))}
      </div>
      <form
        className="form"
        onSubmit={(e) => {
          e.preventDefault()
          ask(input)
        }}
      >
        <input
          aria-label="Ask Pip"
          placeholder={phrases[0][i]}
          maxLength={180}
          value={input}
          onChange={(e) => type(e.target.value)}
        />
        <div className="actions">
          <button className="primary" type="submit">
            {['Ask', 'पूछें', 'ಕೇಳಿ'][i]}
          </button>
          <button className="text" type="button" onClick={microphone}>
            <Mic />
            {listening ? 'Stop' : 'Speak'}
          </button>
          <button
            type="button"
            className="text"
            onClick={() => {
              window.speechSynthesis?.cancel()
              audible.current = !sound
              speak(!sound)
            }}
          >
            {sound ? 'Mute' : 'Read aloud'}
          </button>
        </div>
      </form>
      <div className="actions">
        {phrases.map((p) => (
          <button className="text" key={p[0]} onClick={() => ask(p[i])}>
            {p[i]}
          </button>
        ))}
      </div>
      {note && <small role="status">{note}</small>}
      <small>
        Voice is optional. Your browser may send speech to its provider. The Commons stores no
        recording. Review and confirm any request in the relevant room.
      </small>
    </>
  )
}
