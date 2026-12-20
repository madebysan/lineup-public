/* eslint-disable react-refresh/only-export-components */

const CATEGORY_MAP = {
  standup: { label: 'stand-up', bg: 'var(--dd-primary-container)', text: 'var(--dd-accent-text)' },
  podcast: { label: 'podcast', bg: '#e8f4f2', text: '#236261' },
  youtube: { label: 'YouTube', bg: '#edf2f7', text: '#365f8f' },
  sketch: { label: 'sketch / TV', bg: '#ecfdf5', text: '#047857' },
  internet: { label: 'internet', bg: '#fff0dc', text: '#9a5c08' },
  other: { label: 'other', bg: 'var(--dd-surface)', text: 'var(--dd-ink-secondary)' },
};

export const CATEGORY_FILTERS = [
  { label: 'All', value: 'all' },
  { label: 'Stand-up', value: 'standup' },
  { label: 'Podcast', value: 'podcast' },
  { label: 'YouTube', value: 'youtube' },
  { label: 'Sketch / TV', value: 'sketch' },
  { label: 'Internet', value: 'internet' },
];

export default function CategoryBadge({ category }) {
  const cfg = CATEGORY_MAP[category] ?? CATEGORY_MAP.other;
  return (
    <span style={{
      fontFamily: 'var(--lineup-font-metadata)',
      fontSize: 10,
      fontWeight: 600,
      letterSpacing: '0.05em',
      textTransform: 'uppercase',
      padding: '2px 7px',
      borderRadius: 'var(--lineup-radius-sm)',
      backgroundColor: cfg.bg,
      color: cfg.text,
      display: 'inline-block',
      whiteSpace: 'nowrap',
    }}>
      {cfg.label}
    </span>
  );
}
