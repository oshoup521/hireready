import { useEffect, useRef, useState } from 'react'
import { AlertCircle, Check } from 'lucide-react'
import './BackendGate.css'

/**
 * BackendGate — full-screen blurred loader shown while the Render free-tier
 * backend wakes up from a cold start.
 *
 * Flow:
 *   checking → (no answer in SHOW_DELAY_MS) → waking → ready → done
 *                                                     ↘ error (after MAX_WAIT_MS) → Retry
 *
 * While the status is anything but 'done', the parent should mark the rest of
 * the app `inert` (see onBlockingChange) so nothing can be clicked or typed.
 *
 * Props:
 *   apiUrl            {string}   backend base URL; empty in local dev → gate is skipped
 *   onBlockingChange  {function} called with true/false when the app should be blocked
 */

const SHOW_DELAY_MS = 1500     // don't flash the overlay if the backend is already warm
const POLL_INTERVAL_MS = 3000  // wait between /health attempts
const REQUEST_TIMEOUT_MS = 8000 // per-request timeout
const MAX_WAIT_MS = 90000      // give up and show Retry after this long
const READY_HOLD_MS = 1200     // how long the "Server is ready" state stays visible
const FADE_OUT_MS = 400        // must match the CSS fade-out duration

export const GATE_STATUS = {
  CHECKING: 'checking',
  WAKING: 'waking',
  READY: 'ready',
  ERROR: 'error',
  DONE: 'done',
}

// Small helper so the polling loop can be cancelled mid-wait
function wait(ms, signal) {
  return new Promise((resolve) => {
    const t = setTimeout(resolve, ms)
    signal.addEventListener('abort', () => { clearTimeout(t); resolve() }, { once: true })
  })
}

export default function BackendGate({ apiUrl, onBlockingChange }) {
  // Local dev has no apiUrl (Vite proxies to :8000), so skip the gate entirely
  const [status, setStatus] = useState(apiUrl ? GATE_STATUS.CHECKING : GATE_STATUS.DONE)
  const [visible, setVisible] = useState(false)   // overlay painted on screen
  const [fading, setFading] = useState(false)      // fade-out animation running
  const [elapsed, setElapsed] = useState(0)        // seconds since the check began
  const [attempt, setAttempt] = useState(0)        // bump to restart polling (Retry)
  const startRef = useRef(Date.now())

  // Tell the parent whether the app must stay blocked
  useEffect(() => {
    onBlockingChange?.(status !== GATE_STATUS.DONE)
  }, [status, onBlockingChange])

  // Lock page scroll while blocking
  useEffect(() => {
    if (status === GATE_STATUS.DONE) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => { document.body.style.overflow = prev }
  }, [status])

  // Poll /health until it answers OK or MAX_WAIT_MS passes
  useEffect(() => {
    if (!apiUrl) return
    const controller = new AbortController()
    const { signal } = controller
    startRef.current = Date.now()
    setElapsed(0)

    // Reveal the overlay only if the backend is slow to answer
    const showTimer = setTimeout(() => {
      setVisible(true)
      setStatus((s) => (s === GATE_STATUS.CHECKING ? GATE_STATUS.WAKING : s))
    }, attempt > 0 ? 0 : SHOW_DELAY_MS)

    // Elapsed-seconds counter shown on the card
    const tick = setInterval(() => {
      setElapsed(Math.floor((Date.now() - startRef.current) / 1000))
    }, 1000)

    async function poll() {
      while (!signal.aborted && Date.now() - startRef.current < MAX_WAIT_MS) {
        try {
          const res = await fetch(`${apiUrl}/health`, {
            cache: 'no-store',
            signal: AbortSignal.any
              ? AbortSignal.any([signal, AbortSignal.timeout(REQUEST_TIMEOUT_MS)])
              : AbortSignal.timeout(REQUEST_TIMEOUT_MS),
          })
          if (res.ok) return true
        } catch {
          // Network error / timeout while the instance boots — keep trying
        }
        await wait(POLL_INTERVAL_MS, signal)
      }
      return false
    }

    poll().then((ok) => {
      if (signal.aborted) return
      clearTimeout(showTimer)
      clearInterval(tick)

      if (!ok) {
        setVisible(true)
        setStatus(GATE_STATUS.ERROR)
        return
      }

      // Warm backend answered before the overlay ever appeared — just unblock
      const shownOnScreen = Date.now() - startRef.current >= SHOW_DELAY_MS || attempt > 0
      if (!shownOnScreen) {
        setStatus(GATE_STATUS.DONE)
        return
      }

      setVisible(true)
      setStatus(GATE_STATUS.READY)
    })

    return () => {
      controller.abort()
      clearTimeout(showTimer)
      clearInterval(tick)
    }
  }, [apiUrl, attempt])

  // After the "ready" state has been seen, fade out and unblock
  useEffect(() => {
    if (status !== GATE_STATUS.READY) return
    const fadeTimer = setTimeout(() => setFading(true), READY_HOLD_MS)
    const doneTimer = setTimeout(() => setStatus(GATE_STATUS.DONE), READY_HOLD_MS + FADE_OUT_MS)
    return () => { clearTimeout(fadeTimer); clearTimeout(doneTimer) }
  }, [status])

  // Retry after a failed wake-up
  function handleRetry() {
    setFading(false)
    setStatus(GATE_STATUS.WAKING)
    setAttempt((a) => a + 1)
  }

  if (status === GATE_STATUS.DONE) return null

  // Before SHOW_DELAY_MS the app is already blocked, but nothing is painted
  if (!visible) return <div className="backend-gate backend-gate--invisible" aria-hidden="true" />

  return (
    <div
      className={`backend-gate${fading ? ' backend-gate--fading' : ''}`}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="backend-gate-title"
      aria-describedby="backend-gate-text"
    >
      <div className={`backend-gate-card backend-gate-card--${status}`}>
        <img src="/logo.svg" alt="" className="backend-gate-logo" />

        {status === GATE_STATUS.WAKING && (
          <>
            <span className="backend-gate-spinner" aria-hidden="true" />
            <h2 id="backend-gate-title" className="backend-gate-title">Starting the server…</h2>
            <p id="backend-gate-text" className="backend-gate-text" aria-live="polite">
              HireReady's server goes to sleep when nobody uses it for a while.
              It usually wakes up in under a minute.
            </p>
            <p className="backend-gate-elapsed">{elapsed}s</p>
          </>
        )}

        {status === GATE_STATUS.READY && (
          <>
            <span className="backend-gate-check" aria-hidden="true"><Check size={18} /></span>
            <h2 id="backend-gate-title" className="backend-gate-title">Server is ready</h2>
            <p id="backend-gate-text" className="backend-gate-text" aria-live="polite">
              You're good to go.
            </p>
          </>
        )}

        {status === GATE_STATUS.ERROR && (
          <>
            <span className="backend-gate-warn" aria-hidden="true"><AlertCircle size={18} /></span>
            <h2 id="backend-gate-title" className="backend-gate-title">The server hasn't started yet</h2>
            <p id="backend-gate-text" className="backend-gate-text" aria-live="assertive">
              It's taking longer than usual. Give it another try.
            </p>
            <button type="button" className="backend-gate-retry" onClick={handleRetry} autoFocus>
              Retry
            </button>
          </>
        )}
      </div>
    </div>
  )
}
