import { useEffect, useId, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ICONS } from '../constants/icons.js'
import { useTranslation } from 'react-i18next'
import { APP_ROOT_ID } from '../constants/app.js'
import { DURATION, EASING, MODAL_ENTER_OFFSET, MODAL_ENTER_SCALE, MODAL_EXIT_DURATION } from '../constants/motion.js'
import { animate } from '../animate.js'
import './Modal.css'

const FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * A dialog centered over a blurred backdrop, rendered at the end of <body>.
 * Closes on the × button, a click on the backdrop, or Escape. While open, focus stays inside it and the app
 * behind is inert; on close, focus goes back to where it was.
 *
 * Props:
 *   open       show or hide (it fades out before unmounting)
 *   onClose    called when the player closes it
 *   title      optional heading
 *   icon       optional Font Awesome icon before the title
 *   label      accessible name when there is no title
 *   className  extra class on the dialog (e.g. a variant)
 *   children   content. An element with `data-autofocus` gets the focus first.
 */
export default function Modal({ open, onClose, title, icon, label, className = '', children }) {
  const { t } = useTranslation()
  const titleId = useId()
  const layerRef = useRef(null)
  const dialogRef = useRef(null)
  // Latest onClose for the Escape handler, without re-running the open effect when it changes.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })
  // Stays true while the closing fade plays.
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)

  // Open: animate in, focus, trap focus, make the app inert. Undone on close.
  useEffect(() => {
    if (!open) return
    const returnFocus = document.activeElement
    const appRoot = document.getElementById(APP_ROOT_ID)
    appRoot.inert = true
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    const dialog = dialogRef.current
    ;(dialog.querySelector('[data-autofocus]') ?? dialog.querySelector(FOCUSABLE) ?? dialog).focus()
    animate(layerRef.current.firstElementChild, [{ opacity: 0 }, { opacity: 1 }], { duration: DURATION.BASE })
    animate(
      dialog,
      [{ opacity: 0, transform: `translateY(${MODAL_ENTER_OFFSET}px) scale(${MODAL_ENTER_SCALE})` }, { opacity: 1, transform: 'none' }],
      { duration: DURATION.BASE, easing: EASING.SPRING },
    )

    const handleKey = (e) => {
      if (e.key === 'Escape') {
        e.preventDefault()
        onCloseRef.current()
      }
      if (e.key !== 'Tab') return
      const focusable = [...dialog.querySelectorAll(FOCUSABLE)]
      if (focusable.length === 0) return
      const first = focusable[0]
      const last = focusable.at(-1)
      if (!dialog.contains(document.activeElement) || (e.shiftKey && document.activeElement === first)) {
        e.preventDefault()
        ;(e.shiftKey ? last : first).focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }
    // Capture: the dialog handles Escape first and marks it handled (preventDefault), so the page behind can tell it
    // was for the dialog (e.g. the level screen doesn't cancel placing a tool)
    document.addEventListener('keydown', handleKey, true)

    return () => {
      document.removeEventListener('keydown', handleKey, true)
      appRoot.inert = false
      document.body.style.overflow = previousOverflow
      if (returnFocus?.isConnected) returnFocus.focus({ preventScroll: true })
    }
  }, [open])

  // Closed: fade out, then unmount.
  useEffect(() => {
    if (open || !mounted) return
    let cancelled = false
    animate(layerRef.current, [{ opacity: 1 }, { opacity: 0 }], { duration: MODAL_EXIT_DURATION, fill: 'forwards' }).then(
      () => !cancelled && setMounted(false),
    )
    return () => {
      cancelled = true
    }
  }, [open, mounted])

  if (!mounted) return null

  const closeButton = (
    <button type="button" className="btn btn-ghost icon-btn modal-close" onClick={onClose} aria-label={t('modal.close')}>
      <FontAwesomeIcon icon={ICONS.CLOSE} />
    </button>
  )

  return createPortal(
    <div className="modal-layer" ref={layerRef}>
      <div className="modal-scrim" onClick={onClose} />
      <div
        ref={dialogRef}
        className={`modal ${className}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? titleId : undefined}
        aria-label={title ? undefined : label}
        tabIndex={-1}
      >
        {/* With a title, the × sits at the right of the title's row; without one, in the top-right corner */}
        {title ? (
          <div className="modal-head">
            {icon && (
              <span className="modal-icon" aria-hidden="true">
                <FontAwesomeIcon icon={icon} />
              </span>
            )}
            <h2 id={titleId} className="modal-title">
              {title}
            </h2>
            {closeButton}
          </div>
        ) : (
          closeButton
        )}
        {children}
      </div>
    </div>,
    document.body,
  )
}
