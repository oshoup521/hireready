import { Sparkles } from 'lucide-react'
import './Hero.css'

/**
 * Hero — headline block shown above the upload card before any report exists.
 * Purely presentational: tells a first-time visitor what HireReady does.
 */
export default function Hero() {
  return (
    <section className="hero" aria-labelledby="hero-title">
      <span className="hero-eyebrow">
        <Sparkles size={14} aria-hidden="true" />
        Free ATS resume checker
      </span>
      <h1 id="hero-title" className="hero-title">
        Know your chances <span className="hero-title-muted">before they do.</span>
      </h1>
      <p className="hero-subtitle">
        Upload your resume and a job description. Get your ATS score, the keywords
        you're missing and clear fixes in seconds.
      </p>
    </section>
  )
}
