import { useState, useRef, useEffect } from 'react'
import { Languages, Mic } from 'lucide-react'
import { useCommons } from '../../api/Commons'
import { languages, locales, phrases, interpret } from './data'
import { searchFromPipPlan, type PipMatch, type PipPlan } from './ai'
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
    [useAI, chooseAI] = useState(false),
    [thinking, think] = useState(false),
    [note, notify] = useState(''),
    [chat, send] = useState<
      Array<{
        q: string
        response: string
        route: string
        name: string
        note?: string
        items?: PipMatch[]
      }>
    >([])
  const audible = useRef(false)
  const mic = useRef<Recognition | null>(null)
  useEffect(
    () => () => {
      mic.current?.abort()
      window.speechSynthesis?.cancel()
    },
    [],
  )
  async function ask(q: string) {
    if (thinking) return
    if (!q.trim()) {
      notify('Type a question first.')
      return
    }
    notify('')
    let answer: {
      response: string
      route: string
      name: string
      note?: string
      items?: PipMatch[]
    }
    if (useAI) {
      think(true)
      try {
        const response = await fetch('/api/pip', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', 'X-Commons': '1' },
          body: JSON.stringify({
            question: q,
            language: ['English', 'Hindi', 'Kannada'][i],
            consent: true,
          }),
          signal: AbortSignal.timeout(20000),
        })
        const data = await response.json().catch(() => ({}))
        if (!response.ok) throw Error(data.error || 'AI search is temporarily unavailable.')
        const result = searchFromPipPlan(data as PipPlan, s)
        answer = result || {
          ...interpret(q, i, s),
          note: 'AI Pip searches gatherings. I used the built-in Pip for this request.',
        }
      } catch (error) {
        notify((error as Error).message || 'AI search is temporarily unavailable. Try again.')
        return
      } finally {
        think(false)
      }
    } else answer = interpret(q, i, s)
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
            {m.note && <small>{m.note}</small>}
            {m.items?.map((item) => (
              <div className="pip-result" key={item.id}>
                <a className="text" href={'#table?event=' + encodeURIComponent(item.id)}>
                  {item.title} {'→'}
                </a>
                <small>
                  {item.kind} · {item.area} ·{' '}
                  {new Date(item.when).toLocaleString(locales[i], { timeZone: 'Asia/Kolkata' })} ·{' '}
                  {item.price === 0 ? 'Free' : '₹' + item.price}
                </small>
                <small>
                  {item.available ? `${item.available} seats left` : 'Waitlist available'}
                </small>
                <small>Why it matched: {item.reasons.join(' · ')}</small>
              </div>
            ))}
            {m.route && (!m.items || !m.items.length) && (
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
          void ask(input)
        }}
      >
        <input
          aria-label="Ask Pip"
          placeholder={phrases[0][i]}
          maxLength={180}
          required
          disabled={thinking}
          value={input}
          onChange={(e) => type(e.target.value)}
        />
        <div className="actions">
          <button className="primary" type="submit" disabled={thinking}>
            {['Ask', 'पूछें', 'ಕೇಳಿ'][i]}
          </button>
          <button className="text" type="button" onClick={microphone} disabled={thinking}>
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
      {thinking && <small role="status">Understanding your request…</small>}
      <div className="actions">
        {phrases.map((p) => (
          <button className="text" key={p[0]} onClick={() => void ask(p[i])} disabled={thinking}>
            {p[i]}
          </button>
        ))}
      </div>
      <label className="tick">
        <input
          type="checkbox"
          checked={useAI}
          disabled={!s.features.pipAI || thinking || listening}
          onChange={(e) => chooseAI(e.target.checked)}
        />
        Use AI to understand gathering requests
      </label>
      <small>
        {s.features.pipAI
          ? 'When enabled, your question and selected language are sent to OpenAI for search filters. The Commons does not save the question or send your profile or listings. Avoid personal details.'
          : 'AI search is not enabled on this server. Pip’s built-in search is still available.'}
      </small>
      {note && <small role="status">{note}</small>}
      <small>
        Voice is optional. Your browser may send speech to its provider. The Commons stores no
        recording. Review and confirm any request in the relevant room.
      </small>
    </>
  )
}
