import { Users } from 'lucide-react'
import Discovery from './Discovery'
export default function Table() {
  return (
    <>
      <Discovery />
      <a className="text" href="#cafe">
        <Users /> Explore group suggestions
      </a>
    </>
  )
}
