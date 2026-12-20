import { lazy, Suspense, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Menu as Bars, Map, Music2, VolumeX, Trees } from 'lucide-react'
import '@fontsource/fraunces/latin-700.css'
import '@fontsource/nunito/latin-700.css'
import '@fontsource/nunito/latin-800.css'
import '@fontsource/jersey-10/latin-400.css'
import './layouts/base.css'
import { Pixel } from './assets/Pixel'
import { Menu, Directory } from './ui/Menu'
import { bells } from './ui/audio'
import { lookup } from './data/places'
import Hero from './layouts/Hero'
import Room from './layouts/Room'
const Village = lazy(() => import('./village/Village'))
const City = lazy(() => import('./map/City'))
function route() {
  return location.hash.slice(1).split('?')[0] || 'home'
}
function App() {
  const [page, show] = useState(route)
  const [sound, toggleSound] = useState(false),
    [menu, toggleMenu] = useState(false)
  const [lite, setLite] = useState(false),
    [coat, setCoat] = useState(0x216044)
  const home = page === 'home',
    town = page === 'village',
    place = lookup(page)
  useEffect(() => {
    function navigate() {
      show(route())
      toggleMenu(false)
      window.scrollTo(0, 0)
      requestAnimationFrame(() => document.getElementById('main')?.focus({ preventScroll: true }))
    }
    addEventListener('hashchange', navigate)
    return () => removeEventListener('hashchange', navigate)
  }, [])
  useEffect(() => {
    if (sound) return bells()
  }, [sound])
  useEffect(() => {
    document.title =
      (place?.title ??
        (
          { map: 'Bengaluru', village: 'Village', home: 'A Christmas for Everyone' } as Record<
            string,
            string
          >
        )[page] ??
        'Village guide') + ' · The Christmas Commons'
  }, [page, place])
  const guide = (
    <div className="lightweight">
      {lite && town && <p>3D scenes are off. Choose any destination below.</p>}
      <Directory />
    </div>
  )
  return (
    <div className={'app ' + (home ? 'home' : town ? 'town' : 'inside')}>
      <header>
        <a href="#home" className="brand">
          <Pixel name="house" />
          <span>The Christmas Commons</span>
        </a>
        <nav aria-label="Main">
          {!home && !town && (
            <a className="link" href="#village">
              <Trees />
              Village
            </a>
          )}
          {page !== 'map' && (
            <a className="link" href="#map">
              <Map />
              Bengaluru map
            </a>
          )}
          <button
            className="square"
            onClick={() => toggleSound(!sound)}
            title={sound ? 'Mute music' : 'Play music'}
            aria-pressed={sound}
          >
            {sound ? <Music2 /> : <VolumeX />}
          </button>
          <button
            className="square"
            title="Village guide"
            aria-haspopup="dialog"
            onClick={() => toggleMenu(true)}
          >
            <Bars />
          </button>
        </nav>
      </header>
      <main id="main" tabIndex={-1}>
        {(home || town) && !lite && (
          <Suspense
            fallback={
              <div className="pending">
                <Pixel name="pine" />
                Building the village…
              </div>
            }
          >
            <Village
              home={home}
              outfit={coat}
              setOutfit={setCoat}
              open={() => toggleMenu(true)}
              fallback={() => setLite(true)}
            />
          </Suspense>
        )}
        {home && <Hero enter={() => (location.hash = 'village')} />}
        {home && lite && (
          <div className="forest" aria-hidden>
            {Array.from({ length: 13 }, (_, i) => (
              <Pixel key={i} name={i === 6 ? 'house' : 'pine'} />
            ))}
          </div>
        )}
        {page === 'map' ? (
          <Suspense fallback={<div className="pending">Opening Bengaluru…</div>}>
            <City />
          </Suspense>
        ) : place ? (
          <Room key={place.id} place={place} lite={lite} />
        ) : !home && (!town || lite) ? (
          guide
        ) : null}
      </main>
      {menu && (
        <Menu
          close={() => toggleMenu(false)}
          lite={lite}
          change={() => {
            setLite(!lite)
            toggleMenu(false)
          }}
        />
      )}
    </div>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
