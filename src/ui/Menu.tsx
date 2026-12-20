import { useRef, useEffect } from 'react'
import { Map, House, X, Trees } from 'lucide-react'
import { places } from '../data/places'
export function Directory({
  close,
  lite,
  change,
}: {
  close?: () => void
  lite?: boolean
  change?: () => void
}) {
  return (
    <section className="directory">
      <div className="line">
        <h2>Village guide</h2>
        {close && (
          <button aria-label="Close menu" onClick={close} className="square">
            <X />
          </button>
        )}
      </div>
      <div className="shortcuts">
        <a href="#home">
          <House />
          Home
        </a>
        <a href="#village">
          <Trees />
          Village
        </a>
        <a href="#map">
          <Map />
          Bengaluru
        </a>
      </div>
      <div className="routes">
        {places.map(({ id, title, building, icon: Icon }) => (
          <a key={id} href={'#' + id}>
            <Icon />
            <div>
              {title}
              <small>{building}</small>
            </div>
          </a>
        ))}
      </div>
      {change && (
        <button className="light-mode" aria-pressed={lite} onClick={change}>
          {lite ? 'Enable 3D scenes' : 'Use lightweight mode'}
        </button>
      )}
    </section>
  )
}
export function Menu({
  close,
  lite,
  change,
}: {
  close: () => void
  lite: boolean
  change: () => void
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog
      aria-label="Village guide"
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current || (e.target as Element).closest('a')) close()
      }}
    >
      <Directory close={close} lite={lite} change={change} />
    </dialog>
  )
}
