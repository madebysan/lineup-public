import { useLayoutEffect } from 'react'

const focusable = [
  'button:not([disabled])', 'a[href]', 'input:not([disabled])',
  'select:not([disabled])', 'textarea:not([disabled])', '[tabindex]', 'summary',
].join(',')

export function useModalFocus(open, dialogRef, onClose, initialRef) {
  useLayoutEffect(() => {
    if (!open) return
    const dialog = dialogRef.current
    const backdrop = dialog.parentElement
    const opener = document.activeElement
    const background = [...backdrop.parentElement.children]
      .filter(element => element !== backdrop && !element.inert)
    const overflow = document.body.style.overflow

    function handleKey(event) {
      if (event.defaultPrevented) return
      if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
        return
      }
      if (event.key !== 'Tab') return
      const nodes = [...dialog.querySelectorAll(focusable)]
        .filter(node => node.tabIndex >= 0 && !node.disabled && node.getClientRects().length)
      const first = nodes[0] ?? dialog
      const last = nodes.at(-1) ?? dialog
      const active = document.activeElement
      const outside = !dialog.contains(active) || active === dialog
      if (outside || (event.shiftKey ? active === first : active === last)) {
        event.preventDefault()
        const next = event.shiftKey ? last : first
        next.focus()
      }
    }

    const initial = initialRef?.current ?? dialog.querySelector('button') ?? dialog
    initial.focus({ preventScroll: true })
    background.forEach(element => { element.inert = true })
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKey)
    return () => {
      document.removeEventListener('keydown', handleKey)
      document.body.style.overflow = overflow
      background.forEach(element => { element.inert = false })
      if (opener instanceof HTMLElement && opener.isConnected) opener.focus({ preventScroll: true })
    }
  }, [open, dialogRef, onClose, initialRef])
}
