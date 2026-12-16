import { useEffect, useId, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { DURATION, EASING, MENU_ENTER_OFFSET, MENU_ENTER_SCALE } from '../constants/motion.js'
import { animate } from '../animate.js'
import './Menu.css'

/** Keys that move the focus between items, and where they move it. */
const FOCUS_MOVES = {
  ArrowDown: (i, n) => (i + 1) % n,
  ArrowUp: (i, n) => (i - 1 + n) % n,
  Home: () => 0,
  End: (_, n) => n - 1,
}

/** The menu's items the arrow keys move between (disabled ones are passed over). */
const ITEMS = '[role="menuitem"]:not(:disabled)'

/**
 * A button (its label, then its icon; or the icon first) that opens a dropdown menu under it, aligned to its right edge.
 * Arrow keys / Home / End move between items; Escape, Tab or a click outside closes it.
 * Choosing an item closes the menu and puts the focus back on the button before `onSelect` runs,
 * so a modal opened from an item returns the focus to the button when it closes.
 *
 * Props:
 *   icon       the button's icon, shown after the label
 *   iconFirst  show the icon before the label instead
 *   label      the button's text
 *   items      [{ id, label, icon?, value?, disabled?, onSelect }]; `value` is shown at the item's right
 *              (e.g. the current setting)
 */
export default function Menu({ icon, iconFirst = false, label, items }) {
  const menuId = useId()
  const wrapRef = useRef(null)
  const buttonRef = useRef(null)
  const menuRef = useRef(null)
  const [open, setOpen] = useState(false)

  const close = (refocus) => {
    setOpen(false)
    if (refocus) buttonRef.current.focus()
  }

  // Open: animate in, focus the first item, close on a click outside.
  useEffect(() => {
    if (!open) return
    const menu = menuRef.current
    menu.querySelector(ITEMS)?.focus()
    animate(
      menu,
      [{ opacity: 0, transform: `translateY(${MENU_ENTER_OFFSET}px) scale(${MENU_ENTER_SCALE})` }, { opacity: 1, transform: 'none' }],
      { duration: DURATION.FAST, easing: EASING.OUT },
    )
    const handlePointer = (e) => {
      if (!wrapRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', handlePointer)
    return () => document.removeEventListener('pointerdown', handlePointer)
  }, [open])

  function handleMenuKey(e) {
    if (e.key === 'Escape') {
      e.preventDefault()
      close(true)
      return
    }
    if (e.key === 'Tab') {
      close(false)
      return
    }
    const move = FOCUS_MOVES[e.key]
    if (!move) return
    e.preventDefault()
    const itemEls = [...menuRef.current.querySelectorAll(ITEMS)]
    itemEls[move(itemEls.indexOf(document.activeElement), itemEls.length)].focus()
  }

  function choose(item) {
    close(true)
    item.onSelect()
  }

  return (
    <div className="menu-wrap" ref={wrapRef}>
      <button
        ref={buttonRef}
        type="button"
        className="btn btn-sm menu-button"
        aria-label={label}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((o) => !o)}
      >
        {iconFirst && <FontAwesomeIcon icon={icon} />}
        <span className="menu-button-label">{label}</span>
        {!iconFirst && <FontAwesomeIcon icon={icon} />}
      </button>
      {open && (
        <div id={menuId} ref={menuRef} className="menu" role="menu" aria-label={label} onKeyDown={handleMenuKey}>
          {items.map((item) => (
            <button
              key={item.id}
              type="button"
              role="menuitem"
              className="menu-item"
              tabIndex={-1}
              disabled={item.disabled}
              onClick={() => choose(item)}
            >
              {item.icon && <FontAwesomeIcon icon={item.icon} className="menu-item-icon" fixedWidth />}
              {item.label}
              {item.value && <span className="menu-item-value">{item.value}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
