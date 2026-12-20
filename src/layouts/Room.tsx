import { lazy, Suspense, useState } from 'react'
import { ArrowLeft } from 'lucide-react'
import type { Place } from '../data/places'
import { Pixel } from '../assets/Pixel'
import Table from '../features/table'
import Church from '../features/church'
import Paws from '../features/paws'
import Cafe from '../features/cafe'
import Arcade from '../features/arcade'
import Advent from '../features/advent'
import Voice from '../features/voice'
import Safety from '../features/safety'
import './room.css'
import { useCommons } from '../api/Commons'
const Stage = lazy(() => import('../village/RoomScene'))
const pages = {
  table: Table,
  church: Church,
  paws: Paws,
  cafe: Cafe,
  arcade: Arcade,
  advent: Advent,
  voice: Voice,
  safety: Safety,
}
export default function Room({ place, lite }: { place: Place; lite: boolean }) {
  const [selection, choose] = useState(0)
  const { me, account, loading } = useCommons()
  const Page = pages[place.id]
  return (
    <article className={'room ' + place.id}>
      {!lite && (
        <Suspense fallback={<div className="stage loading" />}>
          <Stage id={place.id} selection={selection} choose={choose} />
        </Suspense>
      )}
      <section className="sheet">
        <div className="line back">
          <a href="#village">
            <ArrowLeft /> Village
          </a>
          <button onClick={account}>
            <span>{loading ? 'Connecting…' : me ? 'My activity' : 'Sign in'}</span>
          </button>
        </div>
        <div className="reading">
          <div className="chapter">
            <Pixel name="sprig" />
            {place.building}
          </div>
          <h1>{place.title}</h1>
          <Page selection={selection} choose={choose} />
        </div>
      </section>
    </article>
  )
}
