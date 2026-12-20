import { useState } from 'react'
import PhotoAvatar from '../PhotoAvatar'

const toneTags = new Set(['taboo-heavy', 'mainstream-edgy', 'soft-to-medium', 'dark', 'clean'])

export function SimilarSection({ comedian, bySlug, onSelectComedian }) {
  const [expanded, setExpanded] = useState(false)
  const edges = comedian.similar?.length ? comedian.similar.slice(0, 8)
    : (comedian.related || []).slice(0, 6).map(item => ({
      slug: item.entity_id, name: item.display_name, reason: item.reason,
    }))
  if (!edges.length) return null

  return (
    <section className="lu-similar" aria-label="Similar energy">
      <div className="lu-similar-title">
        <h3>Similar energy</h3>
        {edges.length > 3 && <button type="button" aria-expanded={expanded}
          onClick={() => setExpanded(value => !value)}>
          {expanded ? 'Show less' : 'See all ' + edges.length}
        </button>}
      </div>
      <div className="lu-similar-grid">
        {edges.slice(0, expanded ? edges.length : 3).map(edge => {
          const target = bySlug[edge.slug]
          const reason = edge.shared_mood_tags?.filter(tag => !toneTags.has(tag)).slice(0, 2).join(' · ') || edge.reason
          return (
            <button key={edge.slug} className="lu-related" type="button" disabled={!target}
              title={reason} onClick={() => onSelectComedian?.(target)}>
              {target && <span className="lu-portrait">
                <PhotoAvatar slug={edge.slug} name={edge.name} tmdbProfilePath={target.tmdb_profile_path} size={116} />
              </span>}
              <span className="lu-name">{edge.name}</span>
              {reason && <span className="lu-shared">{reason}</span>}
            </button>
          )
        })}
      </div>
    </section>
  )
}
