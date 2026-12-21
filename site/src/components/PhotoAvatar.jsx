import { useState } from 'react'

const PALETTE = [
  '#e0f2fe','#fce7f3','#dcfce7','#fef9c3',
  '#ede9fe','#ffedd5','#f0fdf4','#fef2f2',
]
const TEXT_PALETTE = [
  '#0369a1','#be185d','#15803d','#92400e',
  'var(--dd-primary)','#9a3412','#166534','#991b1b',
]

function hashSlug(slug) {
  let h = 0
  for (let i = 0; i < slug.length; i++) h = (h * 31 + slug.charCodeAt(i)) >>> 0
  return h % PALETTE.length
}

function getInitials(name) {
  const parts = (name ?? '').trim().split(/\s+/)
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase()
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase()
}

const TMDB_IMG = 'https://image.tmdb.org/t/p/w185'

// stage: 0 = local, 1 = tmdb, 2 = initials
export default function PhotoAvatar({
  slug,
  name,
  tmdbProfilePath,
  size = 56,
  loading = 'lazy',
  fetchPriority,
}) {
  const [stage, setStage] = useState(0)
  const idx = hashSlug(slug ?? '')

  const circle = {
    width: size, height: size, borderRadius: '50%',
    objectFit: 'cover', flexShrink: 0, display: 'block',
  }

  if (stage === 0) {
    return (
      <img
        src={slug === 'shapel-lacey' ? '/photos/shapel-lacey.svg' : `https://comedylineup.santiagoalonso.com/photos/${slug}.jpg`}
        alt={name}
        width={size}
        height={size}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
        onError={() => setStage(tmdbProfilePath ? 1 : 2)}
        style={circle}
      />
    )
  }

  if (stage === 1 && tmdbProfilePath) {
    return (
      <img
        src={`${TMDB_IMG}${tmdbProfilePath}`}
        alt={name}
        width={size}
        height={size}
        loading={loading}
        fetchPriority={fetchPriority}
        decoding="async"
        onError={() => setStage(2)}
        style={circle}
      />
    )
  }

  return (
    <div style={{
      ...circle,
      backgroundColor: PALETTE[idx],
      color: TEXT_PALETTE[idx],
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'var(--lineup-font-metadata)',
      fontSize: size * 0.33, fontWeight: 700, userSelect: 'none',
    }}>
      {getInitials(name)}
    </div>
  )
}
