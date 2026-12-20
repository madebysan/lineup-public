const EDGE_MAP = {
  // New richer labels from comedian_profiles
  clean:          { label: 'clean',      bg: '#dcfce7', text: '#15803d' },
  'soft-to-medium': { label: 'soft–mid', bg: '#fef9c3', text: '#78350f' },
  dark:           { label: 'dark',       bg: '#e0e7ff', text: '#3730a3' },
  'mainstream-edgy': { label: 'mainstream', bg: 'var(--dd-surface)', text: 'var(--dd-ink)' },
  'taboo-heavy':  { label: 'taboo',      bg: '#fee2e2', text: '#991b1b' },
  // Legacy / fallback
  soft:           { label: 'soft',       bg: '#dcfce7', text: '#15803d' },
  medium:         { label: 'medium',     bg: '#ffedd5', text: '#9a3412' },
  hard:           { label: 'hard',       bg: '#fee2e2', text: '#991b1b' },
}

export default function EdgeBadge({ edge }) {
  const cfg = EDGE_MAP[edge] ?? { label: edge ?? '—', bg: 'var(--dd-surface)', text: 'var(--dd-ink-secondary)' }
  const toneLabel = `Tone: ${cfg.label}`
  return (
    <span
      title={toneLabel}
      aria-label={toneLabel}
      style={{
        fontFamily: 'var(--lineup-font-metadata)',
        fontSize: 10, fontWeight: 600,
        letterSpacing: '0.05em', textTransform: 'uppercase',
        padding: '2px 7px', borderRadius: 'var(--lineup-radius-sm)',
        backgroundColor: cfg.bg, color: cfg.text,
        display: 'inline-block', whiteSpace: 'nowrap',
      }}
    >
      {cfg.label}
    </span>
  )
}
