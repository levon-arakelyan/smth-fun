import { useEffect, useRef, useState } from 'react'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { ICONS } from '../constants/icons.js'
import './Dropdown.css'

/**
 * A select-like dropdown: shows the chosen option with a small arrow; click to see all options, one per row.
 *
 * Props:
 *   value         the selected option's value
 *   options       [{ value, label }]
 *   onChange      called with the picked option's value
 *   renderOption  optional (option, { selected }) => content of a row in the list (default: label)
 *   renderValue   optional (option) => content of the closed button (default: label)
 *   disabled      locked: shows the value only, no arrow, can't open
 *   ariaLabel     accessible name of the control
 *   className     extra class on the wrapper
 *   arrowIcon     optional Font Awesome icon for the arrow (default: chevron down)
 *
 * Keyboard: Enter / Space / ArrowDown opens; ArrowUp / ArrowDown move; Enter picks; Escape or Tab closes.
 */
export default function Dropdown({
  value,
  options,
  onChange,
  renderOption,
  renderValue,
  disabled,
  ariaLabel,
  className = '',
  arrowIcon = ICONS.CHEVRON_DOWN,
}) {
  const [open, setOpen] = useState(false)
  const wrapperRef = useRef(null)
  const buttonRef = useRef(null)
  const optionRefs = useRef([])

  const selectedIndex = Math.max(
    options.findIndex((option) => option.value === value),
    0,
  )
  const selected = options[selectedIndex]

  // While open: close on a click outside, and focus the selected option.
  useEffect(() => {
    if (!open) return
    optionRefs.current[selectedIndex]?.focus()

    const handleOutside = (e) => {
      if (!wrapperRef.current.contains(e.target)) setOpen(false)
    }
    document.addEventListener('pointerdown', handleOutside)
    return () => document.removeEventListener('pointerdown', handleOutside)
  }, [open, selectedIndex])

  function close() {
    setOpen(false)
    buttonRef.current?.focus()
  }

  function pick(option) {
    onChange(option.value)
    close()
  }

  function handleButtonKey(e) {
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setOpen(true)
    }
  }

  function handleOptionKey(e, index) {
    const moveFocus = (to) => optionRefs.current[(to + options.length) % options.length]?.focus()
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      moveFocus(index + 1)
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      moveFocus(index - 1)
    } else if (e.key === 'Escape') {
      e.preventDefault()
      close()
    } else if (e.key === 'Tab') {
      setOpen(false)
    }
  }

  if (disabled) {
    return (
      <span className={`dropdown is-disabled ${className}`} aria-label={ariaLabel}>
        <span className="dropdown-button">{renderValue ? renderValue(selected) : selected.label}</span>
      </span>
    )
  }

  return (
    <div className={`dropdown ${open ? 'is-open' : ''} ${className}`} ref={wrapperRef}>
      <button
        type="button"
        ref={buttonRef}
        className="dropdown-button"
        onClick={() => setOpen((o) => !o)}
        onKeyDown={handleButtonKey}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={ariaLabel}
      >
        <span className="dropdown-value">{renderValue ? renderValue(selected) : selected.label}</span>
        <FontAwesomeIcon icon={arrowIcon} className="dropdown-arrow" />
      </button>

      {open && (
        <ul className="dropdown-list" role="listbox" aria-label={ariaLabel}>
          {options.map((option, i) => {
            const isSelected = i === selectedIndex
            return (
              <li key={i} role="presentation">
                <button
                  type="button"
                  ref={(el) => (optionRefs.current[i] = el)}
                  role="option"
                  aria-selected={isSelected}
                  className={`dropdown-option ${isSelected ? 'is-selected' : ''}`}
                  onClick={() => pick(option)}
                  onKeyDown={(e) => handleOptionKey(e, i)}
                >
                  <span className="dropdown-option-content">
                    {renderOption ? renderOption(option, { selected: isSelected }) : option.label}
                  </span>
                  {isSelected && <FontAwesomeIcon icon={ICONS.CHECK} className="dropdown-check" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
