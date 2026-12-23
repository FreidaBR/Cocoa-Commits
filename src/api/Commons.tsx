import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import type { Payload, State } from './contracts'
const blank: State = {
  me: null,
  features: { pipAI: false },
  events: [],
  cases: [],
  resources: [],
  weather: null,
  notices: [],
  contacts: [],
  bookmarks: [],
  pledges: [],
  progress: [],
  calendar: { year: 0, unlocked: 0 },
  scores: [],
  reports: [],
  verifications: [],
  blocks: [],
  social: [],
  checkins: [],
  exchanges: [],
}
type Act = (cmd: string, body?: Payload, success?: string) => Promise<boolean>
interface Session extends State {
  pending: boolean
  loading: boolean
  message: string
  error: string
  act: Act
  refresh: () => Promise<void>
  account: () => void
  closeAccount: () => void
  accountOpen: boolean
  flash: (s: string) => void
  dismiss: () => void
}
const Context = createContext<Session | null>(null)
export function useCommons() {
  return useContext(Context)!
}
async function call(route: string, body?: Payload) {
  const r = await fetch('/api/' + route, {
    method: body ? 'POST' : 'GET',
    headers: body ? { 'Content-Type': 'application/json', 'X-Commons': '1' } : undefined,
    body: body ? JSON.stringify({ ...body, nonce: crypto.randomUUID() }) : undefined,
    signal: AbortSignal.timeout(20000),
  })
  if (!r.headers.get('Content-Type')?.includes('application/json'))
    throw Error('Start the full Commons server to connect.')
  const data = await r.json()
  if (!r.ok) throw Object.assign(Error(data.error || 'Please retry.'), { status: r.status })
  return data
}
export function Commons({ children }: { children: ReactNode }) {
  const [state, update] = useState(blank),
    [error, fail] = useState(''),
    [message, flash] = useState(''),
    [loading, load] = useState(true),
    [pending, set] = useState(false),
    [accountOpen, show] = useState(false)
  const sequence = useRef(0),
    lock = useRef(false)
  const refresh = useCallback(async () => {
    const id = ++sequence.current
    try {
      const data = await call('state')
      if (id === sequence.current) {
        update({ ...blank, ...data })
        fail((e) => (e.startsWith('Connection lost') ? '' : e))
      }
    } catch {
      if (id === sequence.current) {
        fail('Connection lost. Check the server and retry.')
        update(blank)
      }
    } finally {
      load(false)
    }
  }, [])
  useEffect(() => {
    void refresh()
    const focus = () => {
      if (!document.hidden && !lock.current) void refresh()
    }
    const timer = setInterval(focus, 18000)
    const next = () => {
      fail('')
      flash('')
      show(false)
      focus()
    }
    window.addEventListener('focus', focus)
    window.addEventListener('hashchange', next)
    return () => {
      clearInterval(timer)
      window.removeEventListener('focus', focus)
      window.removeEventListener('hashchange', next)
    }
  }, [refresh])
  useEffect(() => {
    if (message) {
      const t = setTimeout(() => flash(''), 3800)
      return () => clearTimeout(t)
    }
  }, [message])
  const act: Act = async (cmd, body = {}, success = 'Saved') => {
    if (lock.current) return false
    if (!state.me && !['login', 'register'].includes(cmd)) {
      show(true)
      return false
    }
    lock.current = true
    set(true)
    fail('')
    flash('')
    try {
      await call(cmd, body)
      if (cmd === 'logout' || cmd === 'delete') update(blank)
      await refresh()
      flash(success)
      return true
    } catch (e) {
      const err = e as Error & { status?: number }
      if (err.status === 401 && cmd !== 'login' && cmd !== 'delete') {
        update(blank)
        show(true)
      }
      if (err.status === 409) await refresh()
      fail(err.message)
      return false
    } finally {
      set(false)
      lock.current = false
    }
  }
  return (
    <Context.Provider
      value={{
        ...state,
        act,
        loading,
        pending,
        error,
        message,
        refresh,
        accountOpen,
        flash,
        dismiss: () => fail(''),
        account: () => {
          fail('')
          show(true)
        },
        closeAccount: () => {
          show(false)
          fail('')
        },
      }}
    >
      {children}
    </Context.Provider>
  )
}
export function Status({ inDialog = false }: { inDialog?: boolean }) {
  const { error, pending, message, refresh, dismiss } = useCommons()
  if (!error && !pending && !message) return null
  return (
    <div className={inDialog ? 'notice dialog-status' : 'feedback'} role={error ? 'alert' : 'status'}>
      {error || (pending ? 'Saving…' : message)}{' '}
      {error.startsWith('Connection lost') && <button onClick={() => void refresh()}>Retry</button>}{' '}
      {error && <button onClick={dismiss}>Dismiss</button>}
    </div>
  )
}
