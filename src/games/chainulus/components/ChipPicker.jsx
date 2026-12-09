import { useCallback, useId, useRef, useState } from 'react'
import Popover from '../../../shared/components/Popover.jsx'
import { guideTarget } from '../../../shared/guide/guideTarget.js'

/**
 * A chip in the equation showing the chosen option; tapping it opens a row of all options to pick from.
 *
 * Props:
 *   options        the option values
 *   selectedIndex  index of the chosen one
 *   onSelect       called with the picked index
 *   label          accessible name of the chip (what it is and that it can be changed)
 *   listLabel      accessible name of the options list
 *   optionLabel    optional (value) => accessible name of an option (default: the value)
 *   renderOption   optional (value) => what an option shows (default: the value)
 *   className      extra class on the chip
 *   extra          optional extra content in the popover, outside the option list (e.g. a remove button);
 *                  called with `close`
 *   guideId        optional guide target id of the chip (see shared/guide)
 *   optionGuideId  optional (value) => guide target id of an option
 */
export default function ChipPicker({
  options,
  selectedIndex,
  onSelect,
  label,
  listLabel,
  optionLabel = String,
  renderOption = (value) => value,
  className = '',
  extra,
  guideId,
  optionGuideId,
}) {
  const listId = useId()
  const chipRef = useRef(null)
  const [open, setOpen] = useState(false)
  const close = useCallback(() => setOpen(false), [])

  function pick(index) {
    setOpen(false)
    chipRef.current?.focus({ preventScroll: true })
    if (index !== selectedIndex) onSelect(index)
  }

  return (
    <>
      <button
        ref={chipRef}
        type="button"
        className={`chip is-pick ${className}`}
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listId : undefined}
        aria-label={label}
        {...guideTarget(guideId)}
      >
        <span>{renderOption(options[selectedIndex])}</span>
      </button>
      <Popover anchorRef={chipRef} open={open} onClose={close} id={listId}>
        <div className="popover-list is-row" role="listbox" aria-label={listLabel}>
          {options.map((value, i) => (
            <button
              key={i}
              type="button"
              role="option"
              className="popover-option"
              aria-selected={i === selectedIndex}
              aria-label={optionLabel(value)}
              onClick={() => pick(i)}
              {...guideTarget(optionGuideId?.(value))}
            >
              {renderOption(value)}
            </button>
          ))}
        </div>
        {extra?.(close)}
      </Popover>
    </>
  )
}
