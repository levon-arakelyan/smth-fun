import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { EASING, POPOVER_ENTER_DURATION, POPOVER_ENTER_OFFSET, POPOVER_ENTER_SCALE } from '../constants/motion.js'
import { POPOVER_ALIGN, POPOVER_EDGE, POPOVER_FOCUS_MOVES, POPOVER_GAP, POPOVER_KEEP_OPEN_ATTR } from '../constants/popover.js'
import { animate } from '../animate.js'
import './Popover.css'

const ITEMS = 'button:not(:disabled)'

/**
 * A small floating panel next to the element that opened it (its anchor): below it, or above when there's no
 * room below but there is above (with room on neither side, below). Rendered at the end of <body> so a card's `overflow: hidden` can't cut it off.
 * On open, the selected item (`[aria-selected="true"]`) or the first button gets the focus. Arrow keys / Home /
 * End move between its buttons. Escape or Tab closes it and returns the focus to the anchor; a click outside
 * (except inside a POPOVER_KEEP_OPEN_ATTR element), a scroll or a resize just closes it.
 *
 * Props:
 *   anchorRef  the element it opens from (clicks on it are left to it, so it can toggle the popover)
 *   open       show or hide
 *   onClose    called when it should close
 *   id         id of the panel (for the anchor's aria-controls)
 *   align      POPOVER_ALIGN.CENTER (default) or POPOVER_ALIGN.START
 *   className  extra class on the panel
 *   children   the content: listboxes, options, buttons
 */
export default function Popover({ anchorRef, open, onClose, id, align = POPOVER_ALIGN.CENTER, className = '', children }) {
  const panelRef = useRef(null)
  const [placement, setPlacement] = useState(null)
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  // Place it before it's painted: measure the anchor and the panel, keep it inside the window.
  useLayoutEffect(() => {
    if (!open || !anchorRef.current) {
      setPlacement(null)
      return
    }
    const anchor = anchorRef.current.getBoundingClientRect()
    const panel = panelRef.current
    const width = panel.offsetWidth
    const height = panel.offsetHeight
    const preferred = align === POPOVER_ALIGN.START ? anchor.left : anchor.left + anchor.width / 2 - width / 2
    const left = Math.min(Math.max(preferred, POPOVER_EDGE), window.innerWidth - width - POPOVER_EDGE)
    const below = anchor.bottom + POPOVER_GAP
    const aboveTop = anchor.top - height - POPOVER_GAP
    const fitsBelow = below + height <= window.innerHeight - POPOVER_EDGE
    const fitsAbove = aboveTop >= POPOVER_EDGE
    // Above only when it doesn't fit below but does fit above; fitting neither way, it opens below
    const above = !fitsBelow && fitsAbove
    const top = above ? aboveTop : below
    setPlacement({ left, top, above, originX: anchor.left + anchor.width / 2 - left })
  }, [open, align, anchorRef])

  // Once placed: animate in, focus, and listen for what closes it.
  useEffect(() => {
    if (!open || !placement) return
    const panel = panelRef.current
    const offset = placement.above ? POPOVER_ENTER_OFFSET : -POPOVER_ENTER_OFFSET
    animate(panel, [{ opacity: 0, transform: `translateY(${offset}px) scale(${POPOVER_ENTER_SCALE})` }, { opacity: 1, transform: 'none' }], {
      duration: POPOVER_ENTER_DURATION,
      easing: EASING.SPRING,
    })
    ;(panel.querySelector('[aria-selected="true"]') ?? panel.querySelector(ITEMS))?.focus({ preventScroll: true })

    const close = () => onCloseRef.current()
    const handlePointer = (e) => {
      if (panel.contains(e.target) || anchorRef.current?.contains(e.target)) return
      if (e.target.closest?.(`[${POPOVER_KEEP_OPEN_ATTR}]`)) return
      close()
    }
    document.addEventListener('pointerdown', handlePointer)
    window.addEventListener('resize', close)
    window.addEventListener('scroll', close, true)
    return () => {
      document.removeEventListener('pointerdown', handlePointer)
      window.removeEventListener('resize', close)
      window.removeEventListener('scroll', close, true)
    }
  }, [open, placement, anchorRef])

  function handleKeyDown(e) {
    if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault()
      onCloseRef.current()
      anchorRef.current?.focus({ preventScroll: true })
      return
    }
    const move = POPOVER_FOCUS_MOVES[e.key]
    if (!move) return
    e.preventDefault()
    const items = [...panelRef.current.querySelectorAll(ITEMS)]
    items[move(items.indexOf(document.activeElement), items.length)]?.focus()
  }

  if (!open) return null

  return createPortal(
    <div
      ref={panelRef}
      id={id}
      className={`popover ${className}`}
      onKeyDown={handleKeyDown}
      style={
        placement
          ? { left: placement.left, top: placement.top, transformOrigin: `${placement.originX}px ${placement.above ? 'bottom' : 'top'}` }
          : { visibility: 'hidden' }
      }
    >
      {children}
    </div>,
    document.body,
  )
}
