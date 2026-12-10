import { createPortal } from 'react-dom'
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome'
import { useTranslation } from 'react-i18next'
import { NAMESPACES } from '../../../shared/constants/i18n.js'
import { ICONS } from '../constants/icons.js'

/** Marks the chip, so tapping it doesn't count as tapping elsewhere (which unselects the tool: see Equation). */
export const REMOVE_CHIP_ATTR = 'data-remove-chip'

/**
 * The red "Remove" button of a selected tool. It floats on the page above point `at` (centered on `at.x`, its
 * bottom at `at.y`, in screen coordinates), so the equation's sideways scroll can't clip it.
 *
 * Props:
 *   label     accessible name: what it removes ("Remove square root")
 *   onRemove  removes the tool
 *   at        { x, y } on the screen
 */
export default function RemoveChip({ label, onRemove, at }) {
  const { t } = useTranslation(NAMESPACES.CHAINULUS)
  return createPortal(
    <button
      type="button"
      className="tool-remove"
      style={{ left: at.x, top: at.y }}
      onClick={onRemove}
      aria-label={label}
      {...{ [REMOVE_CHIP_ATTR]: '' }}
    >
      <FontAwesomeIcon icon={ICONS.REMOVE_TOOL} /> {t('tools.remove')}
    </button>,
    document.body,
  )
}
