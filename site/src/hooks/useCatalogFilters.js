import { useMemo } from 'react'
import { searchFold } from '../lib/catalogText.js'

function browseSearchText(comedian) {
  if (comedian.search_text) return comedian.search_text
  return [
    ...(comedian.persona || []),
    ...(comedian.delivery || []),
    ...(comedian.topics || []),
    comedian.style_description || '',
    comedian.bio || '',
    ...(comedian.if_you_like || []),
    ...(comedian.specials || []).map((special) => special.title || ''),
    ...(comedian.starter_media || []).map((media) => media.title || ''),
  ]
    .join(' ')
    .toLowerCase()
}

function browseTagText(comedian) {
  if (comedian.tag_text) return comedian.tag_text
  return [...(comedian.persona || []), ...(comedian.delivery || []), ...(comedian.topics || [])]
    .join(' ')
    .toLowerCase()
}

function graphSearchText(comedian) {
  return searchFold([
    comedian.name,
    comedian.style_description,
    comedian.style_summary,
    ...(comedian.persona || []),
    ...(comedian.delivery || []),
    ...(comedian.topics || []),
    ...(comedian.mood_tags || []),
  ]
    .filter(Boolean)
    .join(' '))
}

function matchesBrowseFilters(comedian, filters) {
  const normalizedQuery = filters.query.toLowerCase().trim()
  const matchCategory = filters.category === 'all' || comedian.primary_category === filters.category
  const matchEdge = filters.edge === 'all' || comedian.edge === filters.edge
  const matchTag = !filters.tag || browseTagText(comedian).includes(filters.tag.toLowerCase())
  const matchMood = !filters.mood || (comedian.mood_tags || []).includes(filters.mood)
  const matchFormat = filters.format === 'all' || (comedian.formats || []).includes(filters.format)

  if (!normalizedQuery) {
    return matchCategory && matchEdge && matchTag && matchMood && matchFormat
  }

  const matchName = comedian.name.toLowerCase().includes(normalizedQuery)
  const matchFull = browseSearchText(comedian).includes(normalizedQuery)
  return matchCategory && matchEdge && matchTag && matchMood && matchFormat && (matchName || matchFull)
}

function matchesGraphFilters(comedian, filters) {
  if (!comedian) return false
  const normalizedQuery = searchFold(filters.query).trim()
  if (filters.category !== 'all' && comedian.primary_category !== filters.category) return false
  if (filters.tag && !browseTagText(comedian).includes(filters.tag.toLowerCase())) return false
  if (filters.mood && !(comedian.mood_tags || []).includes(filters.mood)) return false
  if (filters.style && !(comedian.delivery || []).includes(filters.style)) return false
  if (!normalizedQuery) return true
  return graphSearchText(comedian).includes(normalizedQuery)
}

export function useCatalogFilters({
  comedians,
  mode = 'browse',
  query = '',
  category = 'all',
  edge = 'all',
  tag = '',
  mood = '',
  style = '',
  format = 'all',
}) {
  return useMemo(() => {
    const filters = {
      query,
      category,
      edge,
      tag,
      mood,
      style,
      format,
    }

    if (mode === 'graph') {
      const matches = comedians.filter((comedian) => matchesGraphFilters(comedian, filters))
      const normalizedQuery = searchFold(query).trim()
      if (!normalizedQuery) return matches
      // Name matches first, so "bill" lists Billy Gardell before bios that mention bills.
      // Names spelled exactly as typed lead, so "D.L." still starts with D.L. Hughley.
      const typedQuery = query.trim().toLowerCase()
      const rank = ({ name }) => {
        if (String(name || '').toLowerCase().includes(typedQuery)) return 0
        return searchFold(name).includes(normalizedQuery) ? 1 : 2
      }
      return [0, 1, 2].flatMap((level) => matches.filter((comedian) => rank(comedian) === level))
    }

    return comedians.filter((comedian) => matchesBrowseFilters(comedian, filters))
  }, [category, comedians, edge, format, mode, mood, query, style, tag])
}
