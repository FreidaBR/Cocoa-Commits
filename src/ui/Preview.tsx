import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
export function Preview({
  title,
  close,
  children,
}: {
  title: string
  close: () => void
  children: ReactNode
}) {
  const node = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    node.current?.showModal()
  }, [])
  return (
    <dialog
      ref={node}
      className="preview"
      aria-label={title}
      onCancel={close}
      onClick={(e) => {
        if (e.target === node.current) close()
      }}
    >
      <div className="directory">
        <div className="line">
          <h2>{title}</h2>
          <button className="square" aria-label="Close preview" onClick={close}>
            <X />
          </button>
        </div>
        {children}
        <p className="notice">Preview only. Nothing is sent or saved.</p>
        <button className="primary" onClick={close}>
          Done
        </button>
      </div>
    </dialog>
  )
}
