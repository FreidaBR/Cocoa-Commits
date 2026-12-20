import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { Status } from '../api/Commons'
export function Modal({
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
        if (e.target === node.current || (e.target as Element).closest('a[href^="#"]')) close()
      }}
    >
      <div className="directory">
        <div className="line">
          <h2>{title}</h2>
          <button className="square" aria-label="Close dialog" onClick={close}>
            <X />
          </button>
        </div>
        <Status inDialog />
        {children}
      </div>
    </dialog>
  )
}
