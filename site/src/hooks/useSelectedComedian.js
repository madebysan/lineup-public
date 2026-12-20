import { useCallback, useEffect, useMemo, useState } from 'react'
import { loadComedianProfile } from '../data/loadCatalog'

export function useSelectedComedian({
  enabled = true,
  initialSlug = '',
  selectedSlug: controlledSelectedSlug,
  onSelectedSlugChange,
  summaries = [],
} = {}) {
  const isControlled = controlledSelectedSlug !== undefined
  const [uncontrolledSelectedSlug, setUncontrolledSelectedSlug] = useState(() => initialSlug || '')
  const [attempt, setAttempt] = useState(0)
  const [profileState, setProfileState] = useState({ slug: '', status: 'idle', profile: null })
  const selectedSlug = isControlled ? controlledSelectedSlug || '' : uncontrolledSelectedSlug

  const summaryBySlug = useMemo(
    () => Object.fromEntries(summaries.map((comedian) => [comedian.slug, comedian])),
    [summaries],
  )

  const selectedSummary = selectedSlug ? summaryBySlug[selectedSlug] || null : null
  const selectedProfile =
    profileState.slug === selectedSlug && profileState.status === 'ready'
      ? profileState.profile
      : null

  const detailStatus =
    !enabled || !selectedSlug
      ? 'idle'
      : selectedProfile
        ? 'ready'
        : profileState.slug === selectedSlug && profileState.status === 'error'
          ? 'error'
          : 'loading'

  useEffect(() => {
    if (!enabled || !selectedSlug || selectedProfile) return undefined

    let alive = true
    loadComedianProfile(selectedSlug)
      .then((profile) => {
        if (!alive) return
        setProfileState({ slug: selectedSlug, status: 'ready', profile })
      })
      .catch(() => {
        if (!alive) return
        setProfileState({ slug: selectedSlug, status: 'error', profile: null })
      })

    return () => {
      alive = false
    }
  }, [attempt, enabled, selectedProfile, selectedSlug])

  function retryProfile() {
    setProfileState({ slug: selectedSlug, status: 'loading', profile: null })
    setAttempt((value) => value + 1)
  }

  const setSelectedSlug = useCallback((nextSelectedSlug) => {
    const normalizedSlug = nextSelectedSlug || ''
    if (!isControlled) setUncontrolledSelectedSlug(normalizedSlug)
    onSelectedSlugChange?.(normalizedSlug)
  }, [isControlled, onSelectedSlugChange])

  const selectComedian = useCallback((comedianOrSlug) => {
    const nextSlug = typeof comedianOrSlug === 'string' ? comedianOrSlug : comedianOrSlug?.slug
    if (!nextSlug) return
    setSelectedSlug(nextSlug)
  }, [setSelectedSlug])

  const clearSelectedComedian = useCallback(() => {
    setSelectedSlug('')
  }, [setSelectedSlug])

  return {
    selectedSlug,
    selectedSummary,
    selectedProfile,
    selectedComedian: selectedProfile || selectedSummary,
    detailStatus,
    retryProfile,
    selectComedian,
    clearSelectedComedian,
    setSelectedSlug,
  }
}
