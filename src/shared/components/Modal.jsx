import { useEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ICONS } from '../constants/icons.js'
import { MESSAGES } from '../constants/messages.js'
import './Modal.css'

/**
 * A dialog centered on screen over a dimmed backdrop.
 * Closes on the × button, a click on the backdrop, or Escape. The page behind can't scroll while open.
 *
 * Props:
 *   open      show or hide
 *   onClose   called when the player closes it
 *   title     optional heading, shown in the header row next to the × button
 *   label     accessible name of the dialog (defaults to the title)
 *   children  content
 */
export default function Modal({ open, onClose, title, label = title, children }) {
  const dialogRef = useRef(null)

  useEffect(() => {
    if (!open) return
    dialogRef.current?.focus()

    const handleKey = (e) => {
      if (e.key === 'Escape') onClose()
    }
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    document.addEventListener('keydown', handleKey)
    return () => {
      document.body.style.overflow = previousOverflow
      document.removeEventListener('keydown', handleKey)
    }
  }, [open, onClose])

  if (!open) return null

  // Rendered at the end of <body> so it sits above everything else.
  return createPortal(
    <div
      className="modal-backdrop"
      onPointerDown={(e) => {
        if (e.target === e.currentTarget) onClose()
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={label} tabIndex={-1} ref={dialogRef}>
        {/* Header row: title on the left, × on the right */}
        <header className="modal-header">
          {title && <h2 className="modal-title">{title}</h2>}
          <button type="button" className="modal-close" onClick={onClose} aria-label={MESSAGES.MODAL_CLOSE}>
            <FontAwesomeIcon icon={ICONS.CLOSE} />
          </button>
        </header>
        {children}
      </div>
    </div>,
    document.body,
  )
}
