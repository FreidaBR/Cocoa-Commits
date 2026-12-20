import { games } from './data'
import { Gamepad2 } from 'lucide-react'
export default function Arcade({
  selection,
  choose,
}: {
  selection: number
  choose: (n: number) => void
}) {
  const [game, mode, note] = games[selection]
  return (
    <>
      <p>Pick a cabinet for a game preview.</p>
      <div className="games">
        {games.map(([title], i) => (
          <button aria-pressed={selection === i} key={title} onClick={() => choose(i)}>
            <b>0{i + 1}</b> {title}
            <Gamepad2 />
          </button>
        ))}
      </div>
      <div className="description" aria-live="polite">
        <b>
          {game} · {mode}
        </b>
        <p>{note}</p>
        <small>Game in development</small>
      </div>
    </>
  )
}
