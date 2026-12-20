/* eslint-disable react-refresh/only-export-components */

import { useCallback, useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const STYLE_GROUPS = [
  {
    label: 'Persona',
    tags: [
      'podcast-native', 'internet-native', 'confessional', 'club-comic',
      'absurd', 'confrontational', 'observational', 'deadpan',
      'self-deprecating', 'youtube-first', 'sketch-tv-first', 'commentary',
    ],
  },
  {
    label: 'Delivery',
    tags: [
      'riff-heavy', 'character-driven', 'story-driven', 'high-energy',
      'deadpan', 'commentary',
    ],
  },
]

const MOOD_GROUPS = [
  {
    label: 'Mood',
    tags: [
      'witty', 'rewatchable', 'raw', 'lighthearted', 'charming', 'intimate',
      'unhinged', 'absurd', 'silly', 'nostalgic', 'dark humor', 'edgy',
      'warm', 'chaotic', 'smart', 'feel-good', 'wild', 'gritty',
    ],
  },
]

export const TAG_PRESETS = { style: STYLE_GROUPS, mood: MOOD_GROUPS }

const MENU_WIDTH = 270
const VIEWPORT_GUTTER = 12
const MOBILE_MENU_QUERY = '(max-width: 640px)'

export default function TagDropdown({ activeTag, onSelect, groups = STYLE_GROUPS, label = 'Style' }) {
  const [open, setOpen] = useState(false)
  const [coords, setCoords] = useState({ top: 0, left: 0, placement: 'dropdown' })
  const btnRef = useRef(null)
  const menuRef = useRef(null)

  const positionMenu = useCallback(() => {
    if (!btnRef.current) return

    const rect = btnRef.current.getBoundingClientRect()
    const isMobile = window.matchMedia(MOBILE_MENU_QUERY).matches

    if (isMobile) {
      setCoords({ top: 0, left: VIEWPORT_GUTTER, placement: 'sheet' })
      return
    }

    const menuWidth = Math.min(MENU_WIDTH, window.innerWidth - VIEWPORT_GUTTER * 2)
    const maxLeft = window.innerWidth - menuWidth - VIEWPORT_GUTTER
    setCoords({
      top: rect.bottom + 6,
      left: Math.max(VIEWPORT_GUTTER, Math.min(rect.left, maxLeft)),
      placement: 'dropdown',
    })
  }, [])

  function toggleMenu() {
    if (open) {
      setOpen(false)
      return
    }
    positionMenu()
    setOpen(true)
  }

  useEffect(() => {
    if (!open) return undefined

    function handler(e) {
      if (
        menuRef.current && !menuRef.current.contains(e.target) &&
        btnRef.current && !btnRef.current.contains(e.target)
      ) setOpen(false)
    }

    function handleKeyDown(event) {
      if (event.key === 'Escape') setOpen(false)
    }

    document.addEventListener('pointerdown', handler)
    window.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('pointerdown', handler)
      window.removeEventListener('keydown', handleKeyDown)
    }
  }, [open])

  useEffect(() => {
    if (!open) return undefined
    window.addEventListener('resize', positionMenu)
    window.addEventListener('orientationchange', positionMenu)
    window.addEventListener('scroll', positionMenu, true)
    return () => {
      window.removeEventListener('resize', positionMenu)
      window.removeEventListener('orientationchange', positionMenu)
      window.removeEventListener('scroll', positionMenu, true)
    }
  }, [open, positionMenu])

  useEffect(() => {
    if (!open || coords.placement !== 'sheet') return undefined

    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    return () => {
      document.body.style.overflow = previousOverflow
    }
  }, [coords.placement, open])

  function pick(tag) {
    onSelect(activeTag === tag ? '' : tag)
    setOpen(false)
  }

  const isSheet = coords.placement === 'sheet'

  return (
    <>
      <button
        className="tag-dropdown-trigger"
        ref={btnRef}
        onClick={toggleMenu}
        aria-expanded={open}
        aria-haspopup="menu"
        style={{
          display: 'flex', alignItems: 'center', gap: 4,
          background: activeTag ? 'var(--dd-primary-container)' : 'var(--dd-bg)',
          color: activeTag ? 'var(--dd-accent-text)' : 'var(--dd-ink-secondary)',
          border: `1px solid ${activeTag ? 'color-mix(in srgb, var(--dd-primary) 26%, var(--dd-border))' : 'var(--dd-border)'}`,
          borderRadius: 'var(--lineup-radius-md)', padding: '4px 12px',
          fontFamily: 'var(--lineup-font-metadata)',
          fontSize: 11, textTransform: 'uppercase', letterSpacing: '0.05em',
          cursor: 'pointer', whiteSpace: 'nowrap', flexShrink: 0,
          transition: 'background-color 150ms var(--ease-out-strong), border-color 150ms var(--ease-out-strong), color 150ms var(--ease-out-strong), transform 180ms var(--ease-out-strong), box-shadow 160ms var(--ease-out-strong)',
        }}
      >
        {activeTag ? activeTag : label + ' ▾'}
      </button>

      {open ? createPortal(
        <>
          {isSheet && (
            <div
              className="tag-dropdown-backdrop"
              onPointerDown={() => setOpen(false)}
              style={{
                position: 'fixed',
                inset: 0,
                zIndex: 9998,
                background: 'rgba(33,37,41,0.12)',
                backdropFilter: 'blur(2px)',
              }}
            />
          )}
          <div
            className="tag-dropdown-menu"
            data-placement={coords.placement}
            ref={menuRef}
            role={isSheet ? 'dialog' : 'menu'}
            aria-modal={isSheet ? 'true' : undefined}
            aria-label={`Filter by ${label.toLowerCase()}`}
            style={{
              position: 'fixed',
              top: isSheet ? 'auto' : coords.top,
              left: isSheet ? VIEWPORT_GUTTER : coords.left,
              right: isSheet ? VIEWPORT_GUTTER : 'auto',
              bottom: isSheet ? 'calc(12px + env(safe-area-inset-bottom))' : 'auto',
              background: 'var(--dd-bg)',
              border: '1px solid var(--dd-border)',
              borderRadius: isSheet ? 'var(--lineup-radius-lg)' : 'var(--lineup-radius-md)',
              boxShadow: isSheet ? '0 18px 60px rgba(33,37,41,0.20)' : 'var(--dd-shadow-soft)',
              padding: isSheet ? '14px' : '12px',
              zIndex: 9999,
              width: isSheet ? 'auto' : 'min(270px, calc(100vw - 24px))',
              maxWidth: 'calc(100vw - 24px)',
              maxHeight: isSheet ? 'min(70dvh, 560px)' : 380,
              overflowY: 'auto',
              WebkitOverflowScrolling: 'touch',
            }}
          >
            {isSheet && (
              <>
                <div className="tag-dropdown-sheet-handle" aria-hidden="true" />
                <div className="tag-dropdown-sheet-header">
                  <div>
                    <span>Filter by</span>
                    <strong>{label}</strong>
                  </div>
                  <button type="button" onClick={() => setOpen(false)}>
                    Done
                  </button>
                </div>
              </>
            )}
            {groups.map(group => (
              <div key={group.label} style={{ marginBottom: isSheet ? 18 : 14 }}>
                <div style={{
                  fontFamily: 'var(--lineup-font-metadata)',
                  fontSize: isSheet ? 10 : 9, textTransform: 'uppercase', letterSpacing: '0.1em',
                  color: 'var(--dd-muted)', marginBottom: isSheet ? 10 : 8,
                }}>
                  {group.label}
                </div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: isSheet ? 8 : 5 }}>
                  {group.tags.map(tag => {
                    const active = activeTag === tag
                    return (
                      <button
                        className={`tag-dropdown-item${active ? ' is-active' : ''}`}
                        key={tag}
                        onClick={() => pick(tag)}
                        style={{
                          fontFamily: 'var(--lineup-font-metadata)',
                          fontSize: isSheet ? 12 : 11,
                          padding: isSheet ? '8px 11px' : '3px 9px',
                          minHeight: isSheet ? 40 : undefined,
                          border: `1px solid ${active ? 'color-mix(in srgb, var(--dd-primary) 26%, var(--dd-border))' : 'var(--dd-border)'}`,
                          borderRadius: isSheet ? 'var(--lineup-radius-md)' : 'var(--lineup-radius-sm)',
                          background: active ? 'var(--dd-primary-container)' : 'var(--dd-bg)',
                          color: active ? 'var(--dd-accent-text)' : 'var(--dd-ink)',
                          cursor: 'pointer',
                        }}
                      >
                        {tag}
                      </button>
                    )
                  })}
                </div>
              </div>
            ))}

            {activeTag && (
              <button
                className="tag-dropdown-clear"
                onClick={() => pick('')}
                style={{
                  width: '100%', marginTop: 4, padding: '6px',
                  background: 'none', border: '1px solid var(--dd-border-subtle)',
                  borderRadius: 'var(--lineup-radius-sm)', cursor: 'pointer',
                  fontFamily: 'var(--lineup-font-primary)',
                  fontSize: 12,
                  color: 'var(--dd-muted)',
                }}
              >
                Clear filter
              </button>
            )}
          </div>
        </>,
        document.body,
      ) : null}
    </>
  )
}
