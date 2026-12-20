import { useMemo } from 'react'
import PhotoAvatar from './PhotoAvatar'

// A fixed number of positions keeps labels legible while the directory changes.
const positions = [[30,13], [70,13], [86,37], [84,65], [66,82], [33,82], [15,63], [14,34]]
const few = {
  7: [[30,15], [68,14], [86,43], [74,79], [44,86], [16,66], [13,34]],
  1: [[73,28]],
  2: [[24,30],[76,70]],
  3: [[24,23],[79,37],[39,81]],
  4: [[28,21],[76,25],[75,76],[25,78]],
  5: [[25,20],[74,18],[84,60],[51,83],[16,60]],
  6: [[29,17],[70,17],[84,49],[70,80],[30,80],[16,49]],
}

function Face({ person, onSelect, x, y, center, selected }) {
  return (
    <button className={'lu-map-face' + (center ? ' lu-center' : '')}
      style={{ left: x + '%', top: y + '%' }}
      aria-label={(selected ? 'Close ' : 'Open ') + person.name}
      type="button" onClick={() => onSelect(person.slug)}>
      <span className="lu-map-photo">
        <PhotoAvatar key={person.slug} slug={person.slug} name={person.name}
          size={center ? 160 : 88} tmdbProfilePath={person.tmdb_profile_path} loading="eager" />
      </span>
      <span className="lu-map-name">{person.name}
        {center && <span className="lu-map-mood">{person.mood_tags?.slice(0, 2).join(' · ')}</span>}
      </span>
    </button>
  )
}

export default function ConnectionMap({ people, centerSlug, onSelect, selected }) {
  const byId = useMemo(() => new Map(people.map(person => [person.slug, person])), [people])
  const lead = byId.get(centerSlug)
  if (!lead) return <p className="lu-no-map">Change the search or filters to see connections.</p>
  const neighbors = (lead.similar || []).map(edge => byId.get(edge.slug)).filter(Boolean).slice(0, positions.length)
  const layout = few[neighbors.length] || positions
  return (
    <div className="lu-constellation" aria-label={'Similar to ' + lead.name}>
      <svg className="lu-threads" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        {neighbors.map((person, i) => (
          <line key={person.slug} x1="50" y1="48" x2={layout[i][0]} y2={layout[i][1]}
            stroke="currentColor" vectorEffect="non-scaling-stroke" />
        ))}
      </svg>
      <Face center x={50} y={48} person={lead} onSelect={onSelect} selected={selected} />
      {neighbors.map((person, i) => (
        <Face key={person.slug} x={layout[i][0]} y={layout[i][1]} person={person} onSelect={onSelect} />
      ))}
    </div>
  )
}
