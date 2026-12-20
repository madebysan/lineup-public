import { Search, SlidersHorizontal, X } from 'lucide-react'

export default function DirectoryFilterControls({
  activeFilters, onOpenFilters, onClearFilters, query, onQuery, count,
}) {
  const total = activeFilters.length
  return (
    <div className="lu-controls">
      <div className="lu-search-strip">
        <label className="lu-search">
          <Search size={17} aria-hidden />
          <input type="search" placeholder="Search comedians" autoComplete="off"
            aria-label="Search comedians by name, mood, or material"
            value={query} onChange={(event) => onQuery(event.target.value)} />
        </label>
        <button type="button" className="lu-filter-trigger" aria-haspopup="dialog"
          onClick={onOpenFilters} aria-label="Filters" data-active={total > 0}>
          <SlidersHorizontal size={17} aria-hidden /> Filters{total > 0 ? ' · ' + total : ''}
        </button>
      </div>
      {total > 0 && (
        <div className="lu-applied" aria-label="Active filters">
          {activeFilters.map(filter => (
            <button key={filter.key} type="button" onClick={filter.onRemove}
              aria-label={'Remove filter: ' + filter.label}>
              {filter.label}<X size={13} aria-hidden />
            </button>
          ))}
          {total > 1 && <button type="button" onClick={onClearFilters}>Clear all</button>}
        </div>
      )}
      <span className={query || total ? 'lu-match' : 'sr-only'} role="status">
        {count} {count === 1 ? 'comedian' : 'comedians'}
      </span>
    </div>
  )
}
