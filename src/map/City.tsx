import { useCommons } from '../api/Commons'
import { listings, type MapItem } from './listings'
import { useEffect, useMemo, useRef, useState } from 'react'
import * as gl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import worker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { Layers, LocateFixed, RotateCcw, Search, X, MapPin } from 'lucide-react'
import { areas } from './areas'
import { categories, popular } from '../data/markers'
import { mountLayers, updatePins, mapOffset } from './mapLayers'
import Localities from './Localities'
import './city.css'

gl.setWorkerUrl(worker)
const locations = { ...areas, 'MG Road': [77.607, 12.975] } as typeof areas
const normalized = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '')
const layerDetails = new Map(categories.map((c) => [c.id, c]))
function PlaceList({ items, choose }: { items: MapItem[]; choose: (p: MapItem) => void }) {
  return (
    <div className="placeList">
      {items.map((p) => (
        <button key={p.id} onClick={() => choose(p)}>
          <MapPin style={{ color: layerDetails.get(p.layer)?.color }} />
          <span>
            {p.title}
            <small>{p.area}</small>
          </span>
        </button>
      ))}
    </div>
  )
}
export default function City() {
  const node = useRef<HTMLDivElement>(null),
    ref = useRef<gl.Map | null>(null)
  const [ready, markReady] = useState(false)
  const [query, set] = useState(''),
    [error, warn] = useState(''),
    [tilt, mode] = useState(false)
  const [open, expand] = useState(false),
    [layers, legend] = useState(false),
    [selected, show] = useState<string[]>([])
  const [active, toggle] = useState(() => categories.map(() => true))
  const { events, resources } = useCommons()
  const pins = useMemo(() => listings({ events, resources }), [events, resources])
  const visible = useMemo(
    () => pins.filter((p) => active[categories.findIndex((c) => c.id === p.layer)]),
    [pins, active],
  )
  const selection = visible.filter((p) => selected.includes(p.id))
  const selectedPin = selection.length === 1 ? selection[0] : null
  const term = normalized(query)
  const places = term
    ? visible
        .filter((p) =>
          normalized(p.title + ' ' + p.area + ' ' + layerDetails.get(p.layer)?.title).includes(term),
        )
        .sort(
          (a, b) =>
            Number(normalized(b.title).startsWith(term)) - Number(normalized(a.title).startsWith(term)),
        )
        .slice(0, 8)
    : []
  const matches = query.trim()
    ? Object.keys(locations)
        .filter((n) => normalized(n).includes(term))
        .sort((a, b) => normalized(a).indexOf(term) - normalized(b).indexOf(term))
        .slice(0, 8)
    : popular
  function reset(animate = true) {
    ref.current?.fitBounds(
      [
        [77.38, 12.8],
        [77.82, 13.16],
      ],
      {
        padding:
          innerWidth > 740
            ? { left: 365, top: 35, right: 55, bottom: 42 }
            : {
                left: 24,
                right: 24,
                top: Math.min(innerHeight * 0.2, 158),
                bottom: Math.min(innerHeight * 0.14, 100),
              },
        pitch: 0,
        bearing: 0,
        duration: animate ? 800 : 0,
      },
    )
    set('')
    toggle(categories.map(() => true))
    mode(false)
    expand(false)
    legend(false)
    show([])
  }
  function choose(place: MapItem) {
    set('')
    show([place.id])
    expand(false)
    legend(false)
    if (ready)
      ref.current?.flyTo({
        center: place.point,
        zoom: Math.max(ref.current.getZoom(), place.source ? 13 : 14),
        offset: mapOffset(),
        duration: 850,
      })
  }
  function focus(name: string) {
    const center = locations[name]
    if (!center) return
    set(name)
    expand(false)
    show([])
    legend(false)
    ref.current?.flyTo({ center, zoom: 16, offset: mapOffset(), pitch: tilt ? 53 : 0, duration: 1350 })
  }
  useEffect(() => {
    let m: gl.Map
    try {
      m = new gl.Map({
        container: node.current!,
        style: 'https://tiles.openfreemap.org/styles/liberty',
        center: areas.Bengaluru,
        zoom: 10,
        maxPitch: 75,
        minZoom: 8,
        attributionControl: false,
      })
    } catch {
      warn('This map needs WebGL 2. Try a browser with graphics acceleration.')
      return
    }
    ref.current = m
    m.addControl(new gl.AttributionControl({ compact: innerWidth < 700 }))
    m.addControl(new gl.NavigationControl({ visualizePitch: true }), 'bottom-right')
    reset(false)
    const slow = window.setTimeout(() => {
      warn('The live map is taking longer than expected. Showing saved locality points.')
    }, 12000)
    m.on('pitchend', () => mode(m.getPitch() > 1))
    m.on('click', () => expand(false))
    m.on('error', (e) => {
      if (!m.isStyleLoaded() || ('sourceId' in e && e.sourceId === 'openmaptiles'))
        warn('Some map data could not load. Please check your connection.')
    })
    function mapReady() {
      return m.queryRenderedFeatures().some((feature) => feature.source === 'openmaptiles')
    }
    let mounted = false
    function onReady() {
      window.clearTimeout(slow)
      if (!mapReady()) {
        warn('The map loaded without geographic data. Check your connection.')
        return
      }
      markReady(true)
      warn('')
      if (mounted) return
      mounted = true
      mountLayers(m, (i) => {
        show(i)
        legend(false)
        expand(false)
      })
    }
    m.on('load', onReady)
    // A slow source may deliver usable tiles only after the initial load.
    m.on('idle', () => {
      if (!mounted && m.getSource('openmaptiles')) onReady()
    })
    return () => {
      window.clearTimeout(slow)
      ref.current = null
      m.remove()
    }
  }, [])
  useEffect(() => {
    if (ready && ref.current) updatePins(ref.current, visible)
  }, [ready, visible])
  return (
    <section className="city" aria-busy={!ready && !error}>
      <div className="geo" aria-label="Bengaluru city map" ref={node} />
      {!ready &&
        (error ? (
          <Localities name={query} />
        ) : (
          <div className="cityloading" role="status">
            Loading Bengaluru…
          </div>
        ))}
      <div className="atlas">
        <div className="line">
          <h1>Bengaluru</h1>
          <button className="small" onClick={() => reset()} title="Reset map">
            <RotateCcw /> Reset
          </button>
        </div>
        <form
          role="search"
          onSubmit={(e) => {
            e.preventDefault()
            if (
              places.length &&
              (!matches.length ||
                (normalized(places[0].title).startsWith(term) && normalized(matches[0]) !== term))
            )
              choose(places[0])
            else if (matches.length) focus(matches[0])
          }}
        >
          <Search />
          <input
            aria-label="Find a locality or place"
            placeholder="Find a locality or place"
            value={query}
            onChange={(e) => {
              set(e.target.value)
              expand(true)
            }}
            onKeyDown={(e) => {
              if (e.key === 'Escape') expand(false)
            }}
            onFocus={() => {
              expand(true)
              legend(false)
              show([])
            }}
          />
          {open && (
            <button type="button" aria-label="Close search" onClick={() => expand(false)}>
              <X />
            </button>
          )}
        </form>
        {open ? (
          <div className="results">
            <PlaceList items={places} choose={choose} />
            {matches.map((n) => (
              <button key={n} onClick={() => focus(n)}>
                <MapPin />
                {n}
              </button>
            ))}
            {matches.length === 0 && places.length === 0 && (
              <p>No matching places or localities. Check the spelling or reset the layers.</p>
            )}
          </div>
        ) : (
          <>
            <div className="line mapActions">
              <button
                hidden={!ready && !!error}
                title="Recenter on Bengaluru"
                onClick={() => {
                  ref.current?.easeTo({ center: areas.Bengaluru })
                  set('')
                }}
              >
                <LocateFixed />
                Center
              </button>
              <button
                aria-expanded={layers}
                onClick={() => {
                  legend(!layers)
                  show([])
                }}
              >
                <Layers />
                Layers
              </button>
              <button
                hidden={!ready && !!error}
                className="tilt"
                title={tilt ? 'Switch to 2D' : 'Switch to 3D'}
                onClick={() => {
                  const m = ref.current
                  if (m)
                    m.easeTo({
                      pitch: tilt ? 0 : 54,
                      bearing: tilt ? 0 : -17,
                      zoom: tilt ? m.getZoom() : Math.max(m.getZoom(), 15.9),
                      duration: 950,
                    })
                  mode(!tilt)
                }}
              >
                {tilt ? '2D' : '3D'}
              </button>
            </div>
            <small className="mapSummary" aria-live="polite">
              <b>
                {visible.length} {visible.length === 1 ? 'place' : 'places'}
              </b>{' '}
              · Locality pins are approximate. Check the source before visiting.
            </small>
            {layers && (
              <div className="legend">
                {categories.map((d, i) => (
                  <label key={d.id}>
                    <input
                      type="checkbox"
                      aria-label={d.title}
                      checked={active[i]}
                      onChange={() => {
                        const next = active.map((v, j) => (j === i ? !v : v))
                        toggle(next)
                      }}
                    />
                    <span style={{ color: d.color }}>◆</span>
                    {d.title}
                    <b className="layerCount">{pins.filter((p) => p.layer === d.id).length}</b>
                  </label>
                ))}
                <PlaceList items={visible} choose={choose} />
              </div>
            )}
            {selection.length > 1 && (
              <div className="mapExample">
                <div className="line">
                  <strong>{selection.length} places nearby</strong>
                  <button aria-label="Close details" onClick={() => show([])}>
                    <X />
                  </button>
                </div>
                <PlaceList items={selection} choose={choose} />
              </div>
            )}
            {selectedPin && (
              <div className="mapExample">
                <div className="line">
                  <strong>{selectedPin.title}</strong>
                  <button aria-label="Close details" onClick={() => show([])}>
                    <X />
                  </button>
                </div>
                <small>
                  {selectedPin.area} · {selectedPin.source ? 'Directory' : 'Listing'}
                </small>
                <p>{selectedPin.note}</p>
                <div className="actions">
                  <a
                    className="text"
                    href={selectedPin.href}
                    target={selectedPin.href.startsWith('https:') ? '_blank' : undefined}
                    rel="noreferrer"
                  >
                    {selectedPin.href.startsWith('https:') ? 'View source ↗' : 'Open details →'}
                  </a>
                  {selectedPin.source && selectedPin.source !== selectedPin.href && (
                    <a className="text" href={selectedPin.source} target="_blank" rel="noreferrer">
                      View source ↗
                    </a>
                  )}
                  {selectedPin.source && (
                    <a
                      className="text"
                      href={
                        'https://www.google.com/maps/search/?api=1&query=' +
                        encodeURIComponent(
                          selectedPin.title.split(' • ')[0] + ', ' + selectedPin.area + ', Bengaluru',
                        )
                      }
                      target="_blank"
                      rel="noreferrer"
                    >
                      Find on Maps ↗
                    </a>
                  )}
                </div>
              </div>
            )}
          </>
        )}
        {error && (
          <p role="alert">
            {error} <button onClick={() => location.reload()}>Retry</button>
          </p>
        )}
      </div>
    </section>
  )
}
