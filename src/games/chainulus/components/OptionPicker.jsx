import Dropdown from '../../../shared/components/Dropdown.jsx'
import { MESSAGES } from '../constants/messages.js'
import { ICONS } from '../constants/icons.js'

/**
 * One segment of the equation.
 * - one option: shown as fixed text (nothing to choose)
 * - several options: a dropdown showing the chosen option; click to see all of them
 */
export default function OptionPicker({ segment, selectedIndex, onSelect, disabled }) {
  if (segment.options.length === 1) {
    return <span className={`eq-fixed eq-${segment.type}`}>{segment.options[0]}</span>
  }

  // Values are option indices, so repeated or numeric options work the same way.
  const options = segment.options.map((option, i) => ({ value: i, label: option }))

  return (
    <Dropdown
      className={`eq-dropdown eq-${segment.type}`}
      value={selectedIndex}
      options={options}
      onChange={onSelect}
      disabled={disabled}
      ariaLabel={MESSAGES.CHOOSE_OPTION}
      arrowIcon={ICONS.OPTION_ARROW}
    />
  )
}
