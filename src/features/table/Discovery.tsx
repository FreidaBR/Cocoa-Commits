import { useState } from 'react'
import { ArrowRight, SlidersHorizontal } from 'lucide-react'
import { useCommons } from '../../api/Commons'
import { Event, price } from './Event'
import { Host } from './Host'
import { Modal } from '../../ui/Modal'
import { when, languages, diets, kinds } from '../../ui/Form'
import { areas } from '../../map/areas'
import { Report } from '../../ui/Report'
import { Act, Share } from '../../ui/Form'
import { Directions } from './Event'
import { parish } from '../church/data'
import { distance } from '../../map/distance'
const empty = {
  q: '',
  kind: '',
  language: '',
  diet: '',
  area: '',
  radius: '',
  budget: '',
  time: '',
  access: false,
  saved: false,
  venue: '',
  order: 'Soonest',
}
export default function Discovery({ church = false }: { church?: boolean }) {
  const { events, me, bookmarks, loading } = useCommons()
  const params = new URLSearchParams(location.hash.split('?')[1])
  const [filters, show] = useState(false)
  const [f, set] = useState({
    ...empty,
    area: me?.area || '',
    budget: params.get('free') ? '0' : '',
    kind: params.get('kind') || '',
    venue: params.get('venue') || '',
    order: !params.get('event') && !church ? 'Recommended' : 'Soonest',
  })
  const [pick, select] = useState(params.get('event') || '')
  const [service, view] = useState('stmarks')
  const canRank = f.order === 'Recommended' && !!me
  const dist = (a: string) => distance(f.area || me?.area || '', a)
  const accept = (area: string) => {
    const km = dist(area)
    return !f.radius || (km !== null && km <= Number(f.radius))
  }
  const list = events
    .filter(
      (e) =>
        e.active &&
        e.church === church &&
        (!f.q ||
          (e.title + ' ' + e.area + ' ' + e.interests.join(' '))
            .toLowerCase()
            .includes(f.q.toLowerCase())) &&
        (!f.saved || bookmarks.includes(e.id)) &&
        (!f.diet || e.diet.includes(f.diet)) &&
        (!f.language || e.languages.includes(f.language)) &&
        (!f.kind || e.kind === f.kind) &&
        (!f.time || e.time === f.time) &&
        (!f.venue || e.venue === f.venue) &&
        (!f.access || e.accessible) &&
        (f.budget === '' || e.price <= Number(f.budget)) &&
        (e.venue === 'Online' || accept(e.area)) &&
        (!canRank || e.recommended),
    )
    .sort((a, b) =>
      canRank
        ? b.score - a.score
        : f.order === 'Price'
          ? a.price - b.price
          : f.order === 'Distance'
            ? (dist(a.area) ?? 1e6) - (dist(b.area) ?? 1e6)
            : a.when - b.when,
    )
  const index = Math.max(
    0,
    list.findIndex((e) => e.id === pick),
  )
  const item = list[index]
  const parishVisible =
    church &&
    !f.language &&
    !f.access &&
    !f.diet &&
    (!f.venue || f.venue === 'Public') &&
    (!f.time || ['Morning', 'Evening'].includes(f.time)) &&
    (!f.kind || f.kind === 'Service') &&
    (!f.saved || bookmarks.includes('stmarks')) &&
    f.budget === '' &&
    accept('Bengaluru') &&
    parish.name.toLowerCase().includes(f.q.toLowerCase())
  const filter = (
    k: 'kind' | 'language' | 'diet' | 'area' | 'venue' | 'time' | 'order',
    label: string,
    values: string[],
  ) => (
    <label className="entry">
      {label}
      <select
        value={k === 'order' && !me && f.order === 'Recommended' ? 'Soonest' : f[k]}
        onChange={(e) => set({ ...f, [k]: e.target.value })}
      >
        {values.map((v) => (
          <option value={v} key={v}>
            {v || 'Any'}
          </option>
        ))}
      </select>
    </label>
  )
  return (
    <>
      <div className="line">
        <p>
          {loading
            ? 'Loading…'
            : list.length +
              Number(parishVisible) +
              (church ? ' listing' : ' celebration') +
              (list.length + Number(parishVisible) === 1 ? '' : 's')}
        </p>
        <button className="text" onClick={() => show(true)}>
          <SlidersHorizontal /> {canRank ? 'Recommended' : 'Filters'} ·{' '}
          {canRank ? 'Preferences' : !me && f.order === 'Recommended' ? 'Soonest' : f.order}
        </button>
      </div>
      {filters && (
        <Modal title="Preferences" close={() => show(false)}>
          <div className="form">
            <input
              aria-label="Search"
              className="searchfield"
              placeholder="Search by name or area"
              value={f.q}
              onChange={(e) => set({ ...f, q: e.target.value })}
            />
            {filter('order', 'Sort by', [
              ...(me && !church ? ['Recommended'] : []),
              'Soonest',
              'Distance',
              'Price',
            ])}
            <div className="pair">
              {filter('kind', 'Category', ['', ...kinds])}
              {filter('language', 'Language', ['', ...languages])}
              {filter('area', 'From locality', ['', ...Object.keys(areas)])}
              <label className="entry">
                Within km
                <input
                  type="number"
                  min="0"
                  value={f.radius}
                  onChange={(e) => set({ ...f, radius: e.target.value })}
                />
              </label>
              {filter('diet', 'Dietary options', ['', ...diets])}
              <label className="entry">
                Up to ₹
                <input
                  type="number"
                  min="0"
                  value={f.budget}
                  onChange={(e) => set({ ...f, budget: e.target.value })}
                />
              </label>
              {filter('venue', 'Venue', ['', 'Public', 'Private', 'Online'])}
              {filter('time', 'Time · IST', ['', 'Morning', 'Afternoon', 'Evening'])}
            </div>
            <label className="tick">
              <input
                type="checkbox"
                checked={f.access}
                onChange={(e) => set({ ...f, access: e.target.checked })}
              />
              Step-free access
            </label>
            <label className="tick">
              <input
                type="checkbox"
                checked={f.saved}
                onChange={(e) => set({ ...f, saved: e.target.checked })}
              />
              Saved only
            </label>
            {f.radius && !f.area && !me?.area && <small>Choose a locality for distance filters.</small>}
            <div className="actions">
              <button className="primary" onClick={() => show(false)}>
                Show results
              </button>
              <button type="button" className="text" onClick={() => set(empty)}>
                Reset filters
              </button>
            </div>
          </div>
        </Modal>
      )}
      {church ? (
        <div className="schedule">
          {parishVisible && (
            <details
              open={service === 'stmarks' && !pick}
              onToggle={(e) => {
                if (e.currentTarget.open) view('stmarks')
              }}
            >
              <summary>{parish.name}</summary>
              <div className="flow">
                <p>{parish.address}</p>
                <small>{parish.schedule}</small>
                <small>
                  Regular schedule only · Christmas times unconfirmed. Check directly before visiting.
                </small>
                <div className="actions">
                  <a href={parish.url} target="_blank" rel="noreferrer">
                    Parish schedule ↗
                  </a>
                  <Directions address={parish.address} />
                  <Act
                    cmd="save"
                    label={bookmarks.includes('stmarks') ? 'Unsave' : 'Save'}
                    data={{ target: 'stmarks', on: !bookmarks.includes('stmarks') }}
                  />
                  <Share title={parish.name} detail={parish.name + ' · ' + parish.url} />
                  <Report kind="church" target="stmarks" label="Suggest a correction" />
                </div>
              </div>
            </details>
          )}
          {list.map((e) => (
            <details
              key={e.id}
              open={pick === e.id}
              onToggle={(v) => {
                if (v.currentTarget.open) {
                  select(e.id)
                  view(e.id)
                }
              }}
            >
              <summary>
                {e.title} · {when(e.when)}
              </summary>
              <div className="flow">
                <Event item={e} />
              </div>
            </details>
          ))}
        </div>
      ) : (
        item && (
          <div className="ticket">
            <div className="line">
              <b>{when(item.when)}</b>
              <span>{price(item)}</span>
            </div>
            <h2>{item.title}</h2>
            {canRank && (
              <small>
                {item.score}% fit · {item.reasons.join(' · ') || 'Based on your profile'}
              </small>
            )}
            <Event item={item} key={item.id} />
            {list.length > 1 && (
              <div className="line">
                <small>
                  {index + 1} of {list.length}
                </small>
                <button className="text" onClick={() => select(list[(index + 1) % list.length].id)}>
                  Next <ArrowRight />
                </button>
              </div>
            )}
          </div>
        )
      )}
      {!loading && !item && !parishVisible && (
        <div className="ticket">
          <h3>{canRank ? 'No matching seats yet' : 'No listings found'}</h3>
          <p>Change your filters or check back when an organizer publishes a gathering.</p>
          <button className="text" onClick={() => set(empty)}>
            Browse all
          </button>
        </div>
      )}
      <div className="actions">
        <Host church={church} />
        <a className="text" href="#map">
          Bengaluru map →
        </a>
      </div>
    </>
  )
}
