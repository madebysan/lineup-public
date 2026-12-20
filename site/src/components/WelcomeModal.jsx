import { useRef } from 'react'
import { X } from 'lucide-react'
import { useModalFocus } from '../hooks/useModalFocus'
import DataCredit from './DataCredit'

export default function WelcomeModal({ open, onClose, compact }) {
  const ref = useRef(null)
  useModalFocus(open, ref, onClose)
  if (!open) return null
  return (
    <div className="lu-shade" onMouseDown={onClose}>
      <section ref={ref} className="lu-filters lu-help" tabIndex={-1} role="dialog"
        aria-modal="true" aria-labelledby="help-title" onMouseDown={event => event.stopPropagation()}>
        <header>
          <h2 id="help-title">How Lineup works</h2>
          <button type="button" aria-label="Close help" onClick={onClose} className="lu-icon">
            <X size={20} aria-hidden />
          </button>
        </header>
        <div className="lu-options-scroll">
          <p>Start with a comedian you like. Their profile suggests others with a similar style, delivery or choice of material.</p>
          {!compact && <p>The full map opens first. Hover over a portrait to see nearby performers, or choose Connections to focus on one comedian. Distance is approximate.</p>}
          <p>Try a quick pick in Filters, or use shuffle for a surprise.</p>
          <p>Made by <a href="https://santiagoalonso.com" rel="noreferrer" target="_blank">Santiago Alonso</a></p>
          <DataCredit />
        </div>
      </section>
    </div>
  )
}
