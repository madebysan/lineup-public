export function SectionLabel({ children, style }) {
  return (
    <div
      className="lu-section-heading"
      style={{
        fontFamily: 'var(--lineup-font-metadata)',
        fontSize: 10,
        fontWeight: 600,
        textTransform: 'uppercase',
        letterSpacing: '0.08em',
        color: 'var(--dd-muted)',
        marginBottom: 10,
        marginTop: 28,
        ...style,
      }}
    >
      {children}
    </div>
  );
}

export function TagButton({ label, onClick, muted }) {
  return (
    <button
      className="profile-tag-button"
      onClick={onClick}
      disabled={!onClick}
      title={onClick ? `Filter by "${label}"` : undefined}
      style={{
        fontFamily: 'var(--lineup-font-metadata)',
        fontSize: 11,
        padding: '3px 9px',
        border: '1px solid var(--dd-border)',
        borderRadius: 'var(--lineup-radius-sm)',
        background: muted ? 'var(--dd-surface-alt)' : 'var(--dd-bg)',
        color: muted ? 'var(--dd-ink-secondary)' : 'var(--dd-ink)',
        cursor: onClick ? 'pointer' : 'default',
      }}
    >
      {label}
    </button>
  );
}
