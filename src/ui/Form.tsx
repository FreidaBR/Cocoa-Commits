import { useState, type ReactNode, type FormEvent } from 'react'
import { areas } from '../map/areas'
import { useCommons } from '../api/Commons'
import type { Payload } from '../api/contracts'
export const languages = ['English', 'Kannada', 'Hindi', 'Tamil', 'Telugu', 'Malayalam']
export const interests = ['Cooking', 'Music', 'Animals', 'Games', 'Art', 'Volunteering', 'Conversation']
export const diets = ['Vegetarian', 'Vegan', 'Halal', 'Gluten-free', 'No nuts']
export const skills = ['Deliver supplies', 'Check shelter', 'Contact rescue']
export const items = ['Food', 'Blanket', 'Water', 'Shelter']
export const kinds = ['Dinner', 'Brunch', 'Community', 'Quiet table', 'Carols', 'Mass', 'Service']
export const isoLocal = (t: number) =>
  new Date(t - new Date(t).getTimezoneOffset() * 60000).toISOString().slice(0, 16)
export const when = (t: number) =>
  new Date(t).toLocaleString('en-IN', {
    timeZone: 'Asia/Kolkata',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  }) + ' IST'
export function Field({
  name,
  label,
  options,
  value,
  required = false,
  type = 'text',
  min,
  max,
  placeholder,
}: {
  name: string
  label: string
  options?: readonly string[]
  value?: string | number | null
  required?: boolean
  type?: string
  min?: number
  max?: number
  placeholder?: string
}) {
  return (
    <label className="entry">
      {label}
      {options ? (
        <select name={name} defaultValue={value ?? options[0]} required={required}>
          {options.map((o) => (
            <option key={o} value={o}>
              {o || 'Any'}
            </option>
          ))}
        </select>
      ) : type === 'textarea' ? (
        <textarea
          rows={3}
          required={required}
          maxLength={max || 500}
          name={name}
          defaultValue={value ?? ''}
          placeholder={placeholder}
        />
      ) : (
        <input
          name={name}
          type={type}
          defaultValue={value ?? ''}
          min={min}
          minLength={type === 'password' ? 12 : undefined}
          autoComplete={
            type === 'password' ? 'current-password' : name === 'login' ? 'username' : undefined
          }
          max={max}
          maxLength={type !== 'number' ? max || 150 : undefined}
          placeholder={placeholder}
          required={required}
          step={type === 'number' ? 'any' : undefined}
        />
      )}
    </label>
  )
}
export function Locality({ value = '', optional = false }: { value?: string; optional?: boolean }) {
  return (
    <Field
      name="area"
      label={optional ? 'Locality (optional)' : 'Approximate locality'}
      options={['', ...Object.keys(areas)]}
      value={value}
      required={!optional}
    />
  )
}
export function Tick({
  name,
  children,
  value = false,
  required = false,
}: {
  name: string
  children: ReactNode
  value?: boolean
  required?: boolean
}) {
  return (
    <label className="tick">
      <input type="checkbox" name={name} defaultChecked={value} required={required} />
      {children}
    </label>
  )
}
export function Checks({
  name,
  label,
  options,
  value = [],
}: {
  name: string
  label: string
  options: string[]
  value?: string[]
}) {
  return (
    <fieldset>
      <legend>{label}</legend>
      <div className="actions">
        {options.map((v) => (
          <label key={v} className="tick">
            <input
              name={name}
              type="checkbox"
              value={v}
              data-array
              defaultChecked={value.includes(v)}
            />
            {v}
          </label>
        ))}
      </div>
    </fieldset>
  )
}
export function Photo() {
  return (
    <label className="entry">
      Optional photo · JPEG, PNG or WebP, up to 3 MB
      <input type="file" name="photo" accept="image/jpeg,image/png,image/webp" />
    </label>
  )
}
export function Attachment({ id }: { id?: string }) {
  return id ? (
    <a className="text" target="_blank" rel="noreferrer" href={'/api/photos/' + id}>
      View private attachment ↗
    </a>
  ) : null
}
export function Form({
  children,
  cmd,
  label,
  extra,
  done,
  success,
}: {
  children?: ReactNode
  cmd: string
  label: string
  extra?: Payload
  done?: () => void
  success?: string
}) {
  const { act, pending } = useCommons()
  const [invalid, error] = useState('')
  async function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    error('')
    const form = e.currentTarget,
      data = new FormData(form),
      out: Payload = { ...extra }
    for (const field of Array.from(form.elements)) {
      if (
        !(
          field instanceof HTMLInputElement ||
          field instanceof HTMLTextAreaElement ||
          field instanceof HTMLSelectElement
        ) ||
        !field.name
      )
        continue
      const name = field.name
      if (field instanceof HTMLInputElement && field.type === 'checkbox')
        out[name] = field.dataset.array !== undefined ? data.getAll(name) : field.checked
      else if (field.type === 'number') out[name] = field.value === '' ? null : Number(field.value)
      else if (field.type === 'datetime-local') out[name] = Date.parse(field.value)
      else if (field.type === 'file') {
        const file = data.get(name) as File
        if (file?.size > 3 * 1024 * 1024) {
          error('Choose a photo under 3 MB.')
          return
        }
        if (file?.size) {
          const reader = new FileReader()
          const result = await new Promise((resolve) => {
            reader.onload = () => resolve(reader.result)
            reader.onerror = () => resolve(null)
            reader.readAsDataURL(file)
          })
          if (!result) {
            error('Could not read this file.')
            return
          }
          out[name] = result
        }
      } else out[name] = field.value
    }
    if (out.longitude != null || out.latitude != null) out.point = [out.longitude, out.latitude]
    if (await act(cmd, out, success)) {
      form.reset()
      done?.()
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {children}
      {invalid && <p role="alert">{invalid}</p>}
      <button type="submit" className="primary" disabled={pending}>
        {label}
      </button>
    </form>
  )
}
export function Act({
  cmd,
  data,
  label,
  success,
  confirm,
  done,
}: {
  cmd: string
  data?: Payload
  label: string
  success?: string
  confirm?: string
  done?: () => void
}) {
  const { act, pending } = useCommons()
  return (
    <button
      disabled={pending}
      className="text"
      onClick={async () => {
        if (confirm && !window.confirm(confirm)) return
        if (await act(cmd, data, success)) done?.()
      }}
    >
      {label}
    </button>
  )
}
export function Share({ title, detail }: { title: string; detail: string }) {
  const [note, set] = useState('')
  return (
    <>
      <button
        className="text"
        onClick={async () => {
          try {
            if (navigator.share) await navigator.share({ title, text: detail })
            else {
              await navigator.clipboard.writeText(detail)
              set('Copied for sharing.')
            }
          } catch (e) {
            if ((e as Error).name !== 'AbortError')
              set('Unable to share. Copy the public details manually.')
          }
        }}
      >
        Share
      </button>
      {note && <small>{note}</small>}
    </>
  )
}
