import { Pixel } from '../assets/Pixel'
import { ArrowRight } from 'lucide-react'
export default function Hero({ enter }: { enter: () => void }) {
  return (
    <section className="hero">
      <div className="motto">
        <Pixel name="sprig" />
        No person alone. No paw forgotten.
        <Pixel name="sprig" />
      </div>
      <h1>
        Everyone deserves a place
        <br /> at the <em>Christmas table.</em>
      </h1>
      <p>
        Find a welcoming celebration in Bengaluru or help
        <br className="wide" /> care for street animals this Christmas.
      </p>
      <button className="cta" onClick={enter}>
        Enter the Village <ArrowRight strokeWidth={3} />
      </button>
    </section>
  )
}
