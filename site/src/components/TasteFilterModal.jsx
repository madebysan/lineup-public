import { useEffect } from 'react'
import { RotateCw, X } from 'lucide-react'
import { TASTE_AXES } from '../data/tasteFilters'

export function TasteSlider({ axis, value, onChange }) {
  const valueLabel = axis.valueLabels?.[value] || String(value)

  return (
    <div style={{ marginBottom: 18 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'baseline', marginBottom: 6 }}>
        <span style={{ fontFamily: 'var(--lineup-font-primary)', fontSize: 13.5, fontWeight: 700, color: 'var(--dd-ink)' }}>
          {axis.label}
        </span>
        <span style={{ fontFamily: 'var(--lineup-font-metadata)', fontSize: 10, color: 'var(--dd-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          {valueLabel}
        </span>
      </div>
      <input
        className="taste-slider"
        type="range"
        min={0}
        max={axis.max}
        step={1}
        value={value}
        onChange={(event) => onChange(axis.key, Number(event.target.value))}
        aria-label={axis.label}
        aria-valuetext={`${axis.label}: ${valueLabel}`}
        style={{ width: '100%', cursor: 'pointer' }}
      />
      <div style={{ display: 'flex', justifyContent: 'space-between', fontFamily: 'var(--lineup-font-metadata)', fontSize: 9.5, color: 'var(--dd-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
        <span>{axis.low}</span>
        <span>{axis.high}</span>
      </div>
    </div>
  )
}

export default function TasteFilterModal({ open, target, onChange, onClose, onReset }) {
  useEffect(() => {
    if (!open) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [onClose, open])

  if (!open) return null

  return (
    <div
      className="taste-modal-backdrop"
      role="presentation"
      onMouseDown={onClose}
      style={{
        position: 'fixed',
        inset: 0,
        zIndex: 80,
        display: 'grid',
        placeItems: 'start center',
        padding: 'calc(64px + env(safe-area-inset-top)) 20px calc(18px + env(safe-area-inset-bottom))',
        background: 'rgba(33,37,41,0.18)',
        backdropFilter: 'blur(6px)',
      }}
    >
      <section
        className="taste-modal-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="taste-filter-title"
        onMouseDown={(event) => event.stopPropagation()}
        style={{
          width: 'min(420px, calc(100vw - 40px))',
          border: '1px solid rgba(33,37,41,0.14)',
          borderRadius: 'var(--lineup-radius-base)',
          background: 'var(--dd-bg)',
          boxShadow: '0 22px 70px rgba(55,43,31,0.20)',
          padding: 18,
          maxHeight: 'calc(100dvh - 96px - env(safe-area-inset-top) - env(safe-area-inset-bottom))',
          overflowY: 'auto',
          WebkitOverflowScrolling: 'touch',
        }}
      >
        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 16, alignItems: 'flex-start', marginBottom: 16 }}>
          <div>
            <div style={{ fontFamily: 'var(--lineup-font-metadata)', fontSize: 10, fontWeight: 600, letterSpacing: '0.08em', textTransform: 'uppercase', color: 'var(--dd-primary)', marginBottom: 6 }}>
              Taste sorting
            </div>
            <h2 id="taste-filter-title" style={{ fontFamily: 'var(--lineup-font-primary)', fontSize: 22, lineHeight: 1.08, fontWeight: 700, margin: 0, color: 'var(--dd-ink)' }}>
              Tune the match list.
            </h2>
          </div>
          <button
            className="lineup-icon-button lineup-interactive"
            type="button"
            onClick={onClose}
            aria-label="Close filters"
            style={{
              flexShrink: 0,
              width: 30,
              height: 30,
              display: 'grid',
              placeItems: 'center',
              border: 0,
              background: 'transparent',
              color: 'var(--dd-muted)',
              cursor: 'pointer',
            }}
          >
            <X size={18} />
          </button>
        </div>

        {TASTE_AXES.map((axis) => (
          <TasteSlider key={axis.key} axis={axis} value={target[axis.key]} onChange={onChange} />
        ))}

        <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, alignItems: 'center', paddingTop: 4 }}>
          <button
            className="taste-modal-button"
            type="button"
            onClick={onReset}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              border: '1px solid var(--dd-border)',
              borderRadius: 'var(--lineup-radius-md)',
              background: 'var(--dd-bg)',
              color: 'var(--dd-ink-secondary)',
              cursor: 'pointer',
              fontFamily: 'var(--lineup-font-metadata)',
              fontSize: 11,
              minHeight: 40,
              padding: '7px 10px',
            }}
          >
            <RotateCw size={13} /> Reset
          </button>
          <button
            className="taste-modal-button"
            type="button"
            onClick={onClose}
            style={{
              border: 0,
              borderRadius: 'var(--lineup-radius-md)',
              background: 'var(--dd-primary)',
              color: 'var(--dd-primary-ink)',
              cursor: 'pointer',
              fontFamily: 'var(--lineup-font-primary)',
              fontSize: 13,
              fontWeight: 700,
              minHeight: 40,
              padding: '8px 13px',
            }}
          >
            Show results
          </button>
        </div>
      </section>
    </div>
  )
}
