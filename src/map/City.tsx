import { useEffect, useRef, useState } from 'react'
import * as gl from 'maplibre-gl'
import 'maplibre-gl/dist/maplibre-gl.css'
import worker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?url'
import { Layers, LocateFixed, RotateCcw, Search, X, MapPin } from 'lucide-react'
import { areas } from './areas'
import { demos, popular } from '../data/markers'
import { mountLayers } from './mapLayers'
import Localities from './Localities'
import './city.css'

gl.setWorkerUrl(worker)
const locations = { ...areas, 'MG Road': [77.607, 12.975] } as typeof areas
const normalized = (s: string) => s.toLowerCase().replaceAll(' ', '')
export default function City() {
  const node = useRef<HTMLDivElement>(null),
    ref = useRef<gl.Map | null>(null)
  const [ready, markReady] = useState(false)
  const [query, set] = useState(''),
    [error, warn] = useState(''),
    [tilt, mode] = useState(false)
  const [open, expand] = useState(false),
    [layers, legend] = useState(false),
    [selected, show] = useState(-1)
  const [active, toggle] = useState(() => demos.map(() => true))
  const visible = useRef(active)
  visible.current = active
  const matches = query.trim()
    ? Object.keys(locations)
        .filter((n) => normalized(n).includes(normalized(query)))
        .sort(
          (a, b) => normalized(a).indexOf(normalized(query)) - normalized(b).indexOf(normalized(query)),
        )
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
    mode(false)
    expand(false)
    legend(false)
    show(-1)
  }
  function focus(name: string) {
    const center = locations[name]
    if (!center) return
    set(name)
    expand(false)
    show(-1)
    legend(false)
    ref.current?.flyTo({ center, zoom: 16, pitch: tilt ? 53 : 0, duration: 1350 })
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
      mountLayers(
        m,
        (i) => {
          show(i)
          legend(false)
          expand(false)
        },
        visible.current,
      )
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
  const example = demos[selected]
  return (
    <section className="city">
      <div className="geo" aria-label="Bengaluru city map" ref={node} />
      {!ready &&
        (error ? (
          <Localities name={query} />
        ) : (
          <div className="cityloading" role="status">
            Loading Bengaluru?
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
            if (matches.length) focus(matches[0])
          }}
        >
          <Search />
          <input
            aria-label="Find a locality"
            placeholder="Find a locality"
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
              show(-1)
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
            {matches.map((n) => (
              <button key={n} onClick={() => focus(n)}>
                <MapPin />
                {n}
              </button>
            ))}
            {matches.length === 0 && <p>No match in the locality index.</p>}
          </div>
        ) : (
          <>
            <div className="line mapActions" hidden={!ready && !!error}>
              <button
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
                  show(-1)
                }}
              >
                <Layers />
                Layers
              </button>
              <button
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
            {ready && <small>Demo pins show areas only, not real listings.</small>}
            {layers && (
              <div className="legend">
                {demos.map((d, i) => (
                  <label key={d.id}>
                    <input
                      type="checkbox"
                      checked={active[i]}
                      onChange={() => {
                        const next = active.map((v, j) => (j === i ? !v : v))
                        toggle(next)
                        const id = 'demo-' + d.id
                        if (ref.current?.getLayer(id))
                          ref.current.setLayoutProperty(id, 'visibility', next[i] ? 'visible' : 'none')
                      }}
                    />
                    <span style={{ color: d.color }}>◆</span>
                    {d.title}
                  </label>
                ))}
              </div>
            )}
            {example && (
              <div className="mapExample">
                <div className="line">
                  <strong>{example.title} · Demo</strong>
                  <button aria-label="Close example" onClick={() => show(-1)}>
                    <X />
                  </button>
                </div>
                <p>{example.area} area · No confirmed location.</p>
                <button className="small" onClick={() => focus(example.area)}>
                  Explore this area →
                </button>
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
