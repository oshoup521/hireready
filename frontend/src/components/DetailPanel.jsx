import { ChevronDown } from 'lucide-react'
import { useState } from 'react'
import './DetailPanel.css'

/**
 * DetailPanel — collapsible disclosure panel used under score bars
 * to show issue lists, verb lists, quantified lines, etc.
 *
 * Props:
 *   title    {string}    Header text (always visible)
 *   color    {string}    CSS color for the header accent (optional)
 *   children {ReactNode} Content shown when expanded
 */
export default function DetailPanel({ title, color, children }) {
  const [open, setOpen] = useState(false)

  return (
    <div className="detail-panel">
      <button
        className="detail-panel-toggle"
        onClick={() => setOpen((o) => !o)}
        type="button"
        aria-expanded={open}
        style={{ '--dp-color': color || 'var(--text-secondary)' }}
      >
        <span className="detail-panel-title">{title}</span>
        <ChevronDown size={14} className={`detail-panel-chevron${open ? ' detail-panel-chevron--open' : ''}`} aria-hidden="true" />
      </button>

      {/* Always mounted so it can animate open/closed (grid 0fr → 1fr);
          inert keeps hidden content out of tab order and screen readers */}
      <div
        className={`detail-panel-collapse${open ? ' detail-panel-collapse--open' : ''}`}
        inert={open ? undefined : ''}
      >
        <div className="detail-panel-collapse-inner">
          <div className="detail-panel-body">
            {children}
          </div>
        </div>
      </div>
    </div>
  )
}
