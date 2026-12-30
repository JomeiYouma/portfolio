import { useEffect, useRef } from 'react'

/**
 * What every modal dialog does while it is open:
 * - the page behind (#root) is inert, so Tab cannot leave the dialog. Dialogs
 *   must therefore be portaled to <body>;
 * - focus moves to `initialFocusRef`, and back to the trigger on close;
 * - Escape closes it;
 * - <body> carries `is-modal-open`, read by the themes' own shortcuts and by
 *   TargetCursor, which then paints above the overlay.
 */
export const useDialog = (open, onClose, initialFocusRef) => {
  // Callers may pass a new function on every render: that must not reopen the dialog
  const closeHandler = useRef(onClose)
  useEffect(() => {
    closeHandler.current = onClose
  }, [onClose])

  useEffect(() => {
    if (!open) return undefined
    const trigger = document.activeElement
    const page = document.getElementById('root')
    const onKey = (e) => { if (e.key === 'Escape') closeHandler.current() }

    if (page) page.inert = true
    document.body.classList.add('is-modal-open')
    window.addEventListener('keydown', onKey)
    const frame = requestAnimationFrame(() => initialFocusRef.current?.focus())

    return () => {
      cancelAnimationFrame(frame)
      window.removeEventListener('keydown', onKey)
      document.body.classList.remove('is-modal-open')
      // Before the focus call: an inert element cannot take focus
      if (page) page.inert = false
      trigger?.focus?.()
    }
  }, [open, initialFocusRef])
}
