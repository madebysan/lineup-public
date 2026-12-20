import { useLayoutEffect, useRef } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'

// A profile chain shares a single return point. Back can still step through
// recommendations. Close exits the chain in one step, without adding a visit.
export function useDirectoryReturn({ selected, ready, compact, panelRef }) {
  const origin = useRef(null)
  const previousSelection = useRef('')
  const location = useLocation()
  const navigate = useNavigate()

  useLayoutEffect(() => {
    const mode = history.scrollRestoration
    history.scrollRestoration = 'manual'
    return () => { history.scrollRestoration = mode }
  }, [])

  useLayoutEffect(() => {
    if (!ready) return
    const previous = previousSelection.current
    previousSelection.current = selected
    const panel = panelRef.current

    if (selected) {
      if (compact) window.scrollTo(0, 0)
      else if (panel) panel.scrollTop = 0
      document.querySelector('.lu-profile-name')?.focus({ preventScroll: true })
      return
    }
    if (!previous) return
    const saved = origin.current
    if (!saved || location.search !== saved.search) {
      if (compact) window.scrollTo(0, 0)
      else if (panel) panel.scrollTop = 0
      return
    }
    const button = saved.slug
      ? document.querySelector(`[data-directory-slug="${CSS.escape(saved.slug)}"]`)
      : null
    if (compact) window.scrollTo(0, saved.scroll)
    else if (panel) panel.scrollTop = saved.scroll
    if (button) {
      const delta = button.getBoundingClientRect().top - saved.top
      if (compact) window.scrollBy(0, delta)
      else if (panel) panel.scrollTop += delta
      button.focus({ preventScroll: true })
    }
  }, [selected, ready, compact, panelRef, location.search])

  function profileState(button) {
    if (!selected) {
      origin.current = {
        key: location.key,
        search: location.search,
        slug: button?.dataset.directorySlug,
        top: button?.getBoundingClientRect().top,
        scroll: compact ? window.scrollY : panelRef.current?.scrollTop || 0,
      }
      return { directory: location.key, depth: 1 }
    }
    const state = location.state
    if (!origin.current || state?.directory !== origin.current.key) return null
    return { directory: state.directory, depth: state.depth + 1 }
  }

  function closeToDirectory() {
    const state = location.state
    if (!origin.current || state?.directory !== origin.current.key) return false
    navigate(-state.depth)
    return true
  }

  return { profileState, closeToDirectory }
}
