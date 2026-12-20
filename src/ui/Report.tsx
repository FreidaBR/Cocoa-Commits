import { useState } from 'react'
import { Modal } from './Modal'
import { Field, Form, Photo } from './Form'
import { useCommons } from '../api/Commons'
export function Report({
  kind,
  target,
  label = 'Report',
}: {
  kind: string
  target: string
  label?: string
}) {
  const [open, toggle] = useState(false)
  const { me, account } = useCommons()
  return (
    <>
      <button className="text" onClick={() => (me ? toggle(true) : account())}>
        {label}
      </button>
      {open && (
        <Modal title="Request a review" close={() => toggle(false)}>
          <Form
            cmd="report"
            label="Submit for review"
            extra={{ kind, target }}
            success="Submitted to moderators"
            done={() => toggle(false)}
          >
            <Field
              name="reason"
              label="Reason or suggested correction"
              type="textarea"
              required
              max={600}
            />
            <Photo />
            <small>Only reviewers and you can see this report. No emergency dispatch.</small>
          </Form>
        </Modal>
      )}
    </>
  )
}
