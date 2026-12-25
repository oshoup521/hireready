import { useEffect, useState } from 'react'
import { Check, Loader2 } from 'lucide-react'
import './AnalyzingState.css'

/**
 * AnalyzingState — shown below the upload card while /analyze is running.
 * Lists the analysis steps (advanced on a timer — the backend doesn't stream
 * progress) and a skeleton of the report so the page doesn't sit empty.
 *
 * Props:
 *   hasJd {bool} true when a job description was supplied (adds the matching step)
 */
const STEP_DELAYS_MS = [0, 1200, 2600, 4200]

export default function AnalyzingState({ hasJd = true }) {
  const steps = [
    'Reading your resume',
    hasJd ? 'Matching keywords with the job description' : 'Checking ATS formatting',
    'Scoring skills, experience and education',
    'Writing suggestions',
  ]
  const [active, setActive] = useState(0)

  // Move through the steps; the last one stays active until the result arrives
  useEffect(() => {
    const timers = STEP_DELAYS_MS.slice(1).map((ms, i) =>
      setTimeout(() => setActive(i + 1), ms)
    )
    return () => timers.forEach(clearTimeout)
  }, [])

  return (
    <div className="analyzing" role="status" aria-live="polite">
      <ol className="analyzing-steps">
        {steps.map((label, i) => {
          const state = i < active ? 'done' : i === active ? 'active' : 'todo'
          return (
            <li key={label} className={`analyzing-step analyzing-step--${state}`}>
              <span className="analyzing-step-icon" aria-hidden="true">
                {state === 'done' && <Check size={14} />}
                {state === 'active' && <Loader2 size={14} className="analyzing-spin" />}
              </span>
              <span>{label}</span>
            </li>
          )
        })}
      </ol>

      {/* Skeleton of the report: score ring + bars */}
      <div className="analyzing-skeleton" aria-hidden="true">
        <div className="skel-card skel-card--score">
          <div className="skel skel-ring" />
          <div className="skel skel-line skel-line--sm" />
        </div>
        <div className="skel-card">
          <div className="skel skel-line skel-line--title" />
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skel-row">
              <div className="skel skel-line skel-line--label" />
              <div className="skel skel-bar" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
