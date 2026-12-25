import { useEffect, useRef } from 'react'
import './ProgressBar.css'

/**
 * ProgressBar — Animated horizontal progress bar for sub-scores.
 * Props:
 *   label {string}  Display label (e.g., "Keyword Match")
 *   score {number}  0–100
 *   color {string}  Optional override. By default the colour follows the
 *                   score (red < 50, amber < 75, green ≥ 75) so every bar
 *                   in the report speaks the same language.
 *   hint  {string}  Optional one-line explanation under the bar
 */

// Same thresholds as ScoreRing, so bars and ring always agree
function toneFor(score) {
  if (score < 50) return 'var(--danger)'
  if (score < 75) return 'var(--warning)'
  return 'var(--success)'
}

export default function ProgressBar({ label, score, color, hint }) {
  const tone = color || toneFor(score)
  const fillRef = useRef(null)

  // Animate the bar width on mount using requestAnimationFrame
  useEffect(() => {
    const el = fillRef.current
    if (!el) return

    // Start from 0, animate to target score
    el.style.width = '0%'
    const frame = requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        el.style.width = `${score}%`
      })
    })

    return () => cancelAnimationFrame(frame)
  }, [score])

  return (
    <div className="progress-bar-wrapper">
      {/* Label row */}
      <div className="progress-label-row">
        <span className="progress-label">{label}</span>
        <span className="progress-score" style={{ color: tone }}>{score}%</span>
      </div>

      {/* Track and fill */}
      <div className="progress-track">
        <div
          ref={fillRef}
          className="progress-fill"
          style={{ backgroundColor: tone, width: 0 }}
          role="progressbar"
          aria-valuenow={score}
          aria-valuemin={0}
          aria-valuemax={100}
        />
      </div>

      {hint && <p className="progress-hint">{hint}</p>}
    </div>
  )
}
